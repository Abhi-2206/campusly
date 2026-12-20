import { z } from 'zod';
import { DayOfWeek } from '@prisma/client';

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

function isTimeAfter(startTime: string, endTime: string): boolean {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  return eh * 60 + em > sh * 60 + sm;
}

export const timetableIdParamsSchema = z.object({
  id: z.string().min(1, 'Timetable entry ID is required'),
});

export const createTimetableSchema = z
  .object({
    courseId: z.string().min(1, 'Course is required'),
    teacherId: z.string().min(1, 'Teacher is required'),
    departmentId: z.string().min(1, 'Department is required'),
    dayOfWeek: z.nativeEnum(DayOfWeek),
    startTime: z.string().regex(timeRegex, 'startTime must be in HH:mm 24-hour format'),
    endTime: z.string().regex(timeRegex, 'endTime must be in HH:mm 24-hour format'),
    room: z.string().trim().min(1, 'Room is required').max(60),
    semester: z.coerce.number().int().min(1).max(12),
    section: z.string().trim().min(1, 'Section is required').max(10),
  })
  .refine((val) => isTimeAfter(val.startTime, val.endTime), {
    message: 'endTime must be after startTime',
    path: ['endTime'],
  });

export const updateTimetableSchema = z
  .object({
    courseId: z.string().min(1).optional(),
    teacherId: z.string().min(1).optional(),
    departmentId: z.string().min(1).optional(),
    dayOfWeek: z.nativeEnum(DayOfWeek).optional(),
    startTime: z.string().regex(timeRegex, 'startTime must be in HH:mm 24-hour format').optional(),
    endTime: z.string().regex(timeRegex, 'endTime must be in HH:mm 24-hour format').optional(),
    room: z.string().trim().min(1).max(60).optional(),
    semester: z.coerce.number().int().min(1).max(12).optional(),
    section: z.string().trim().min(1).max(10).optional(),
  })
  .refine(
    (val) => {
      if (val.startTime && val.endTime) {
        return isTimeAfter(val.startTime, val.endTime);
      }
      return true;
    },
    {
      message: 'endTime must be after startTime',
      path: ['endTime'],
    },
  );

export const listTimetableQuerySchema = z.object({
  dayOfWeek: z.nativeEnum(DayOfWeek).optional(),
  courseId: z.string().min(1).optional(),
  teacherId: z.string().min(1).optional(),
  departmentId: z.string().min(1).optional(),
  semester: z.coerce.number().int().min(1).max(12).optional(),
  section: z.string().trim().min(1).max(10).optional(),
});

export const upcomingTimetableQuerySchema = z.object({
  withinMinutes: z.coerce.number().int().min(1).max(240).default(30),
});

export type CreateTimetableInput = z.infer<typeof createTimetableSchema>;
export type UpdateTimetableInput = z.infer<typeof updateTimetableSchema>;
export type ListTimetableQuery = z.infer<typeof listTimetableQuerySchema>;
export type UpcomingTimetableQuery = z.infer<typeof upcomingTimetableQuerySchema>;
