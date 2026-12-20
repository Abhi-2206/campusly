import type { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../utils/apiResponse.js';
import { AppError } from '../../utils/AppError.js';
import * as attendanceService from './attendance.service.js';
import type {
  CheckInInput,
  ListSessionsQuery,
  ManualMarkInput,
  ReportQuery,
  StartSessionInput,
} from './attendance.validation.js';

function requireUser(req: Request) {
  if (!req.user) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }
  return req.user;
}

export async function startSession(req: Request, res: Response, next: NextFunction) {
  try {
    const session = await attendanceService.startSession(
      requireUser(req),
      req.body as StartSessionInput,
    );
    sendSuccess(res, { statusCode: 201, message: 'Attendance session started', data: session });
  } catch (err) {
    next(err);
  }
}

export async function refreshCode(req: Request, res: Response, next: NextFunction) {
  try {
    const ttlSeconds =
      typeof req.body?.ttlSeconds === 'number' ? req.body.ttlSeconds : undefined;
    const session = await attendanceService.refreshSessionCode(
      requireUser(req),
      req.params.id,
      ttlSeconds,
    );
    sendSuccess(res, { message: 'Attendance code refreshed', data: session });
  } catch (err) {
    next(err);
  }
}

export async function listSessions(req: Request, res: Response, next: NextFunction) {
  try {
    const sessions = await attendanceService.listSessions(
      requireUser(req),
      req.query as unknown as ListSessionsQuery,
    );
    sendSuccess(res, { data: sessions });
  } catch (err) {
    next(err);
  }
}

export async function getSession(req: Request, res: Response, next: NextFunction) {
  try {
    const detail = await attendanceService.getSessionDetail(requireUser(req), req.params.id);
    sendSuccess(res, { data: detail });
  } catch (err) {
    next(err);
  }
}

export async function checkIn(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await attendanceService.checkInStudent(
      requireUser(req),
      req.body as CheckInInput,
    );
    sendSuccess(res, { statusCode: 201, message: 'Checked in successfully', data: result });
  } catch (err) {
    next(err);
  }
}

export async function manualMark(req: Request, res: Response, next: NextFunction) {
  try {
    const record = await attendanceService.manualMarkAttendance(
      requireUser(req),
      req.params.id,
      req.body as ManualMarkInput,
    );
    sendSuccess(res, { message: 'Attendance record updated', data: record });
  } catch (err) {
    next(err);
  }
}

export async function closeSession(req: Request, res: Response, next: NextFunction) {
  try {
    const closed = await attendanceService.closeSession(requireUser(req), req.params.id);
    sendSuccess(res, { message: 'Attendance session closed', data: closed });
  } catch (err) {
    next(err);
  }
}

export async function getMySummary(req: Request, res: Response, next: NextFunction) {
  try {
    const summary = await attendanceService.getStudentSummary(requireUser(req));
    sendSuccess(res, { data: summary });
  } catch (err) {
    next(err);
  }
}

export async function getReport(req: Request, res: Response, next: NextFunction) {
  try {
    const report = await attendanceService.getAttendanceReport(
      requireUser(req),
      req.query as unknown as ReportQuery,
    );
    sendSuccess(res, { data: report });
  } catch (err) {
    next(err);
  }
}

export async function exportReportCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const csv = await attendanceService.exportAttendanceReportCsv(
      requireUser(req),
      req.query as unknown as ReportQuery,
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="campusly-attendance-report.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}
