import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as usersService from './users.service.js';
import type {
  ChangePasswordInput,
  DevSessionInput,
  PublicDirectoryQuery,
  UpdateMyProfileInput,
} from './users.validation.js';

function requireUser(req: Request) {
  if (!req.user) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }
  return req.user;
}

export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    const profile = await usersService.getMyProfile(requireUser(req).id);
    sendSuccess(res, { data: profile });
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req: Request, res: Response, next: NextFunction) {
  try {
    const updated = await usersService.updateMyProfile(
      requireUser(req),
      req.body as UpdateMyProfileInput,
    );
    sendSuccess(res, { message: 'Profile updated successfully', data: updated });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await usersService.changeMyPassword(
      requireUser(req).id,
      req.body as ChangePasswordInput,
    );
    sendSuccess(res, { message: 'Password updated successfully', data: result });
  } catch (err) {
    next(err);
  }
}

export async function logoutAll(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await usersService.logoutAllDevices(requireUser(req).id);
    sendSuccess(res, { message: 'Logged out from all devices', data: result });
  } catch (err) {
    next(err);
  }
}

export async function getPublicProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const profile = await usersService.getPublicProfile(req.params.id);
    sendSuccess(res, { data: profile });
  } catch (err) {
    next(err);
  }
}

export async function listPublicProfiles(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await usersService.listPublicProfiles(
      req.query as unknown as PublicDirectoryQuery,
    );
    sendSuccess(res, { data: result });
  } catch (err) {
    next(err);
  }
}

export async function getDepartments(_req: Request, res: Response, next: NextFunction) {
  try {
    const departments = await usersService.listProfileDepartments();
    sendSuccess(res, { data: departments });
  } catch (err) {
    next(err);
  }
}

export async function createDevSession(req: Request, res: Response, next: NextFunction) {
  try {
    const session = await usersService.createDevSession(req.body as DevSessionInput);
    sendSuccess(res, { message: 'Signed in', data: session });
  } catch (err) {
    next(err);
  }
}
