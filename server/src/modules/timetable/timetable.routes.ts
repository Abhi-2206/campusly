import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './timetable.controller.js';
import {
  createTimetableSchema,
  listTimetableQuerySchema,
  timetableIdParamsSchema,
  upcomingTimetableQuerySchema,
  updateTimetableSchema,
} from './timetable.validation.js';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /timetable:
 *   get:
 *     tags: [Timetable]
 *     summary: List timetable entries (role-scoped with optional filters)
 *     parameters:
 *       - in: query
 *         name: dayOfWeek
 *         schema: { type: string, enum: [MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY] }
 *       - in: query
 *         name: courseId
 *         schema: { type: string }
 *       - in: query
 *         name: teacherId
 *         schema: { type: string }
 *       - in: query
 *         name: departmentId
 *         schema: { type: string }
 *       - in: query
 *         name: semester
 *         schema: { type: integer }
 *       - in: query
 *         name: section
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of timetable entries
 */
router.get('/', validate({ query: listTimetableQuerySchema }), controller.getAll);

/**
 * @openapi
 * /timetable/today:
 *   get:
 *     tags: [Timetable]
 *     summary: Get today's classes with current and next class highlighted
 *     responses:
 *       200:
 *         description: Today's classified timetable entries
 */
router.get('/today', controller.getToday);

/**
 * @openapi
 * /timetable/upcoming:
 *   get:
 *     tags: [Timetable]
 *     summary: Get upcoming classes within a minute window (for notifications reminders)
 *     parameters:
 *       - in: query
 *         name: withinMinutes
 *         schema: { type: integer, default: 30, minimum: 1, maximum: 240 }
 *     responses:
 *       200:
 *         description: Upcoming classes with minutesUntilStart
 */
router.get('/upcoming', validate({ query: upcomingTimetableQuerySchema }), controller.getUpcoming);

/**
 * @openapi
 * /timetable/meta:
 *   get:
 *     tags: [Timetable]
 *     summary: List departments, courses, and teachers for timetable filters and admin forms
 *     responses:
 *       200:
 *         description: Metadata options
 */
router.get('/meta', controller.getMeta);

/**
 * @openapi
 * /timetable/{id}:
 *   get:
 *     tags: [Timetable]
 *     summary: Get a single timetable entry
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Timetable entry
 *       404:
 *         description: Not found
 */
router.get('/:id', validate({ params: timetableIdParamsSchema }), controller.getOne);

/**
 * @openapi
 * /timetable:
 *   post:
 *     tags: [Timetable]
 *     summary: Create a timetable entry (Admin only, conflict checked)
 *     responses:
 *       201:
 *         description: Created
 *       409:
 *         description: Conflict with teacher, room, or section
 */
router.post(
  '/',
  requireRole('ADMIN'),
  validate({ body: createTimetableSchema }),
  controller.create,
);

/**
 * @openapi
 * /timetable/{id}:
 *   patch:
 *     tags: [Timetable]
 *     summary: Update a timetable entry (Admin only, conflict checked)
 *     responses:
 *       200:
 *         description: Updated
 *       409:
 *         description: Conflict with teacher, room, or section
 */
router.patch(
  '/:id',
  requireRole('ADMIN'),
  validate({ params: timetableIdParamsSchema, body: updateTimetableSchema }),
  controller.update,
);

/**
 * @openapi
 * /timetable/{id}:
 *   delete:
 *     tags: [Timetable]
 *     summary: Delete a timetable entry (Admin only)
 *     responses:
 *       200:
 *         description: Deleted
 */
router.delete(
  '/:id',
  requireRole('ADMIN'),
  validate({ params: timetableIdParamsSchema }),
  controller.remove,
);

export default router;
