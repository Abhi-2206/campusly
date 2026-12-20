import type { Response } from 'express';

export interface ApiSuccessOptions<T> {
  statusCode?: number;
  message?: string;
  data?: T;
}

export function sendSuccess<T>(
  res: Response,
  { statusCode = 200, message = 'OK', data }: ApiSuccessOptions<T> = {},
): Response {
  return res.status(statusCode).json({
    success: true,
    message,
    ...(data !== undefined ? { data } : {}),
  });
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  code = 'INTERNAL_ERROR',
  details?: unknown,
): Response {
  return res.status(statusCode).json({
    success: false,
    message,
    error: {
      code,
      ...(details !== undefined ? { details } : {}),
    },
  });
}
