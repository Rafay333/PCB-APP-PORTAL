import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { PageHeader } from '../components/PageHeader';
import { StatusPill } from '../components/StatusPill';
import { getPageMeta } from '../config/navigation';
import type { ApiResponse, DistrictSummary, RegionSummary } from '../types/api';

type DistrictRow = DistrictSummary & { regionName: string };

function errorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (message) return message;
  }
  return fallback;
}

export function DistrictsPage() {
  const meta = getPageMeta('/districts');
  const queryClient = useQueryClient();
  const [regionId, setRegionId] = useState('');
  const [name, setName] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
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
      await api.post<ApiResponse<unknown>>(`/regions/${regionId}/districts`, {
        name: name.trim(),
      });
    },
    onSuccess: async () => {
      setName('');
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['regions'] });
      await queryClient.invalidateQueries({ queryKey: ['form-regions'] });
    },
    onError: (err: unknown) => setError(errorMessage(err, 'Could not add the district.')),
  });

  function onCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!regionId) {
      setError('Select a region for this district.');
      return;
    }
    createMutation.mutate();
  }

  const regions = query.data ?? [];
  const districts = useMemo<DistrictRow[]>(
    () =>
      regions.flatMap((region) =>
        (region.districts ?? []).map((district) => ({
          ...district,
          regionId: district.regionId ?? region.id,
          regionName: region.name,
        })),
      ),
    [regions],
  );
  const filtered = regionFilter
    ? districts.filter((district) => district.regionName === regionFilter)
    : districts;
  const regionNames = [...new Set(districts.map((district) => district.regionName))].sort((a, b) =>
    a.localeCompare(b),
  );

  return (
    <>
      <PageHeader kicker={meta.kicker} title={meta.title} lead={meta.lead} />

      <form className="panel mb-3" onSubmit={onCreate}>
        <h3 className="h6 mb-3">Add district</h3>
        {error ? (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        ) : null}
        <div className="row g-3 align-items-end">
          <div className="col-md-4">
            <label className="form-label fw-semibold" htmlFor="districtRegion">
              Region
            </label>
            <select
              id="districtRegion"
              className="form-select"
              required
              value={regionId}
              onChange={(event) => setRegionId(event.target.value)}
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
            <label className="form-label fw-semibold" htmlFor="districtName">
              District name
            </label>
            <input
              id="districtName"
              className="form-control"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="For example Hafizabad"
            />
          </div>
          <div className="col-md-3">
            <button type="submit" className="btn btn-pcb" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Saving…' : 'Add district'}
            </button>
          </div>
        </div>
      </form>

      <div className="panel table-wrap">
        <div className="pcb-filter-bar">
          <select
            className="form-select"
            value={regionFilter}
            onChange={(event) => setRegionFilter(event.target.value)}
          >
            <option value="">All regions</option>
            {regionNames.map((regionName) => (
              <option key={regionName} value={regionName}>
                {regionName}
              </option>
            ))}
          </select>
        </div>

        {query.isLoading ? (
          <p className="text-muted mb-0">Loading districts…</p>
        ) : filtered.length === 0 ? (
          <p className="text-muted mb-0">No districts for this region yet.</p>
        ) : (
          <div className="data-grid-scroll">
            <table className="table pcb-table align-middle mb-0">
              <thead>
                <tr>
                  <th>Region</th>
                  <th>District</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((district) => (
                  <tr key={district.id}>
                    <td>{district.regionName}</td>
                    <td>
                      <strong>{district.name}</strong>
                    </td>
                    <td>
                      {district.isActive ? (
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
