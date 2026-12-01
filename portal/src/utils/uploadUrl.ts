import { config } from '../config';

/** Turn `/uploads/faces/...` into a full URL for <img src>. */
export function resolveUploadUrl(path: string | null | undefined): string | undefined {
  const raw = path?.trim();
  if (!raw) return undefined;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  const apiBase = config.apiBaseUrl.replace(/\/api\/v1\/?$/, '');
  return `${apiBase}${raw.startsWith('/') ? raw : `/${raw}`}`;
}