import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { PageHeader } from '../components/PageHeader';
import { StatusPill } from '../components/StatusPill';
import { getPageMeta } from '../config/navigation';
import type { ApiResponse, RegionSummary } from '../types/api';

function errorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (message) return message;
  }
  return fallback;
}

export function RegionsPage() {
  const { user } = useAuth();
  const isSuper = user?.role === 'ADMIN';
  const meta = getPageMeta('/regions');
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ['regions'],
    queryFn: async () => {
      const { data: res } = await api.get<ApiResponse<RegionSummary[]>>('/regions');
      return res.data ?? [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post<ApiResponse<unknown>>('/regions', {
        name: name.trim(),
        code: code.trim() || undefined,
      });
    },
    onSuccess: async () => {
      setName('');
      setCode('');
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['regions'] });
      await queryClient.invalidateQueries({ queryKey: ['form-regions'] });
    },
    onError: (err: unknown) => setError(errorMessage(err, 'Could not add the region.')),
  });

  function onCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    createMutation.mutate();
  }

  const regions = query.data ?? [];
  const staff = regions.reduce((sum, r) => sum + (r._count?.users ?? 0), 0);
  const venues = regions.reduce((sum, r) => sum + (r._count?.venues ?? 0), 0);
  const active = regions.filter((r) => r.isActive).length;

  return (
    <>
      <PageHeader
        kicker={meta.kicker}
        title={isSuper ? meta.title : 'Your region'}
        lead={isSuper ? meta.lead : 'You can view your assigned region only.'}
      />

      {isSuper ? (
        <form className="panel mb-3" onSubmit={onCreate}>
          <h3 className="h6 mb-3">Add region</h3>
          {error ? (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          ) : null}
          <div className="row g-3 align-items-end">
            <div className="col-md-5">
              <label className="form-label fw-semibold" htmlFor="regionName">
                Region name
              </label>
              <input
                id="regionName"
                className="form-control"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold" htmlFor="regionCode">
                Code
              </label>
              <input
                id="regionCode"
                className="form-control"
                placeholder="Optional, for example RAWALPINDI"
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
            </div>
            <div className="col-md-3">
              <button type="submit" className="btn btn-pcb" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Saving…' : 'Add region'}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="label">Official regions</div>
          <div className="value">{regions.length || '—'}</div>
        </div>
        <div className="kpi-card">
          <div className="label">Staff on register</div>
          <div className="value">{staff || '—'}</div>
        </div>
        <div className="kpi-card">
          <div className="label">Venues &amp; grounds</div>
          <div className="value">{venues || '—'}</div>
        </div>
        <div className="kpi-card">
          <div className="label">Active regions</div>
          <div className="value">{active || '—'}</div>
        </div>
      </div>

      <div className="panel table-wrap">
        {query.isLoading ? (
          <p className="text-muted mb-0">Loading regions…</p>
        ) : (
          <div className="data-grid-scroll">
            <table className="table pcb-table align-middle mb-0">
              <thead>
                <tr>
                  <th>Region</th>
                  <th>Code</th>
                  <th>Staff</th>
                  <th>Venues</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {regions.map((region) => (
                  <tr key={region.id}>
                    <td>
                      <strong>{region.name}</strong>
                    </td>
                    <td>{region.code}</td>
                    <td>{region._count?.users ?? 0}</td>
                    <td>{region._count?.venues ?? 0}</td>
                    <td>
                      {region.isActive ? (
                        <StatusPill tone="active">Active</StatusPill>
                      ) : (
                        <StatusPill tone="inactive">Inactive</StatusPill>
                      )}
                    </td>
                    <td className="text-end">
                      <Link to="/venues" className="btn btn-sm btn-outline-secondary">
                        Grounds
                      </Link>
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
