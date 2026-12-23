import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './admin.controller.js';
import {
  bulkEnrollmentSchema,
  changeUserRoleSchema,
  courseIdParamsSchema,
  createCourseSchema,
  createDepartmentSchema,
  createEnrollmentSchema,
  createUserSchema,
  idParamsSchema,
  importUsersCsvSchema,
  listAuditLogsQuerySchema,
  listCoursesQuerySchema,
  listUsersQuerySchema,
  resetUserPasswordSchema,
  updateCourseSchema,
  updateDepartmentSchema,
  updateUserSchema,
  updateUserStatusSchema,
} from './admin.validation.js';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

/**
 * @openapi
 * /admin/dashboard:
 *   get:
 *     tags: [Admin]
 *     summary: Get admin dashboard metrics (users by role, departments, courses, recent signups)
 *     responses:
 *       200:
 *         description: Admin dashboard metrics
 *       403:
 *         description: Admin role required
 */
router.get('/dashboard', controller.getDashboard);

/**
 * @openapi
 * /admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: List users with pagination, search, role, department, and status filters
 *     responses:
 *       200:
 *         description: Paginated users list
 */
router.get('/users', validate({ query: listUsersQuerySchema }), controller.listUsers);

/**
 * @openapi
 * /admin/users:
 *   post:
 *     tags: [Admin]
 *     summary: Create a new user account
 *     responses:
 *       201:
 *         description: User created
 */
router.post('/users', validate({ body: createUserSchema }), controller.createUser);

/**
 * @openapi
 * /admin/users/import-csv:
 *   post:
 *     tags: [Admin]
 *     summary: Bulk import users from CSV with row-level validation and error report
 *     responses:
 *       201:
 *         description: CSV import summary and errors
 */
router.post(
  '/users/import-csv',
  validate({ body: importUsersCsvSchema }),
  controller.importUsersCsv,
);

/**
 * @openapi
 * /admin/users/{id}:
 *   patch:
 *     tags: [Admin]
 *     summary: Edit an existing user's details
 *     responses:
 *       200:
 *         description: User updated
 */
router.patch(
  '/users/:id',
  validate({ params: idParamsSchema, body: updateUserSchema }),
  controller.updateUser,
);

/**
 * @openapi
 * /admin/users/{id}/status:
 *   patch:
 *     tags: [Admin]
 *     summary: Activate or deactivate a user account
 *     responses:
 *       200:
 *         description: Status updated
 */
router.patch(
  '/users/:id/status',
  validate({ params: idParamsSchema, body: updateUserStatusSchema }),
  controller.setUserStatus,
);

/**
 * @openapi
 * /admin/users/{id}/role:
 *   patch:
 *     tags: [Admin]
 *     summary: Change a user's role
 *     responses:
 *       200:
 *         description: Role updated
 */
router.patch(
  '/users/:id/role',
  validate({ params: idParamsSchema, body: changeUserRoleSchema }),
  controller.changeUserRole,
);

/**
 * @openapi
 * /admin/users/{id}/reset-password:
 *   post:
 *     tags: [Admin]
 *     summary: Reset a user's password and revoke existing sessions
 *     responses:
 *       200:
 *         description: Password reset
 */
router.post(
  '/users/:id/reset-password',
  validate({ params: idParamsSchema, body: resetUserPasswordSchema }),
  controller.resetUserPassword,
);

/**
 * @openapi
 * /admin/departments:
 *   get:
 *     tags: [Admin]
 *     summary: List all departments with attached user and course counts
 *     responses:
 *       200:
 *         description: Departments list
 */
router.get('/departments', controller.listDepartments);

/**
 * @openapi
 * /admin/departments:
 *   post:
 *     tags: [Admin]
 *     summary: Create a department
 *     responses:
 *       201:
 *         description: Department created
 */
router.post(
  '/departments',
  validate({ body: createDepartmentSchema }),
  controller.createDepartment,
);

/**
 * @openapi
 * /admin/departments/{id}:
 *   patch:
 *     tags: [Admin]
 *     summary: Update a department
 *     responses:
 *       200:
 *         description: Department updated
 */
router.patch(
  '/departments/:id',
  validate({ params: idParamsSchema, body: updateDepartmentSchema }),
  controller.updateDepartment,
);

/**
 * @openapi
 * /admin/departments/{id}:
 *   delete:
 *     tags: [Admin]
 *     summary: Delete a department (blocked if users, courses, or timetable entries are attached)
 *     responses:
 *       200:
 *         description: Department deleted
 *       409:
 *         description: Department has attached users or courses
 */
router.delete(
  '/departments/:id',
  validate({ params: idParamsSchema }),
  controller.deleteDepartment,
);

/**
 * @openapi
 * /admin/courses:
 *   get:
 *     tags: [Admin]
 *     summary: List courses with pagination and filters
 *     responses:
 *       200:
 *         description: Paginated courses
 */
router.get('/courses', validate({ query: listCoursesQuerySchema }), controller.listCourses);

/**
 * @openapi
 * /admin/courses:
 *   post:
 *     tags: [Admin]
 *     summary: Create a course
 *     responses:
 *       201:
 *         description: Course created
 */
router.post('/courses', validate({ body: createCourseSchema }), controller.createCourse);

/**
 * @openapi
 * /admin/courses/{id}:
 *   patch:
 *     tags: [Admin]
 *     summary: Update a course
 *     responses:
 *       200:
 *         description: Course updated
 */
router.patch(
  '/courses/:id',
  validate({ params: idParamsSchema, body: updateCourseSchema }),
  controller.updateCourse,
);

/**
 * @openapi
 * /admin/courses/{id}:
 *   delete:
 *     tags: [Admin]
 *     summary: Delete a course
 *     responses:
 *       200:
 *         description: Course deleted
 */
router.delete('/courses/:id', validate({ params: idParamsSchema }), controller.deleteCourse);

/**
 * @openapi
 * /admin/courses/{courseId}/enrollments:
 *   get:
 *     tags: [Admin]
 *     summary: List enrolled students for a course
 *     responses:
 *       200:
 *         description: Course enrollments
 */
router.get(
  '/courses/:courseId/enrollments',
  validate({ params: courseIdParamsSchema }),
  controller.listCourseEnrollments,
);

/**
 * @openapi
 * /admin/enrollments:
 *   post:
 *     tags: [Admin]
 *     summary: Enroll a single student into a course
 *     responses:
 *       201:
 *         description: Student enrolled
 */
router.post('/enrollments', validate({ body: createEnrollmentSchema }), controller.enrollStudent);

/**
 * @openapi
 * /admin/enrollments/bulk:
 *   post:
 *     tags: [Admin]
 *     summary: Bulk enroll students into a course
 *     responses:
 *       201:
 *         description: Bulk enrollment result
 */
router.post(
  '/enrollments/bulk',
  validate({ body: bulkEnrollmentSchema }),
  controller.bulkEnrollStudents,
);

/**
 * @openapi
 * /admin/enrollments/{id}:
 *   delete:
 *     tags: [Admin]
 *     summary: Remove a student enrollment from a course
 *     responses:
 *       200:
 *         description: Enrollment deleted
 */
router.delete('/enrollments/:id', validate({ params: idParamsSchema }), controller.unenrollStudent);

/**
 * @openapi
 * /admin/audit-logs:
 *   get:
 *     tags: [Admin]
 *     summary: View and filter admin audit logs
 *     responses:
 *       200:
 *         description: Paginated audit logs
 */
router.get('/audit-logs', validate({ query: listAuditLogsQuerySchema }), controller.listAuditLogs);

export default router;
