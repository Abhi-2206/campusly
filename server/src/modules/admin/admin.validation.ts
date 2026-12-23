import { Role } from '@prisma/client';
import { z } from 'zod';

const optionalNullableTrimmed = (max: number) =>
  z
    .union([z.string().trim().max(max), z.null()])
    .optional()
    .transform((v) => (v === '' ? null : v));

export const idParamsSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});

export const courseIdParamsSchema = z.object({
  courseId: z.string().min(1, 'Course ID is required'),
});

// Users
export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  role: z.nativeEnum(Role).optional(),
  departmentId: z.string().min(1).optional(),
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  role: z.nativeEnum(Role).default(Role.STUDENT),
  departmentId: optionalNullableTrimmed(64),
  semester: z.union([z.coerce.number().int().min(1).max(12), z.null()]).optional(),
  section: z
    .union([z.string().trim().max(10), z.null()])
    .optional()
    .transform((v) => (v === '' ? null : v ? v.toUpperCase() : v)),
  year: z.union([z.coerce.number().int().min(1).max(8), z.null()]).optional(),
  rollNumber: optionalNullableTrimmed(40),
  enrollmentNumber: optionalNullableTrimmed(40),
  designation: optionalNullableTrimmed(80),
  employeeId: optionalNullableTrimmed(40),
  phone: optionalNullableTrimmed(24),
  bio: optionalNullableTrimmed(500),
  isActive: z.boolean().optional().default(true),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase())
    .optional(),
  role: z.nativeEnum(Role).optional(),
  departmentId: optionalNullableTrimmed(64),
  semester: z.union([z.coerce.number().int().min(1).max(12), z.null()]).optional(),
  section: z
    .union([z.string().trim().max(10), z.null()])
    .optional()
    .transform((v) => (v === '' ? null : v ? v.toUpperCase() : v)),
  year: z.union([z.coerce.number().int().min(1).max(8), z.null()]).optional(),
  rollNumber: optionalNullableTrimmed(40),
  enrollmentNumber: optionalNullableTrimmed(40),
  designation: optionalNullableTrimmed(80),
  employeeId: optionalNullableTrimmed(40),
  phone: optionalNullableTrimmed(24),
  bio: optionalNullableTrimmed(500),
  isActive: z.boolean().optional(),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export const changeUserRoleSchema = z.object({
  role: z.nativeEnum(Role),
});

export const resetUserPasswordSchema = z.object({
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const importUsersCsvSchema = z.object({
  csv: z.string().trim().min(1, 'CSV content is required').max(1_000_000),
  defaultPassword: z
    .string()
    .min(8, 'Default password must be at least 8 characters')
    .max(128)
    .optional(),
});

// Departments
export const createDepartmentSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(16)
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2).max(120),
});

export const updateDepartmentSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(16)
    .transform((v) => v.toUpperCase())
    .optional(),
  name: z.string().trim().min(2).max(120).optional(),
});

// Courses
export const listCoursesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  departmentId: z.string().min(1).optional(),
  semester: z.coerce.number().int().min(1).max(12).optional(),
  teacherId: z.string().min(1).optional(),
});

export const createCourseSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(20)
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2).max(140),
  credits: z.coerce.number().int().min(1).max(12).default(3),
  departmentId: z.string().min(1, 'Department is required'),
  semester: z.coerce.number().int().min(1).max(12),
  teacherId: optionalNullableTrimmed(64),
});

export const updateCourseSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(20)
    .transform((v) => v.toUpperCase())
    .optional(),
  name: z.string().trim().min(2).max(140).optional(),
  credits: z.coerce.number().int().min(1).max(12).optional(),
  departmentId: z.string().min(1).optional(),
  semester: z.coerce.number().int().min(1).max(12).optional(),
  teacherId: optionalNullableTrimmed(64),
});

// Enrollments
export const createEnrollmentSchema = z.object({
  studentId: z.string().min(1, 'Student ID is required'),
  courseId: z.string().min(1, 'Course ID is required'),
});

export const bulkEnrollmentSchema = z.object({
  courseId: z.string().min(1, 'Course ID is required'),
  studentIds: z.array(z.string().min(1)).min(1, 'Select at least one student').max(500),
});

// Audit logs
export const listAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
  action: z.string().trim().max(64).optional(),
  entityType: z.string().trim().max(64).optional(),
  actorId: z.string().min(1).optional(),
  search: z.string().trim().max(100).optional(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ImportUsersCsvInput = z.infer<typeof importUsersCsvSchema>;
export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;
export type ListCoursesQuery = z.infer<typeof listCoursesQuerySchema>;
export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
export type CreateEnrollmentInput = z.infer<typeof createEnrollmentSchema>;
export type BulkEnrollmentInput = z.infer<typeof bulkEnrollmentSchema>;
export type ListAuditLogsQuery = z.infer<typeof listAuditLogsQuerySchema>;
