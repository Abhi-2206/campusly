import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { AppError } from '../utils/AppError.js';
import type { AuthUser } from '../types/express.js';

interface AccessTokenPayload extends jwt.JwtPayload {
  sub?: string;
  userId?: string;
  email?: string;
  role?: Role;
  departmentId?: string | null;
  semester?: number | null;
  section?: string | null;
}

export function verifyAccessToken(token: string): AuthUser {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new AppError(
      'JWT_ACCESS_SECRET is not configured on the server',
      500,
      'SERVER_CONFIG_ERROR',
    );
  }

  let decoded: AccessTokenPayload;
  try {
    decoded = jwt.verify(token, secret) as AccessTokenPayload;
  } catch {
    throw new AppError('Invalid or expired access token', 401, 'UNAUTHORIZED');
  }

  const id = decoded.sub ?? decoded.userId;
  if (!id || !decoded.role) {
    throw new AppError('Malformed access token payload', 401, 'UNAUTHORIZED');
  }

  return {
    id,
    email: decoded.email ?? '',
    role: decoded.role,
    departmentId: decoded.departmentId ?? null,
    semester: decoded.semester ?? null,
    section: decoded.section ?? null,
  };
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new AppError('Authentication token missing', 401, 'UNAUTHORIZED'));
    return;
  }

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          `Access denied. Required role: ${allowedRoles.join(' or ')}`,
          403,
          'FORBIDDEN',
        ),
      );
      return;
    }

    next();
  };
}
