import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { PageHeader } from '../components/PageHeader';
import { StatusPill } from '../components/StatusPill';
import { getPageMeta } from '../config/navigation';
import type { ApiResponse, RegionSummary, VenueSummary } from '../types/api';

function flattenVenues(regions: RegionSummary[]): VenueSummary[] {
  return regions.flatMap((region) =>
    (region.venues ?? []).map((venue) => ({
      ...venue,
      regionId: venue.regionId ?? region.id,
      regionName: venue.regionName ?? region.name,
    })),
  );
}

function errorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (message) return message;
  }
  return fallback;
}

export function VenuesPage() {
  const { user } = useAuth();
  const isSuper = user?.role === 'ADMIN';
  const meta = getPageMeta('/venues');
  const queryClient = useQueryClient();
  const [regionFilter, setRegionFilter] = useState('');
  const [venueName, setVenueName] = useState('');
  const [venueRegionId, setVenueRegionId] = useState('');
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
      await api.post<ApiResponse<unknown>>(`/regions/${venueRegionId}/venues`, {
        name: venueName.trim(),
      });
    },
    onSuccess: async () => {
      setVenueName('');
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['regions'] });
      await queryClient.invalidateQueries({ queryKey: ['form-regions'] });
    },
    onError: (err: unknown) => setError(errorMessage(err, 'Could not add the venue.')),
  });

  function onCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!venueRegionId) {
      setError('Select a region for this venue.');
      return;
    }
    createMutation.mutate();
  }

  const regions = query.data ?? [];
  const venues = useMemo(() => flattenVenues(regions), [regions]);
  const filtered = regionFilter ? venues.filter((v) => v.regionName === regionFilter) : venues;
  const featured = [...filtered].sort((a, b) => (b._count?.users ?? 0) - (a._count?.users ?? 0))[0];
  const staff = venues.reduce((sum, v) => sum + (v._count?.users ?? 0), 0);
  const enrolled = venues.reduce((sum, v) => sum + (v.enrolled ?? 0), 0);
  const matchPct = staff > 0 ? Math.round((enrolled / staff) * 1000) / 10 : 0;
  const regionNames = [...new Set(venues.map((v) => v.regionName).filter(Boolean))] as string[];

  return (
    <>
      <PageHeader
        kicker={meta.kicker}
        title={isSuper ? meta.title : 'Your venues'}
        lead={isSuper ? meta.lead : 'Venues and grounds in your region only.'}
      />

      {isSuper ? (
        <form className="panel mb-3" onSubmit={onCreate}>
          <h3 className="h6 mb-3">Add venue</h3>
          {error ? (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          ) : null}
          <div className="row g-3 align-items-end">
            <div className="col-md-4">
              <label className="form-label fw-semibold" htmlFor="venueRegion">
                Region
              </label>
              <select
                id="venueRegion"
                className="form-select"
                required
                value={venueRegionId}
                onChange={(event) => setVenueRegionId(event.target.value)}
              >
                <option value="">Select region</option>
                {regions.map((region) => (
                  <option key={region.id} value={region.id}>
                    {region.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-5">
              <label className="form-label fw-semibold" htmlFor="venueName">
                Venue name
              </label>
              <input
                id="venueName"
                className="form-control"
                required
                value={venueName}
                onChange={(event) => setVenueName(event.target.value)}
              />
            </div>
            <div className="col-md-3">
              <button type="submit" className="btn btn-pcb" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Saving…' : 'Add venue'}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {featured ? (
        <section className="venue-hero">
          <div className="venue-hero-copy">
            <p className="pcb-kicker">Featured ground</p>
            <h3>{featured.name}</h3>
            <p className="venue-hero-meta">
              {featured.regionName}
              {featured.managerName ? ` · ${featured.managerName}` : ''}
            </p>
            <div className="venue-hero-stats">
              <div>
                <strong>{featured._count?.users ?? 0}</strong>
                <span>Assigned staff</span>
              </div>
              <div>
                <strong>{featured.enrolled ?? 0}</strong>
                <span>Face enrolled</span>
              </div>
              <div>
                <StatusPill tone="active">Active</StatusPill>
              </div>
            </div>
          </div>
          <div className="venue-hero-visual" aria-hidden>
            <span>{matchPct}%</span>
            <small>Face match coverage</small>
          </div>
        </section>
      ) : null}

      <div className="panel table-wrap">
        <div className="pcb-filter-bar">
          <select
            className="form-select"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
          >
            <option value="">All regions</option>
            {regionNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {query.isLoading ? (
          <p className="text-muted mb-0">Loading venues…</p>
        ) : filtered.length === 0 ? (
          <p className="text-muted mb-0">No venues returned for this filter yet.</p>
        ) : (
          <div className="data-grid-scroll">
            <table className="table pcb-table align-middle mb-0">
              <thead>
                <tr>
                  <th>Region</th>
                  <th>Ground / venue</th>
                  <th>Ground manager</th>
                  <th>Assigned staff</th>
                  <th>Face enrolled</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((venue) => (
                  <tr key={venue.id}>
                    <td>{venue.regionName ?? '—'}</td>
                    <td>
                      <strong>{venue.name}</strong>
                    </td>
                    <td>{venue.managerName ?? '—'}</td>
                    <td>{venue._count?.users ?? 0}</td>
                    <td>{venue.enrolled ?? '—'}</td>
                    <td>
                      {venue.isActive ? (
                        <StatusPill tone="active">Active</StatusPill>
                      ) : (
                        <StatusPill tone="inactive">Inactive</StatusPill>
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
