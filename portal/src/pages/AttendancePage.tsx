import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthContext';
import { api } from '../api/client';
import { FaceAvatar } from '../components/FaceAvatar';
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

function isoToday(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatTime(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
}

function gps(lat: number | null, lng: number | null): string {
  if (lat == null || lng == null) return '—';
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

function isPresent(row: AttendanceRecord): boolean {
  return row.status === 'PRESENT' || row.status === 'HALF_DAY' || Boolean(row.checkInAt);
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

type VenueOption = { id: string; name: string };
type RegionOption = { id: string; name: string; venues: VenueOption[] };

function buildRegionCatalog(apiRegions: RegionSummary[], staff: PublicUser[]): RegionOption[] {
  const map = new Map<string, { id: string; name: string; venues: Map<string, string> }>();

  for (const region of apiRegions) {
    const venues = new Map<string, string>();
    for (const venue of region.venues ?? []) {
      if (venue.name) venues.set(venue.id, venue.name);
    }
    map.set(region.id, { id: region.id, name: region.name, venues });
  }

  for (const person of staff) {
    if (!person.regionId) continue;
    const current = map.get(person.regionId) ?? {
      id: person.regionId,
      name: person.region?.name || person.department || 'Region',
      venues: new Map<string, string>(),
    };
    if (person.region?.name) current.name = person.region.name;
    else if (person.department && current.name === 'Region') current.name = person.department;
    if (person.venueId && person.venue?.name) current.venues.set(person.venueId, person.venue.name);
    map.set(person.regionId, current);
  }

  return [...map.values()]
    .map((region) => ({
      id: region.id,
      name: region.name,
      venues: [...region.venues.entries()]
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function AttendancePage() {
  const meta = getPageMeta('/attendance');
  const { user } = useAuth();
  const isSuper = user?.role === 'ADMIN';
  const ownRegionId = user?.regionId ?? '';

  const [fromDate, setFromDate] = useState(isoToday());
  const [toDate, setToDate] = useState(isoToday());
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [venueId, setVenueId] = useState('');
  const [regionId, setRegionId] = useState(isSuper ? '' : ownRegionId);
  const [applied, setApplied] = useState({
    fromDate: isoToday(),
    toDate: isoToday(),
    status: '',
    search: '',
    venueId: '',
    regionId: isSuper ? '' : ownRegionId,
  });

  const regionsQuery = useQuery({
    queryKey: ['regions'],
    queryFn: async () => {
      try {
        const { data: res } = await api.get<ApiResponse<RegionSummary[]>>('/regions');
        return res.data ?? [];
      } catch {
        return [];
      }
    },
  });

  const regionIdsParam = applied.regionId;

  const query = useQuery({
    queryKey: ['attendance-report', applied, regionIdsParam, isSuper],
    queryFn: async () => {
      const { data: res } = await api.get<ApiResponse<AttendanceReport>>('/attendance/report', {
        params: {
          fromDate: applied.fromDate,
          toDate: applied.toDate,
          status: applied.status || undefined,
          search: applied.search || undefined,
          venueId: applied.venueId || undefined,
          regionIds: regionIdsParam || undefined,
        },
      });
      return res.data;
    },
    refetchInterval: 20000,
  });

  const singleDayLive = applied.fromDate === applied.toDate;
  const staffQuery = useQuery({
    queryKey: ['attendance-staff'],
    enabled: singleDayLive && query.data?.includesRoster !== true,
    queryFn: async () => {
      const people: PublicUser[] = [];
      let page = 1;
      let total = Number.POSITIVE_INFINITY;
      while (people.length < total && page <= 20) {
        const { data: res } = await api.get<ApiResponse<UserListResult>>('/users', {
          params: { page, limit: 100, role: 'EMPLOYEE' },
        });
        const batch = res.data?.items ?? [];
        total = res.data?.total ?? batch.length;
        people.push(...batch);
        if (batch.length === 0) break;
        page += 1;
      }
      return people;
    },
    refetchInterval: 20000,
  });

  const catalog = useMemo(
    () => buildRegionCatalog(regionsQuery.data ?? [], staffQuery.data ?? []),
    [regionsQuery.data, staffQuery.data],
  );
  const activeRegion = catalog.find((region) => region.id === regionId);
  const venueOptions = regionId ? (activeRegion?.venues ?? []) : [];

  const items = useMemo(() => {
    const marks = query.data?.items ?? [];
    if (!singleDayLive || query.data?.includesRoster) return marks;

    const byUser = new Map(marks.map((row) => [row.user.id, row]));
    const q = applied.search.trim().toLowerCase();
    return (staffQuery.data ?? [])
      .filter((person) => {
        if (applied.regionId && person.regionId !== applied.regionId) return false;
        if (applied.venueId && person.venueId !== applied.venueId) return false;
        if (!q) return true;
        return [person.fullName, person.cnic, person.employeeId]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(q));
      })
      .map((person): AttendanceRecord => {
        const regionName =
          person.region?.name ||
          catalog.find((region) => region.id === person.regionId)?.name ||
          person.department ||
          undefined;
        const venueName =
          person.venue?.name ||
          catalog
            .find((region) => region.id === person.regionId)
            ?.venues.find((venue) => venue.id === person.venueId)?.name;
        const stored = byUser.get(person.id);
        if (stored) {
          return {
            ...stored,
            user: {
              ...stored.user,
              regionName: stored.user.regionName || regionName,
              venueName: stored.user.venueName || venueName,
            },
          };
        }
        return {
          id: `absent-${person.id}`,
          date: applied.fromDate,
          checkInAt: null,
          checkOutAt: null,
          checkInLat: null,
          checkInLng: null,
          status: 'ABSENT',
          notes: null,
          user: {
            id: person.id,
            fullName: person.fullName,
            employeeId: person.employeeId,
            cnic: person.cnic,
            role: person.role,
            department: person.department,
            designation: person.designation,
            regionId: person.regionId,
            venueId: person.venueId,
            regionName,
            venueName,
            supervisorName: person.manager?.fullName ?? null,
            faceRegistered: person.faceRegistered,
            facePhotoPath: person.facePhotoPath,
          },
        };
      })
      .filter((row) => {
        if (!applied.status) return true;
        if (applied.status === 'ABSENT') return !isPresent(row);
        return row.status === applied.status;
      });
  }, [query.data, staffQuery.data, singleDayLive, applied, catalog]);
  const suspiciousCount = items.filter((r) => r.suspicious).length;
  const present = items.filter(isPresent).length;
  const absent = items.filter((r) => r.status === 'ABSENT' || !isPresent(r)).length;
  const verified = items.filter((r) => isPresent(r) && r.user.faceRegistered).length;
  const pct = items.length === 0 ? 0 : Math.round((1000 * present) / items.length) / 10;
  const singleDay = applied.fromDate === applied.toDate;

  function applyFilters() {
    setApplied({
      fromDate,
      toDate,
      status,
      search,
      venueId,
      regionId,
    });
  }

  function chooseRegion(nextRegionId: string) {
    const region = catalog.find((item) => item.id === nextRegionId);
    const venueStillValid = region?.venues.some((venue) => venue.id === venueId) ?? false;
    const nextVenueId = venueStillValid ? venueId : '';
    setRegionId(nextRegionId);
    setVenueId(nextVenueId);
    setApplied((current) => ({
      ...current,
      regionId: nextRegionId,
      venueId: nextVenueId,
    }));
  }

  function chooseVenue(nextVenueId: string) {
    setVenueId(nextVenueId);
    setApplied((current) => ({ ...current, venueId: nextVenueId, regionId }));
  }

  function exportCsv() {
    const headers = [
      'S#',
      'Date',
      'Present',
      'Name',
      'CNIC',
      'Role',
      'Region',
      'Venue',
      'Supervisor',
      'Coordinates',
      'Check-In',
      'Check-Out',
      'Verified',
    ];
    const rows = items.map((row, i) =>
      [
        String(i + 1),
        formatDate(row.date),
        isPresent(row) ? 'Yes' : 'No',
        row.user.fullName,
        row.user.cnic ?? '',
        row.user.role ?? '',
        row.user.regionName ?? '',
        row.user.venueName ?? '',
        row.user.supervisorName ?? '',
        gps(row.checkInLat, row.checkInLng),
        formatTime(row.checkInAt),
        formatTime(row.checkOutAt),
        isPresent(row) && row.user.faceRegistered ? 'Yes' : 'No',
      ]
        .map(csvEscape)
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pcb-attendance_${applied.fromDate}_${applied.toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageHeader
        kicker={meta.kicker}
        title={meta.title}
        lead={meta.lead}
        actions={
          <>
            <button
              type="button"
              className={`btn btn-sm ${suspiciousCount > 0 ? 'btn-danger' : 'btn-outline-danger'}`}
              disabled
              title="Face marks flagged by liveness check"
            >
              Suspicious <span className="badge text-bg-light ms-1">{suspiciousCount}</span>
            </button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={exportCsv}>
              Excel (CSV)
            </button>
          </>
        }
      />

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="label">Rows</div>
          <div className="value">{items.length}</div>
          <div className="kpi-foot">After filters</div>
        </div>
        <div className="kpi-card">
          <div className="label">Present</div>
          <div className="value" style={{ color: 'var(--pcb-accent-2)' }}>
            {present}
          </div>
          <div className="kpi-foot">{pct}% of filtered rows</div>
        </div>
        <div className="kpi-card">
          <div className="label">Absent</div>
          <div className="value" style={{ color: 'var(--pcb-danger)' }}>
            {absent}
          </div>
          <div className="kpi-foot">No check-in</div>
        </div>
        <div className="kpi-card">
          <div className="label">Verified</div>
          <div className="value">{verified}</div>
          <div className="kpi-foot">Present · face enrolled</div>
        </div>
      </div>

      <form
        className="panel mb-3 att-filters"
        onSubmit={(e) => {
          e.preventDefault();
          applyFilters();
        }}
      >
        <div className="row g-3 align-items-end">
          <div className="col-6 col-md-2">
            <label className="form-label" htmlFor="FromDate">
              From date
            </label>
            <input
              id="FromDate"
              type="date"
              className="form-control"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label" htmlFor="ToDate">
              To date
            </label>
            <input
              id="ToDate"
              type="date"
              className="form-control"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label" htmlFor="Status">
              Status
            </label>
            <select
              id="Status"
              className="form-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All</option>
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent</option>
              <option value="HALF_DAY">Late / half day</option>
              <option value="ON_LEAVE">On leave</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label" htmlFor="RegionId">
              Region
            </label>
            <select
              id="RegionId"
              className="form-select"
              value={regionId}
              disabled={!isSuper}
              onChange={(e) => chooseRegion(e.target.value)}
            >
              {isSuper ? <option value="">All regions</option> : null}
              {catalog.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label" htmlFor="VenueId">
              Venue
            </label>
            <select
              id="VenueId"
              className="form-select"
              value={venueId}
              disabled={!regionId}
              onChange={(e) => chooseVenue(e.target.value)}
            >
              <option value="">{regionId ? 'All venues in this region' : 'Select a region first'}</option>
              {venueOptions.map((venue) => (
                <option key={venue.id} value={venue.id}>
                  {venue.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label" htmlFor="Q">
              Search
            </label>
            <input
              id="Q"
              type="search"
              className="form-control"
              placeholder="Name, CNIC, employee ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-12 col-md-auto">
            <button type="submit" className="btn btn-outline-secondary">
              Search
            </button>
          </div>
          <div className="col-12 col-lg text-lg-end">
            <span className={`chip ${pct >= 90 ? 'chip-ok' : 'chip-warn'}`}>
              {present} / {items.length} present · {pct}%
            </span>
            <div className="text-muted small mt-1">
              {singleDay
                ? `${formatDate(applied.fromDate)} · refreshes every 20s`
                : `${formatDate(applied.fromDate)} – ${formatDate(applied.toDate)}`}
            </div>
          </div>
        </div>

        <p className="small text-muted mb-0 mt-3">
          {!regionId
            ? 'Choose a region, then pick one of its venues.'
            : venueOptions.length > 0
              ? `${venueOptions.length} venues stored for ${activeRegion?.name ?? 'this region'}.`
              : `${activeRegion?.name ?? 'This region'} is selected. Its venue list fills from the grounds stored on each employee.`}
        </p>
      </form>

      <div className="panel table-wrap">
        {query.isLoading || (singleDayLive && query.data?.includesRoster !== true && staffQuery.isLoading) ? (
          <p className="text-muted mb-0">Loading employees and stored attendance…</p>
        ) : items.length === 0 ? (
          <p className="text-muted mb-0">No employees match these filters.</p>
        ) : (
          <div className="data-grid-scroll">
            <table className="table pcb-table align-middle mb-0" id="attendance-grid">
              <thead>
                <tr>
                  <th style={{ width: '3rem' }}>S#</th>
                  {!singleDay ? <th>Date</th> : null}
                  <th>Present</th>
                  <th>Name</th>
                  <th>CNIC</th>
                  <th>Role</th>
                  <th>Region</th>
                  <th>Venue</th>
                  <th>Supervisor</th>
                  <th>Coordinates</th>
                  <th>Face</th>
                  <th>Check-In</th>
                  <th>In photo</th>
                  <th>Check-Out</th>
                  <th>Out photo</th>
                  <th>Verified</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row, index) => (
                  <tr key={row.id} className={row.suspicious ? 'table-warning' : undefined}>
                    <td className="text-muted">{index + 1}</td>
                    {!singleDay ? <td>{formatDate(row.date)}</td> : null}
                    <td>
                      {isPresent(row) ? (
                        <span className="badge text-bg-success">Yes</span>
                      ) : (
                        <span className="badge text-bg-secondary">No</span>
                      )}
                    </td>
                    <td>
                      <strong>{row.user.fullName}</strong>
                      <div className="text-muted small">{row.user.employeeId}</div>
                    </td>
                    <td className="text-nowrap">{row.user.cnic ?? '—'}</td>
                    <td>{row.user.role ?? '—'}</td>
                    <td>{row.user.regionName ?? '—'}</td>
                    <td>{row.user.venueName ?? '—'}</td>
                    <td>{row.user.supervisorName ?? '—'}</td>
                    <td className="text-nowrap font-monospace small">
                      {gps(row.checkInLat, row.checkInLng)}
                    </td>
                    <td>
                      <FaceAvatar
                        name={row.user.fullName}
                        photoUrl={row.user.facePhotoPath}
                        size="sm"
                      />
                    </td>
                    <td>{formatTime(row.checkInAt)}</td>
                    <td>
                      {row.checkInPhotoPath ? (
                        <FaceAvatar name={row.user.fullName} photoUrl={row.checkInPhotoPath} size="sm" />
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>{formatTime(row.checkOutAt)}</td>
                    <td>
                      {row.checkOutPhotoPath ? (
                        <FaceAvatar name={row.user.fullName} photoUrl={row.checkOutPhotoPath} size="sm" />
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>
                      {!isPresent(row) ? (
                        <span className="text-muted">—</span>
                      ) : row.user.faceRegistered ? (
                        <span className="badge text-bg-success">Yes</span>
                      ) : (
                        <span className="badge text-bg-secondary">No</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
