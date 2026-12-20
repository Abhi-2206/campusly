import type { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../utils/apiResponse.js';
import { AppError } from '../../utils/AppError.js';
import * as timetableService from './timetable.service.js';
import type {
  CreateTimetableInput,
  ListTimetableQuery,
  UpcomingTimetableQuery,
  UpdateTimetableInput,
} from './timetable.validation.js';

function requireUser(req: Request) {
  if (!req.user) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }
  return req.user;
}

export async function getAll(req: Request, res: Response, next: NextFunction) {
  try {
    const entries = await timetableService.listTimetableEntries(
      requireUser(req),
      req.query as unknown as ListTimetableQuery,
    );
    sendSuccess(res, { data: entries });
  } catch (err) {
    next(err);
  }
}

export async function getToday(req: Request, res: Response, next: NextFunction) {
  try {
    const today = await timetableService.getTodayTimetable(requireUser(req));
    sendSuccess(res, { data: today });
  } catch (err) {
    next(err);
  }
}

export async function getUpcoming(req: Request, res: Response, next: NextFunction) {
  try {
    const { withinMinutes } = req.query as unknown as UpcomingTimetableQuery;
    const upcoming = await timetableService.getUpcomingClasses(
      requireUser(req),
      withinMinutes ?? 30,
    );
    sendSuccess(res, { data: upcoming });
  } catch (err) {
    next(err);
  }
}

export async function getMeta(_req: Request, res: Response, next: NextFunction) {
  try {
    const meta = await timetableService.listTimetableMeta();
    sendSuccess(res, { data: meta });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const entry = await timetableService.getTimetableEntryById(req.params.id);
    sendSuccess(res, { data: entry });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const entry = await timetableService.createTimetableEntry(req.body as CreateTimetableInput);
    sendSuccess(res, { statusCode: 201, message: 'Timetable entry created', data: entry });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const entry = await timetableService.updateTimetableEntry(
      req.params.id,
      req.body as UpdateTimetableInput,
    );
    sendSuccess(res, { message: 'Timetable entry updated', data: entry });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const deleted = await timetableService.deleteTimetableEntry(req.params.id);
    sendSuccess(res, { message: 'Timetable entry deleted', data: deleted });
  } catch (err) {
    next(err);
  }
}
