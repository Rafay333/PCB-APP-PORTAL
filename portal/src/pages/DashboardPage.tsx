import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { api } from '../api/client';
import { PageHeader } from '../components/PageHeader';
import { getPageMeta } from '../config/navigation';
import type {
  ApiResponse,
  AttendanceRecord,
  AttendanceReport,
  PublicUser,
  RegionSummary,
  UserListResult,
} from '../types/api';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function isoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfWeek(date: Date): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const weekday = next.getDay();
  const offset = weekday === 0 ? -6 : 1 - weekday;
  next.setDate(next.getDate() + offset);
  return next;
}

function weekDays(offsetWeeks: number): Date[] {
  const start = addDays(startOfWeek(new Date()), -offsetWeeks * 7);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

function isPresent(row: AttendanceRecord): boolean {
  if (row.checkInAt) return true;
  return row.status === 'PRESENT' || row.status === 'HALF_DAY' || row.status === 'LATE';
}

function isAbsent(row: AttendanceRecord): boolean {
  if (isPresent(row)) return false;
  return row.status === 'ABSENT' || row.status === '';
}

function oneDecimal(part: number, whole: number): string {
  if (whole <= 0) return '0.0';
  return ((part / whole) * 100).toFixed(1);
}

function wholePercent(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.round((part / whole) * 100);
}

function recordDay(value: string): string {
  return value.slice(0, 10);
}

function regionLabel(name: string): string {
  return /region/i.test(name) ? name : `${name} Region`;
}

async function fetchEmployees(): Promise<{ items: PublicUser[]; total: number }> {
  const items: PublicUser[] = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;
  while (items.length < total && page <= 40) {
    const { data: res } = await api.get<ApiResponse<UserListResult>>('/users', {
      params: { page, limit: 100, role: 'EMPLOYEE' },
    });
    const batch = res.data?.items ?? [];
    total = res.data?.total ?? batch.length;
    items.push(...batch);
    if (batch.length === 0) break;
    page += 1;
  }
  return { items, total: Number.isFinite(total) ? total : items.length };
}

async function fetchReport(fromDate: string, toDate: string): Promise<AttendanceReport> {
  const { data: res } = await api.get<ApiResponse<AttendanceReport>>('/attendance/report', {
    params: { fromDate, toDate },
  });
  return res.data ?? { year: 0, month: 0, items: [], summary: {} };
}

export function DashboardPage() {
  const { user } = useAuth();
  const meta = getPageMeta('/');
  const [weekOffset, setWeekOffset] = useState(0);
  const days = weekDays(weekOffset);
  const weekFrom = isoDate(days[0]);
  const weekTo = isoDate(days[6]);
  const today = isoDate(new Date());

  const usersQuery = useQuery({
    queryKey: ['dashboard-employees'],
    queryFn: fetchEmployees,
  });
  const regionsQuery = useQuery({
    queryKey: ['regions-summary'],
    enabled: user?.role === 'ADMIN',
    queryFn: async () => {
      const { data: res } = await api.get<ApiResponse<RegionSummary[]>>('/regions');
      return res.data ?? [];
    },
  });
  const todayQuery = useQuery({
    queryKey: ['dashboard-today', today],
    queryFn: () => fetchReport(today, today),
    refetchInterval: 30000,
  });
  const weekQuery = useQuery({
    queryKey: ['dashboard-week', weekFrom, weekTo],
    queryFn: () => fetchReport(weekFrom, weekTo),
    refetchInterval: 60000,
  });

  const employees = usersQuery.data?.items ?? [];
  const activeEmployees = employees.filter((person) => person.isActive);
  const roster = todayQuery.data?.includesRoster ? (todayQuery.data.items ?? []) : null;
  const total = roster?.length ?? (activeEmployees.length || usersQuery.data?.total || 0);
  const present = roster
    ? roster.filter(isPresent).length
    : (todayQuery.data?.summary.PRESENT ?? 0) +
      (todayQuery.data?.summary.HALF_DAY ?? 0) +
      (todayQuery.data?.summary.LATE ?? 0);
  const absent = roster
    ? roster.filter(isAbsent).length
    : Math.max(0, total - present);
  const faceEnrolled = roster
    ? roster.filter((row) => row.user.faceRegistered).length
    : activeEmployees.filter((person) => person.faceRegistered).length;
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const joinedThisMonth = activeEmployees.filter((person) => {
    const created = new Date(person.createdAt);
    return !Number.isNaN(created.getTime()) && created >= monthStart;
  }).length;

  const presentByDay = new Map<string, number>();
  for (const row of weekQuery.data?.items ?? []) {
    if (!isPresent(row)) continue;
    const key = recordDay(row.date);
    presentByDay.set(key, (presentByDay.get(key) ?? 0) + 1);
  }

  const regionBuckets = new Map<string, { name: string; total: number; present: number }>();
  for (const row of roster ?? []) {
    const name = regionLabel(row.user.regionName || row.user.department || 'Unassigned');
    const bucket = regionBuckets.get(name) ?? { name, total: 0, present: 0 };
    bucket.total += 1;
    if (isPresent(row)) bucket.present += 1;
    regionBuckets.set(name, bucket);
  }
  const regions = [...regionBuckets.values()]
    .sort((a, b) => wholePercent(b.present, b.total) - wholePercent(a.present, a.total) || a.name.localeCompare(b.name))
    .slice(0, 6);

  const regionCount = regionsQuery.data?.length ?? 0;
  const venueCount = (regionsQuery.data ?? []).reduce((sum, region) => sum + (region._count?.venues ?? 0), 0);
  const firstName = user?.fullName?.split(' ')[0] ?? 'Admin';
  const loading = usersQuery.isLoading || todayQuery.isLoading;
  const isSuper = user?.role === 'ADMIN';
  const display = (value: number) => (loading ? '—' : value.toLocaleString());

  return (
    <div className="tile-dash">
      <PageHeader kicker={meta.kicker} title={meta.title} lead={meta.lead} />

      <section className="pcb-welcome">
        <div>
          <p className="pcb-kicker pcb-kicker-on-dark">Today</p>
          <h3>
            Hello, <span>{firstName}</span>
          </h3>
          <p>Regional ground staff attendance and HR — Pakistan Cricket Board.</p>
        </div>
        <div className="pcb-welcome-actions">
          <Link to="/users" className="btn btn-light btn-sm">
            <i className="bi bi-people" /> HR register
          </Link>
          <Link to="/attendance" className="btn btn-outline-light btn-sm">
            <i className="bi bi-calendar-check" /> Attendance
          </Link>
          <Link to="/users/new" className="btn btn-pcb btn-sm">
            <i className="bi bi-person-plus" /> Add staff
          </Link>
        </div>
      </section>

      <section className="dash-stat-grid" aria-label="Attendance summary">
        <article className="dash-stat">
          <div className="dash-stat-top">
            <span className="dash-stat-ico" aria-hidden>
              <i className="bi bi-people-fill" />
            </span>
            <span className="dash-stat-label">Total Employees</span>
          </div>
          <div className="dash-stat-value">{display(total)}</div>
          <div className="dash-stat-delta dash-stat-delta-up">
            <i className="bi bi-arrow-up-short" aria-hidden />
            {loading ? '—' : `+${joinedThisMonth} this month`}
          </div>
        </article>

        <article className="dash-stat">
          <div className="dash-stat-top">
            <span className="dash-stat-ico" aria-hidden>
              <i className="bi bi-check-lg" />
            </span>
            <span className="dash-stat-label">Present Today</span>
          </div>
          <div className="dash-stat-value">{display(present)}</div>
          <div className="dash-stat-delta dash-stat-delta-up">
            <i className="bi bi-arrow-up-short" aria-hidden />
            {loading ? '—' : `${oneDecimal(present, total)}% of total`}
          </div>
        </article>

        <article className="dash-stat dash-stat-absent">
          <div className="dash-stat-top">
            <span className="dash-stat-ico" aria-hidden>
              <i className="bi bi-x-lg" />
            </span>
            <span className="dash-stat-label">Absent Today</span>
          </div>
          <div className="dash-stat-value">{display(absent)}</div>
          <div className="dash-stat-delta dash-stat-delta-down">
            <i className="bi bi-arrow-up-short" aria-hidden />
            {loading ? '—' : `${oneDecimal(absent, total)}% of total`}
          </div>
        </article>

        <article className="dash-stat">
          <div className="dash-stat-top">
            <span className="dash-stat-ico" aria-hidden>
              <i className="bi bi-person-bounding-box" />
            </span>
            <span className="dash-stat-label">Face Enrolled</span>
          </div>
          <div className="dash-stat-value">{display(faceEnrolled)}</div>
          <div className="dash-stat-delta dash-stat-delta-up">
            <i className="bi bi-arrow-up-short" aria-hidden />
            {loading ? '—' : `${oneDecimal(faceEnrolled, total)}% completed`}
          </div>
        </article>
      </section>

      <section className="dash-panels">
        <article className="dash-panel">
          <header className="dash-panel-head">
            <h3>
              <i className="bi bi-bar-chart-fill" aria-hidden /> Attendance Overview
            </h3>
            <label className="dash-week-select">
              <span className="visually-hidden">Attendance period</span>
              <select value={weekOffset} onChange={(event) => setWeekOffset(Number(event.target.value))}>
                <option value={0}>This Week</option>
                <option value={1}>Last Week</option>
              </select>
              <i className="bi bi-chevron-down" aria-hidden />
            </label>
          </header>
          <div className="dash-chart">
            <div className="dash-chart-y" aria-hidden>
              <span>100</span>
              <span>80</span>
              <span>60</span>
              <span>40</span>
              <span>20</span>
              <span>0</span>
            </div>
            <div className="dash-chart-plot">
              <div className="dash-chart-grid" aria-hidden>
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className="dash-chart-cols">
                {days.map((day) => {
                  const pct = wholePercent(presentByDay.get(isoDate(day)) ?? 0, total);
                  return (
                    <div className="dash-chart-col" key={isoDate(day)}>
                      <div className="dash-chart-bar" style={{ height: `${Math.max(pct, pct === 0 ? 0 : 2)}%` }}>
                        <span className="dash-chart-pct">{weekQuery.isLoading ? '…' : `${pct}%`}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div />
            <div className="dash-chart-x">
              {days.map((day) => (
                <div key={isoDate(day)}>
                  <strong>{day.toLocaleDateString('en-US', { weekday: 'short' })}</strong>
                  <span>{day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="dash-panel">
          <header className="dash-panel-head">
            <h3>
              <i className="bi bi-geo-alt-fill" aria-hidden /> Regional Attendance
            </h3>
            <Link to="/attendance" className="dash-view-all">
              View All <i className="bi bi-arrow-right" aria-hidden />
            </Link>
          </header>
          {todayQuery.isLoading ? (
            <p className="dash-empty">Loading regions…</p>
          ) : regions.length === 0 ? (
            <p className="dash-empty">No regional attendance for today.</p>
          ) : (
            <ul className="dash-regions">
              {regions.map((region) => {
                const pct = wholePercent(region.present, region.total);
                return (
                  <li key={region.name}>
                    <div className="dash-region-meta">
                      <span>{region.name}</span>
                      <strong>{pct}%</strong>
                    </div>
                    <div className="dash-region-track" aria-hidden>
                      <div className="dash-region-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>

      <div className="pcb-module-grid">
        {isSuper ? (
          <>
            <Link to="/regions" className="pcb-module-card">
              <i className="bi bi-map" aria-hidden />
              <div>
                <h3>Regions</h3>
                <p>Sixteen official PCB regions on the ground staff register.</p>
              </div>
              <span className="pcb-module-stat">{regionCount}</span>
            </Link>
            <Link to="/venues" className="pcb-module-card">
              <i className="bi bi-geo-alt" aria-hidden />
              <div>
                <h3>Venues &amp; grounds</h3>
                <p>Sports complexes linked to each region.</p>
              </div>
              <span className="pcb-module-stat">{venueCount || '—'}</span>
            </Link>
          </>
        ) : null}
        <Link to="/faces" className="pcb-module-card">
          <i className="bi bi-person-bounding-box" aria-hidden />
          <div>
            <h3>Face gallery</h3>
            <p>Enrolled photos used for mobile check-in.</p>
          </div>
          <span className="pcb-module-stat">{loading ? '…' : faceEnrolled}</span>
        </Link>
      </div>
    </div>
  );
}
