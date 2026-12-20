import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './attendance.controller.js';
import {
  checkInSchema,
  listSessionsQuerySchema,
  manualMarkSchema,
  reportQuerySchema,
  sessionIdParamsSchema,
  startSessionSchema,
} from './attendance.validation.js';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /attendance/sessions:
 *   post:
 *     tags: [Attendance]
 *     summary: Start a live attendance session with a short-lived code and QR code
 *     responses:
 *       201:
 *         description: Session started with qrCodeDataUrl
 */
router.post(
  '/sessions',
  requireRole('TEACHER', 'ADMIN'),
  validate({ body: startSessionSchema }),
  controller.startSession,
);

/**
 * @openapi
 * /attendance/sessions:
 *   get:
 *     tags: [Attendance]
 *     summary: List attendance sessions (role-scoped)
 *     responses:
 *       200:
 *         description: Session list
 */
router.get(
  '/sessions',
  validate({ query: listSessionsQuerySchema }),
  controller.listSessions,
);

/**
 * @openapi
 * /attendance/sessions/{id}:
 *   get:
 *     tags: [Attendance]
 *     summary: Get live attendance session details and records (Teacher/Admin)
 *     responses:
 *       200:
 *         description: Session details with enrolled roster and records
 */
router.get(
  '/sessions/:id',
  requireRole('TEACHER', 'ADMIN'),
  validate({ params: sessionIdParamsSchema }),
  controller.getSession,
);

/**
 * @openapi
 * /attendance/sessions/{id}/refresh-code:
 *   post:
 *     tags: [Attendance]
 *     summary: Regenerate the short-lived check-in code and QR code
 *     responses:
 *       200:
 *         description: Refreshed code and QR data URL
 */
router.post(
  '/sessions/:id/refresh-code',
  requireRole('TEACHER', 'ADMIN'),
  validate({ params: sessionIdParamsSchema }),
  controller.refreshCode,
);

/**
 * @openapi
 * /attendance/sessions/{id}/records:
 *   put:
 *     tags: [Attendance]
 *     summary: Manually mark or update a student's attendance in a session
 *     responses:
 *       200:
 *         description: Record updated
 */
router.put(
  '/sessions/:id/records',
  requireRole('TEACHER', 'ADMIN'),
  validate({ params: sessionIdParamsSchema, body: manualMarkSchema }),
  controller.manualMark,
);

/**
 * @openapi
 * /attendance/sessions/{id}/close:
 *   post:
 *     tags: [Attendance]
 *     summary: Close an active attendance session
 *     responses:
 *       200:
 *         description: Session closed
 */
router.post(
  '/sessions/:id/close',
  requireRole('TEACHER', 'ADMIN'),
  validate({ params: sessionIdParamsSchema }),
  controller.closeSession,
);

/**
 * @openapi
 * /attendance/check-in:
 *   post:
 *     tags: [Attendance]
 *     summary: Student check-in via short-lived code or scanned QR code
 *     responses:
 *       201:
 *         description: Checked in successfully
 *       403:
 *         description: Not enrolled or outside campus radius
 *       409:
 *         description: Duplicate check-in
 *       410:
 *         description: Expired code
 */
router.post(
  '/check-in',
  requireRole('STUDENT'),
  validate({ body: checkInSchema }),
  controller.checkIn,
);

/**
 * @openapi
 * /attendance/my-summary:
 *   get:
 *     tags: [Attendance]
 *     summary: Get student's attendance percentage per course, history, and <75% warnings
 *     responses:
 *       200:
 *         description: Student attendance summary
 */
router.get('/my-summary', requireRole('STUDENT'), controller.getMySummary);

/**
 * @openapi
 * /attendance/reports:
 *   get:
 *     tags: [Attendance]
 *     summary: Get course-wise attendance report with optional date filters (Teacher/Admin)
 *     responses:
 *       200:
 *         description: Attendance report
 */
router.get(
  '/reports',
  requireRole('TEACHER', 'ADMIN'),
  validate({ query: reportQuerySchema }),
  controller.getReport,
);

/**
 * @openapi
 * /attendance/reports/export:
 *   get:
 *     tags: [Attendance]
 *     summary: Export course-wise attendance report as CSV (Teacher/Admin)
 *     responses:
 *       200:
 *         description: CSV file download
 */
router.get(
  '/reports/export',
  requireRole('TEACHER', 'ADMIN'),
  validate({ query: reportQuerySchema }),
  controller.exportReportCsv,
);

export default router;
