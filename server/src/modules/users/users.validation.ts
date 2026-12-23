import { Role } from '@prisma/client';
import { z } from 'zod';

const optionalNullableTrimmed = (max: number) =>
  z
    .union([z.string().trim().max(max), z.null()])
    .optional()
    .transform((v) => (v === '' ? null : v));

const avatarUrlSchema = z
  .union([
    z
      .string()
      .trim()
      .max(350_000, 'Avatar payload is too large (max ~250KB)')
      .refine(
        (val) =>
          val === '' ||
          /^https?:\/\/\S+$/i.test(val) ||
          val.startsWith('/') ||
          /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val),
        'Avatar must be an http(s) URL, relative path, or base64 image data URL',
      ),
    z.null(),
  ])
  .optional()
  .transform((v) => (v === '' ? null : v));

export const updateMyProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).optional(),
  phone: z
    .union([
      z
        .string()
        .trim()
        .max(24)
        .regex(/^[+\d\s().-]*$/, 'Phone contains invalid characters'),
      z.null(),
    ])
    .optional()
    .transform((v) => (v === '' ? null : v)),
  bio: optionalNullableTrimmed(500),
  avatarUrl: avatarUrlSchema,
  departmentId: optionalNullableTrimmed(64),
  enrollmentNumber: optionalNullableTrimmed(40),
  year: z.union([z.coerce.number().int().min(1).max(8), z.null()]).optional(),
  semester: z.union([z.coerce.number().int().min(1).max(12), z.null()]).optional(),
  section: z
    .union([z.string().trim().max(10), z.null()])
    .optional()
    .transform((v) => (v === '' ? null : v ? v.toUpperCase() : v)),
  designation: optionalNullableTrimmed(80),
  employeeId: optionalNullableTrimmed(40),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128, 'New password is too long'),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from current password',
    path: ['newPassword'],
  });

export const publicUserParamsSchema = z.object({
  id: z.string().min(1, 'User ID is required'),
});

export const publicDirectoryQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.nativeEnum(Role).optional(),
  departmentId: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const devSessionSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export type UpdateMyProfileInput = z.infer<typeof updateMyProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type PublicDirectoryQuery = z.infer<typeof publicDirectoryQuerySchema>;
export type DevSessionInput = z.infer<typeof devSessionSchema>;
