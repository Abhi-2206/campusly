import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as adminService from './admin.service.js';
import type {
  BulkEnrollmentInput,
  CreateCourseInput,
  CreateDepartmentInput,
  CreateEnrollmentInput,
  CreateUserInput,
  ImportUsersCsvInput,
  ListAuditLogsQuery,
  ListCoursesQuery,
  ListUsersQuery,
  UpdateCourseInput,
  UpdateDepartmentInput,
  UpdateUserInput,
} from './admin.validation.js';
import type { Role } from '@prisma/client';

function requireAdminId(req: Request): string {
  if (!req.user) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }
  return req.user.id;
}

export async function getDashboard(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.getAdminDashboard();
    sendSuccess(res, { data });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.listUsers(req.query as unknown as ListUsersQuery);
    sendSuccess(res, { data });
  } catch (err) {
    next(err);
  }
}

export async function createUser(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.createUser(requireAdminId(req), req.body as CreateUserInput);
    sendSuccess(res, { statusCode: 201, message: 'User created', data });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.updateUser(
      requireAdminId(req),
      req.params.id,
      req.body as UpdateUserInput,
    );
    sendSuccess(res, { message: 'User updated', data });
  } catch (err) {
    next(err);
  }
}

export async function setUserStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.setUserStatus(
      requireAdminId(req),
      req.params.id,
      Boolean((req.body as { isActive: boolean }).isActive),
    );
    sendSuccess(res, { message: 'User status updated', data });
  } catch (err) {
    next(err);
  }
}

export async function changeUserRole(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.changeUserRole(
      requireAdminId(req),
      req.params.id,
      (req.body as { role: Role }).role,
    );
    sendSuccess(res, { message: 'User role updated', data });
  } catch (err) {
    next(err);
  }
}

export async function resetUserPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.resetUserPassword(
      requireAdminId(req),
      req.params.id,
      (req.body as { newPassword: string }).newPassword,
    );
    sendSuccess(res, { message: 'User password reset', data });
  } catch (err) {
    next(err);
  }
}

export async function importUsersCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.importUsersCsv(
      requireAdminId(req),
      req.body as ImportUsersCsvInput,
    );
    sendSuccess(res, { statusCode: 201, message: 'CSV import completed', data });
  } catch (err) {
    next(err);
  }
}

export async function listDepartments(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.listDepartments();
    sendSuccess(res, { data });
  } catch (err) {
    next(err);
  }
}

export async function createDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.createDepartment(
      requireAdminId(req),
      req.body as CreateDepartmentInput,
    );
    sendSuccess(res, { statusCode: 201, message: 'Department created', data });
  } catch (err) {
    next(err);
  }
}

export async function updateDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.updateDepartment(
      requireAdminId(req),
      req.params.id,
      req.body as UpdateDepartmentInput,
    );
    sendSuccess(res, { message: 'Department updated', data });
  } catch (err) {
    next(err);
  }
}

export async function deleteDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.deleteDepartment(requireAdminId(req), req.params.id);
    sendSuccess(res, { message: 'Department deleted', data });
  } catch (err) {
    next(err);
  }
}

export async function listCourses(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.listCourses(req.query as unknown as ListCoursesQuery);
    sendSuccess(res, { data });
  } catch (err) {
    next(err);
  }
}

export async function createCourse(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.createCourse(
      requireAdminId(req),
      req.body as CreateCourseInput,
    );
    sendSuccess(res, { statusCode: 201, message: 'Course created', data });
  } catch (err) {
    next(err);
  }
}

export async function updateCourse(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.updateCourse(
      requireAdminId(req),
      req.params.id,
      req.body as UpdateCourseInput,
    );
    sendSuccess(res, { message: 'Course updated', data });
  } catch (err) {
    next(err);
  }
}

export async function deleteCourse(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.deleteCourse(requireAdminId(req), req.params.id);
    sendSuccess(res, { message: 'Course deleted', data });
  } catch (err) {
    next(err);
  }
}

export async function listCourseEnrollments(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.listCourseEnrollments(req.params.courseId);
    sendSuccess(res, { data });
  } catch (err) {
    next(err);
  }
}

export async function enrollStudent(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.enrollStudent(
      requireAdminId(req),
      req.body as CreateEnrollmentInput,
    );
    sendSuccess(res, { statusCode: 201, message: 'Student enrolled', data });
  } catch (err) {
    next(err);
  }
}

export async function bulkEnrollStudents(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.bulkEnrollStudents(
      requireAdminId(req),
      req.body as BulkEnrollmentInput,
    );
    sendSuccess(res, { statusCode: 201, message: 'Bulk enrollment completed', data });
  } catch (err) {
    next(err);
  }
}

export async function unenrollStudent(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.unenrollStudent(requireAdminId(req), req.params.id);
    sendSuccess(res, { message: 'Student unenrolled', data });
  } catch (err) {
    next(err);
  }
}

export async function listAuditLogs(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await adminService.listAuditLogs(req.query as unknown as ListAuditLogsQuery);
    sendSuccess(res, { data });
  } catch (err) {
    next(err);
  }
}
