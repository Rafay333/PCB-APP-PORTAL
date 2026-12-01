import { Response } from 'express';

const ID_KEYS = new Set([
  'id',
  'userId',
  'regionId',
  'venueId',
  'districtId',
  'managerId',
  'markedByUserId',
  'reviewedById',
]);

/** Database ids are 1, 2, 3. The app still receives them as strings. */
function stringifyIds(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stringifyIds);
  if (value instanceof Date || value == null || typeof value !== 'object') return value;
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (ID_KEYS.has(key) && typeof item === 'number') out[key] = String(item);
    else out[key] = stringifyIds(item);
  }
  return out;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode = 200,
): Response {
  return res.status(statusCode).json({
    success: true,
    message,
    data: stringifyIds(data),
  });
}

export function sendError(
  res: Response,
  message: string,
  statusCode = 400,
  data: unknown = null,
): Response {
  return res.status(statusCode).json({
    success: false,
    message,
    data,
  });
}
