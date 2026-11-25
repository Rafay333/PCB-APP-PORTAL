import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { sendError } from '../utils/apiResponse';
import { env } from '../config/env';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode, err.data);
  }

  if (err instanceof ZodError) {
    return sendError(res, 'Validation failed', 422, err.flatten());
  }

  if (err instanceof Error && err.name === 'MulterError') {
    return sendError(res, err.message, 400);
  }

  console.error(err);
  const message =
    env.NODE_ENV === 'production' ? 'Internal server error' : (err as Error).message;
  return sendError(res, message, 500);
}
