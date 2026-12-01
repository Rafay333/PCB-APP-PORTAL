import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { PageHeader } from '../components/PageHeader';
import { getPageMeta } from '../config/navigation';
import type { ApiResponse, PublicUser, RegionSummary, Role, UserListResult } from '../types/api';

function asRegionList(payload: unknown): RegionSummary[] {
  if (Array.isArray(payload)) return payload as RegionSummary[];
  if (payload && typeof payload === 'object' && Array.isArray((payload as { items?: unknown }).items)) {
    return (payload as { items: RegionSummary[] }).items;
  }
  return [];
}

async function fetchByRole(role: Role): Promise<PublicUser[]> {
  const items: PublicUser[] = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;
  while (items.length < total && page <= 20) {
    const { data: res } = await api.get<ApiResponse<UserListResult>>('/users', {
      params: { page, limit: 100, role },
    });
    const batch = res.data?.items ?? [];
    total = res.data?.total ?? batch.length;
    items.push(...batch);
    if (batch.length === 0) break;
    page += 1;
  }
  return items;
}

function ManagerPicker({
  people,
  value,
  regionName,
  disabled,
  onChange,
}: {
  people: PublicUser[];
  value: string;
  regionName: string;
  disabled: boolean;
  onChange: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const selected = people.find((person) => String(person.id) === value);
  const needle = query.trim().toLowerCase();
  const shown = people.filter((person) => {
    if (!needle) return true;
    return `${person.fullName} ${person.employeeId}`.toLowerCase().includes(needle);
  });

  return (
    <div className="manager-pick">
      <input
        id="managerId"
        className="form-control"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        autoComplete="off"
        disabled={disabled}
        placeholder={disabled ? 'Select a region first' : 'Type a manager name'}
        value={open ? query : (selected?.fullName ?? '')}
        onFocus={() => {
          setOpen(true);
          setQuery('');
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          onChange('');
        }}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 160);
        }}
      />
      {open && !disabled ? (
        <ul className="manager-pick-list" role="listbox">
          {shown.length === 0 ? (
            <li className="manager-pick-empty">
              {regionName ? `No manager in ${regionName}` : 'No managers'}
            </li>
          ) : (
            shown.map((person) => (
              <li key={person.id}>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onChange(String(person.id));
                    setQuery('');
                    setOpen(false);
                  }}
                >
                  <strong>{person.fullName}</strong>
                  <span>
                    {person.employeeId}
                    {person.region?.name ? ` · ${person.region.name}` : ''}
                    {person.venue?.name ? ` · ${person.venue.name}` : ''}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}

export function UserFormPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user: actor } = useAuth();
  const isSuper = actor?.role === 'ADMIN';
  const availableRoles: Role[] = isSuper
    ? ['ADMIN', 'REGION_ADMIN', 'MANAGER', 'EMPLOYEE']
    : ['MANAGER', 'EMPLOYEE'];

  const [form, setForm] = useState({
    email: '',
    password: '',
    fullName: '',
    cnic: '',
    employeeId: '',
    department: '',
    designation: '',
    districtId: '',
    phone: '',
    role: 'EMPLOYEE' as Role,
    managerId: '',
    regionId: '',
    venueId: '',
    isActive: true,
  });
  const [resetPassword, setResetPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const userQuery = useQuery({
    enabled: !isNew && Boolean(id),
    queryKey: ['user', id],
    queryFn: async () => {
      const { data: res } = await api.get<ApiResponse<PublicUser>>(`/users/${id}`);
      return res.data;
    },
  });

  const managersQuery = useQuery({
    queryKey: ['staff-managers'],
    queryFn: async () => {
      const [managers, admins] = await Promise.all([fetchByRole('MANAGER'), fetchByRole('ADMIN')]);
      const byId = new Map<string, PublicUser>();
      for (const person of [...managers, ...admins]) {
        if (person.isActive) byId.set(String(person.id), person);
      }
      return [...byId.values()].sort((a, b) => a.fullName.localeCompare(b.fullName));
    },
  });

  const regionsQuery = useQuery({
    queryKey: ['form-regions'],
    queryFn: async () => {
      try {
        const { data: res } = await api.get<ApiResponse<unknown>>('/regions');
        const rows = asRegionList(res.data);
        if (rows.length > 0) return rows;
      } catch {
        // Fall through and collect regions already assigned to staff.
      }
      const people = await fetchByRole('EMPLOYEE');
      const byId = new Map<string, RegionSummary>();
      for (const person of people) {
        if (!person.region?.id) continue;
        const regionId = String(person.region.id);
        const current = byId.get(regionId) ?? {
          id: regionId,
          code: person.region.code,
          name: person.region.name,
          isActive: true,
          _count: { users: 0, venues: 0 },
          venues: [],
          districts: [],
        };
        if (person.venue?.id && !current.venues?.some((venue) => venue.id === person.venue?.id)) {
          current.venues = [
            ...(current.venues ?? []),
            {
              id: String(person.venue.id),
              name: person.venue.name,
              isActive: true,
              regionId,
              regionName: person.region.name,
            },
          ];
        }
        byId.set(regionId, current);
      }
      return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
    },
  });

  useEffect(() => {
    const user = userQuery.data;
    if (!user) return;
    setForm({
      email: user.email,
      password: '',
      fullName: user.fullName,
      cnic: user.cnic ?? '',
      employeeId: user.employeeId,
      department: user.department ?? '',
      designation: user.designation ?? '',
      districtId: user.districtId ? String(user.districtId) : '',
      phone: user.phone ?? '',
      role: user.role,
      managerId: user.managerId ?? '',
      regionId: user.regionId ?? '',
      venueId: user.venueId ?? '',
      isActive: user.isActive,
    });
  }, [userQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = {
        email: form.email,
        fullName: form.fullName,
        employeeId: form.employeeId,
        department: form.department || null,
        designation: form.designation || null,
        phone: form.phone || undefined,
        cnic: form.cnic.trim() || null,
        districtId: form.districtId || null,
        role: form.role,
        isActive: form.isActive,
      };
      if (form.role === 'EMPLOYEE') {
        body.managerId = form.managerId || null;
      } else {
        body.managerId = null;
      }
      if (isSuper) {
        body.regionId = form.regionId || null;
      }
      body.venueId = form.venueId || null;
      if (isNew) {
        body.password = form.password;
        const { data: res } = await api.post<ApiResponse<PublicUser>>('/users', body);
        return res.data;
      }
      if (form.password) {
        body.password = form.password;
      }
      const { data: res } = await api.patch<ApiResponse<PublicUser>>(`/users/${id}`, body);
      return res.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      navigate('/users');
    },
  });

  const resetMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/users/${id}/reset-password`, { newPassword: resetPassword });
    },
    onSuccess: () => {
      setResetPassword('');
      setError(null);
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/users/${id}/deactivate`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      navigate('/users');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (isNew && form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.cnic.trim() && form.cnic.replace(/\D/g, '').length !== 13) {
      setError('CNIC must be 13 digits.');
      return;
    }
    if (form.role === 'EMPLOYEE' && !form.managerId) {
      setError('Select a manager from this region.');
      return;
    }
    if (isSuper && (form.role === 'REGION_ADMIN' || form.role === 'EMPLOYEE') && regions.length > 0 && !form.regionId) {
      setError('Select a region for this staff member.');
      return;
    }
    if (form.role === 'EMPLOYEE' && districtOptions.length > 0 && !form.districtId) {
      setError(`Select a district in ${selectedRegionName || 'this region'}.`);
      return;
    }
    saveMutation.mutate(undefined, {
      onError: (err: unknown) => {
        const msg =
          err && typeof err === 'object' && 'response' in err
            ? ((err as { response?: { data?: { message?: string } } }).response?.data?.message ??
              'Save failed')
            : 'Save failed';
        setError(msg);
      },
    });
  }

  const regions = regionsQuery.data ?? [];
  const managers = managersQuery.data ?? [];
  const selectedRegionId = isSuper ? form.regionId : (actor?.regionId ?? '');
  const selectedRegion = regions.find((region) => String(region.id) === String(selectedRegionId));
  const selectedRegionName = selectedRegion?.name ?? actor?.region?.name ?? '';
  const venueOptions = [...(selectedRegion?.venues ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  const districtOptions = [...(selectedRegion?.districts ?? [])]
    .filter((district) => district.isActive !== false)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((district) => ({ value: String(district.id), name: district.name }));
  const managersInRegion = selectedRegionId
    ? managers.filter((person) => String(person.regionId ?? '') === String(selectedRegionId))
    : [];
  const needsRegion = isSuper && (form.role === 'EMPLOYEE' || form.role === 'REGION_ADMIN');

  if (!isNew && userQuery.isLoading) {
    return <p className="text-muted">Loading user…</p>;
  }

  const meta = getPageMeta(isNew ? '/users/new' : `/users/${id}`);

  return (
    <>
      <PageHeader
        kicker={meta.kicker}
        title={meta.title}
        lead={meta.lead}
        actions={
          <>
            <span className="pcb-step">Step 1 of 2</span>
            <Link to="/users" className="btn btn-outline-secondary btn-sm">
              <i className="bi bi-arrow-left" /> Back to staff list
            </Link>
          </>
        }
      />

      <div className="panel">
        {error ? (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        ) : null}
        <form onSubmit={onSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-semibold" htmlFor="fullName">
                Full name
              </label>
              <input
                id="fullName"
                className="form-control"
                required
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold" htmlFor="employeeId">
                Employee ID
              </label>
              <input
                id="employeeId"
                className="form-control"
                required
                value={form.employeeId}
                onChange={(e) => setForm((f) => ({ ...f, employeeId: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                className="form-control"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold" htmlFor="cnic">
                CNIC
              </label>
              <input
                id="cnic"
                className="form-control"
                inputMode="numeric"
                placeholder="12345-1234567-1"
                required={form.role === 'EMPLOYEE'}
                value={form.cnic}
                onChange={(e) => setForm((f) => ({ ...f, cnic: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold" htmlFor="phone">
                Phone
              </label>
              <input
                id="phone"
                className="form-control"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold" htmlFor="role">
                Role
              </label>
              <select
                id="role"
                className="form-select"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}
              >
                {availableRoles.map((r) => (
                  <option key={r} value={r}>
                    {r === 'REGION_ADMIN' ? 'REGION ADMIN' : r}
                  </option>
                ))}
              </select>
            </div>
            {isSuper ? (
              <div className="col-md-4">
                <label className="form-label fw-semibold" htmlFor="regionId">
                  Region
                </label>
                <select
                  id="regionId"
                  className="form-select"
                  required={needsRegion && regions.length > 0}
                  value={form.regionId}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      regionId: e.target.value,
                      venueId: '',
                      districtId: '',
                      managerId: '',
                    }))
                  }
                >
                  <option value="">{regionsQuery.isLoading ? 'Loading regions…' : 'Select region'}</option>
                  {regions.map((region) => (
                    <option key={region.id} value={String(region.id)}>
                      {region.name}
                    </option>
                  ))}
                </select>
                {!regionsQuery.isLoading && regions.length === 0 ? (
                  <div className="form-text">No regions are available yet.</div>
                ) : null}
              </div>
            ) : (
              <div className="col-md-4">
                <label className="form-label fw-semibold">Region</label>
                <input
                  className="form-control"
                  value={actor?.region?.name ?? 'Assigned region'}
                  disabled
                />
              </div>
            )}
            <div className="col-md-4">
              <label className="form-label fw-semibold" htmlFor="venueId">
                Venue
              </label>
              <select
                id="venueId"
                className="form-select"
                value={form.venueId}
                disabled={!selectedRegionId}
                onChange={(e) => setForm((f) => ({ ...f, venueId: e.target.value }))}
              >
                <option value="">
                  {!selectedRegionId
                    ? 'Select a region first'
                    : venueOptions.length === 0
                      ? 'No venues in this region'
                      : 'Select venue'}
                </option>
                {venueOptions.map((venue) => (
                  <option key={venue.id} value={String(venue.id)}>
                    {venue.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold" htmlFor="districtId">
                District
              </label>
              <select
                id="districtId"
                className="form-select"
                required={form.role === 'EMPLOYEE' && districtOptions.length > 0}
                value={form.districtId}
                disabled={!selectedRegionId}
                onChange={(e) => setForm((f) => ({ ...f, districtId: e.target.value }))}
              >
                <option value="">
                  {!selectedRegionId
                    ? 'Select a region first'
                    : districtOptions.length === 0
                      ? 'No districts in this region'
                      : 'Select district'}
                </option>
                {districtOptions.map((district) => (
                  <option key={district.value} value={district.value}>
                    {district.name}
                  </option>
                ))}
              </select>
              {selectedRegionId && districtOptions.length > 0 ? (
                <div className="form-text">Districts listed for {selectedRegionName}.</div>
              ) : null}
            </div>
            {form.role === 'EMPLOYEE' ? (
              <div className="col-md-8">
                <label className="form-label fw-semibold" htmlFor="managerId">
                  Manager
                </label>
                <ManagerPicker
                  people={managersInRegion}
                  value={form.managerId}
                  regionName={selectedRegionName}
                  disabled={!selectedRegionId || managersQuery.isLoading}
                  onChange={(managerId) => setForm((current) => ({ ...current, managerId }))}
                />
                {!selectedRegionId ? (
                  <div className="form-text">Select the employee region first. Only that region’s managers are listed.</div>
                ) : null}
                {selectedRegionId && !managersQuery.isLoading && managersInRegion.length === 0 ? (
                  <div className="form-text">
                    No manager is assigned to {selectedRegionName || 'this region'}.
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="col-md-6">
              <label className="form-label fw-semibold" htmlFor="department">
                Department
              </label>
              <input
                id="department"
                className="form-control"
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold" htmlFor="designation">
                Designation
              </label>
              <input
                id="designation"
                className="form-control"
                value={form.designation}
                onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold" htmlFor="password">
                {isNew ? 'Initial password' : 'New password (optional)'}
              </label>
              <input
                id="password"
                type="password"
                className="form-control"
                required={isNew}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
            </div>
            {!isNew ? (
              <div className="col-12">
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="isActive"
                    checked={form.isActive}
                    onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                  />
                  <label className="form-check-label" htmlFor="isActive">
                    Active account
                  </label>
                </div>
              </div>
            ) : null}
            <div className="col-12">
              <button type="submit" className="btn btn-pcb" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </form>

        {!isNew ? (
          <div className="border-top pt-4 mt-4">
            <h3 className="h6 text-uppercase text-muted">Admin actions</h3>
            <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
              <input
                type="password"
                className="form-control"
                style={{ maxWidth: 280 }}
                placeholder="Set new password"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={!resetPassword || resetMutation.isPending}
                onClick={() => resetMutation.mutate()}
              >
                Reset password
              </button>
            </div>
            <button
              type="button"
              className="btn btn-outline-danger"
              disabled={deactivateMutation.isPending}
              onClick={() => {
                if (window.confirm('Deactivate this user? They cannot sign in to the app.')) {
                  deactivateMutation.mutate();
                }
              }}
            >
              Deactivate user
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}