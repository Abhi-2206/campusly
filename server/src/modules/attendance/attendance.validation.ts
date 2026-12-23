import { z } from 'zod';
import { AttendanceStatus } from '@prisma/client';

export const sessionIdParamsSchema = z.object({
  id: z.string().min(1, 'Session ID is required'),
});

export const startSessionSchema = z.object({
  courseId: z.string().min(1, 'Course is required'),
  timetableEntryId: z.string().min(1).optional(),
  ttlSeconds: z.coerce.number().int().min(30).max(3600).optional(),
  geoRequired: z.boolean().optional(),
  campusLat: z.coerce.number().min(-90).max(90).optional(),
  campusLng: z.coerce.number().min(-180).max(180).optional(),
  radiusMeters: z.coerce.number().int().min(10).max(5000).optional(),
});

export const checkInSchema = z.object({
  code: z
    .string()
    .trim()
    .min(4, 'Check-in code is required')
    .max(16)
    .transform((v) => v.toUpperCase()),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
});

export const manualMarkSchema = z.object({
  studentId: z.string().min(1, 'Student ID is required'),
  status: z.nativeEnum(AttendanceStatus),
  note: z.string().trim().max(240).optional(),
});

export const listSessionsQuerySchema = z.object({
  courseId: z.string().min(1).optional(),
  activeOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export const reportQuerySchema = z.object({
  courseId: z.string().min(1).optional(),
  startDate: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .optional(),
  endDate: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .optional(),
});

export type StartSessionInput = z.infer<typeof startSessionSchema>;
export type CheckInInput = z.infer<typeof checkInSchema>;
export type ManualMarkInput = z.infer<typeof manualMarkSchema>;
export type ListSessionsQuery = z.infer<typeof listSessionsQuerySchema>;
export type ReportQuery = z.infer<typeof reportQuerySchema>;
