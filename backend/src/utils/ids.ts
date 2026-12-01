import { z } from 'zod';
import { AppError } from './AppError';

/** Database ids are integers 1, 2, 3. Tokens and form fields still send them as text. */
export function asId(value: string | number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw new AppError('Invalid id', 400);
  }
  return n;
}

function toIdOrNull(value: unknown): number | null {
  if (value == null || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(n) || n <= 0) return Number.NaN;
  return n;
}

/** Optional foreign key. Empty clears it. */
export const optionalFk = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((value, ctx) => {
    if (value == null || value === '') return null;
    const n = toIdOrNull(value);
    if (n == null || Number.isNaN(n)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Invalid id' });
      return z.NEVER;
    }
    return n;
  });

/** Optional id that stays absent when the query does not send it. */
export const optionalId = z
  .union([z.string(), z.number()])
  .optional()
  .transform((value, ctx) => {
    if (value == null || value === '') return undefined;
    const n = toIdOrNull(value);
    if (n == null || Number.isNaN(n)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Invalid id' });
      return z.NEVER;
    }
    return n;
  });
