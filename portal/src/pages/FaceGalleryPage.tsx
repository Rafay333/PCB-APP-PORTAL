import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { FaceAvatar } from '../components/FaceAvatar';
import { PageHeader } from '../components/PageHeader';
import { StatusPill } from '../components/StatusPill';
import { getPageMeta } from '../config/navigation';
import type { ApiResponse, UserListResult } from '../types/api';

export function FaceGalleryPage() {
  const meta = getPageMeta('/faces');
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const region = params.get('region') ?? '';
  const venue = params.get('venue') ?? '';
  const manager = params.get('manager') ?? '';

  const query = useQuery({
    queryKey: ['users', 'faces'],
    queryFn: async () => {
      const { data: res } = await api.get<ApiResponse<UserListResult>>('/users', {
        params: { page: 1, limit: 200 },
      });
      return res.data;
    },
  });

  const items = query.data?.items ?? [];
  const regions = useMemo(
    () => [...new Set(items.map((u) => u.region?.name).filter(Boolean))] as string[],
    [items],
  );
  const venues = useMemo(
    () => [...new Set(items.map((u) => u.venue?.name).filter(Boolean))] as string[],
    [items],
  );
  const managers = useMemo(
    () => [...new Set(items.map((u) => u.manager?.fullName).filter(Boolean))] as string[],
    [items],
  );

  const filtered = items.filter((user) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      user.fullName.toLowerCase().includes(q) ||
      user.employeeId.toLowerCase().includes(q);
    const matchesRegion = !region || user.region?.name === region;
    const matchesVenue = !venue || user.venue?.name === venue;
    const matchesManager = !manager || user.manager?.fullName === manager;
    return matchesSearch && matchesRegion && matchesVenue && matchesManager;
  });

  function patch(next: Record<string, string>) {
    const copy = new URLSearchParams(params);
    Object.entries(next).forEach(([key, value]) => {
      if (value) copy.set(key, value);
      else copy.delete(key);
    });
    setParams(copy);
  }

  return (
    <>
      <PageHeader kicker={meta.kicker} title={meta.title} lead={meta.lead} />

      <div className="pcb-filter-bar pcb-filter-bar-flush">
        <div className="pcb-search">
          <i className="bi bi-search" aria-hidden />
          <input
            className="form-control"
            placeholder="Search by employee name or ID…"
            value={search}
            onChange={(e) => patch({ search: e.target.value })}
          />
        </div>
        <select className="form-select" value={region} onChange={(e) => patch({ region: e.target.value })}>
          <option value="">All regions</option>
          {regions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <select className="form-select" value={venue} onChange={(e) => patch({ venue: e.target.value })}>
          <option value="">All venues</option>
          {venues.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <select
          className="form-select"
          value={manager}
          onChange={(e) => patch({ manager: e.target.value })}
        >
          <option value="">All managers</option>
          {managers.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {query.isLoading ? (
        <p className="text-muted">Loading face records…</p>
      ) : (
        <>
          <p className="pcb-result-count">
            Showing {filtered.length} of {items.length} employees
          </p>
          <div className="face-grid">
            {filtered.map((user) => (
              <article key={user.id} className="face-card">
                <div className="face-card-photo">
                  <FaceAvatar name={user.fullName} photoUrl={user.facePhotoPath} size="lg" />
                  <div className="face-card-badge">
                    {user.faceRegistered ? (
                      <StatusPill tone="enrolled">Enrolled</StatusPill>
                    ) : (
                      <StatusPill tone="pending">Pending</StatusPill>
                    )}
                  </div>
                </div>
                <div className="face-card-body">
                  <h3>{user.fullName}</h3>
                  <p className="face-card-id">{user.employeeId}</p>
                  <p className="face-card-meta">
                    <i className="bi bi-geo-alt" aria-hidden />
                    {user.region?.name ?? 'Unassigned region'}
                  </p>
                  <p className="face-card-meta">
                    <i className="bi bi-flag" aria-hidden />
                    {user.venue?.name ?? 'No venue'}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}
