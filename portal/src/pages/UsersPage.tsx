import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { FaceAvatar } from '../components/FaceAvatar';
import { PageHeader } from '../components/PageHeader';
import { StatusPill } from '../components/StatusPill';
import { getPageMeta } from '../config/navigation';
import type { ApiResponse, UserListResult } from '../types/api';

const PAGE_SIZES = [10, 25, 50, 100];

function pageList(current: number, total: number): Array<number | 'gap'> {
  const windowSize = 2;
  const start = Math.max(1, current - windowSize);
  const end = Math.min(total, current + windowSize);
  const pages: Array<number | 'gap'> = [];
  if (start > 1) {
    pages.push(1);
    if (start > 2) pages.push('gap');
  }
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < total) {
    if (end < total - 1) pages.push('gap');
    pages.push(total);
  }
  return pages;
}

export function UsersPage() {
  const meta = getPageMeta('/users');
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const role = params.get('role') ?? '';
  const requestedSize = Number(params.get('size') ?? '50');
  const pageSize = PAGE_SIZES.includes(requestedSize) ? requestedSize : 50;
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);

  const query = useQuery({
    queryKey: ['users', search, role, page, pageSize],
    queryFn: async () => {
      const { data: res } = await api.get<ApiResponse<UserListResult>>('/users', {
        params: {
          page,
          limit: pageSize,
          search: search || undefined,
          role: role || undefined,
        },
      });
      return res.data;
    },
  });

  function patchParams(next: Record<string, string>) {
    const copy = new URLSearchParams(params);
    Object.entries(next).forEach(([key, value]) => {
      if (value) copy.set(key, value);
      else copy.delete(key);
    });
    setParams(copy);
  }

  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const fromRow = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const toRow = Math.min(page * pageSize, total);
  const pages = pageList(Math.min(page, totalPages), totalPages);

  return (
    <>
      <PageHeader
        kicker={meta.kicker}
        title={meta.title}
        lead={meta.lead}
        actions={
          <>
            <Link to="/attendance" className="btn btn-outline-secondary btn-sm">
              <i className="bi bi-calendar-check" /> Attendance
            </Link>
            <Link to="/users/new" className="btn btn-pcb btn-sm">
              <i className="bi bi-person-plus" /> Add staff
            </Link>
          </>
        }
      />

      <div className="panel table-wrap">
        <div className="pcb-filter-bar">
          <div className="pcb-search">
            <i className="bi bi-search" aria-hidden />
            <input
              className="form-control"
              placeholder="Search by name, employee ID, or CNIC…"
              value={search}
              onChange={(e) => patchParams({ search: e.target.value, page: '' })}
            />
          </div>
          <select
            className="form-select"
            value={role}
            onChange={(e) => patchParams({ role: e.target.value, page: '' })}
          >
            <option value="">All roles</option>
            <option value="ADMIN">Admin</option>
            <option value="REGION_ADMIN">Region admin</option>
            <option value="MANAGER">Manager</option>
            <option value="EMPLOYEE">Employee</option>
          </select>
          <select
            className="form-select"
            aria-label="Rows per page"
            value={String(pageSize)}
            onChange={(e) => patchParams({ size: e.target.value, page: '' })}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>
        </div>

        {query.isLoading ? (
          <p className="text-muted mb-0">Loading users…</p>
        ) : (
          <>
            <p className="pcb-result-count">
              {total === 0 ? 'No staff' : `Showing ${fromRow}–${toRow} of ${total}`}
            </p>
            <div className="data-grid-scroll">
              <table className="table pcb-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>S#</th>
                    <th>Face</th>
                    <th>Name</th>
                    <th>Employee ID</th>
                    <th>CNIC</th>
                    <th>Role</th>
                    <th>Region</th>
                    <th>District</th>
                    <th>Venue</th>
                    <th>Manager</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {query.data?.items.map((user, index) => (
                    <tr key={user.id}>
                      <td className="text-muted">{fromRow + index}</td>
                      <td>
                        <FaceAvatar name={user.fullName} photoUrl={user.facePhotoPath} size="sm" />
                      </td>
                      <td>
                        <strong>{user.fullName}</strong>
                        <div className="text-muted small">{user.email}</div>
                      </td>
                      <td>{user.employeeId}</td>
                      <td className="text-nowrap">{user.cnic ?? '—'}</td>
                      <td>
                        <span className={`badge pcb-badge role-${user.role.toLowerCase()}`}>
                          {user.role}
                        </span>
                      </td>
                      <td>{user.region?.name ?? '—'}</td>
                      <td>{user.district ?? '—'}</td>
                      <td>{user.venue?.name ?? '—'}</td>
                      <td>{user.manager?.fullName ?? '—'}</td>
                      <td>
                        {user.isActive ? (
                          <StatusPill tone="active">Active</StatusPill>
                        ) : (
                          <StatusPill tone="inactive">Inactive</StatusPill>
                        )}
                      </td>
                      <td className="text-end">
                        <Link to={`/users/${user.id}`} className="btn btn-sm btn-outline-secondary">
                          Edit
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 ? (
              <nav className="pcb-pager" aria-label="Staff pages">
                <div className="pcb-pager-pages">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    disabled={page <= 1}
                    onClick={() => patchParams({ page: page - 1 <= 1 ? '' : String(page - 1) })}
                  >
                    Prev
                  </button>
                  {pages.map((item, index) =>
                    item === 'gap' ? (
                      <span key={`gap-${index}`} className="pcb-pager-gap">
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        className={`btn btn-sm ${item === page ? 'btn-pcb' : 'btn-outline-secondary'}`}
                        onClick={() => patchParams({ page: item <= 1 ? '' : String(item) })}
                      >
                        {item}
                      </button>
                    ),
                  )}
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    disabled={page >= totalPages}
                    onClick={() => patchParams({ page: String(page + 1) })}
                  >
                    Next
                  </button>
                </div>
                <span className="text-muted small">
                  Page {Math.min(page, totalPages)} of {totalPages}
                </span>
              </nav>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
