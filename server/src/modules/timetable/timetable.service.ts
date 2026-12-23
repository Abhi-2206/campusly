import { DayOfWeek, Role, type Prisma } from '@prisma/client';
import { prisma } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';
import type { AuthUser } from '../../types/express.js';
import type {
  CreateTimetableInput,
  ListTimetableQuery,
  UpdateTimetableInput,
} from './timetable.validation.js';

const JS_DAY_TO_ENUM: DayOfWeek[] = [
  DayOfWeek.SUNDAY,
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
  DayOfWeek.FRIDAY,
  DayOfWeek.SATURDAY,
];

export const DAY_ORDER: Record<DayOfWeek, number> = {
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 7,
};

export const timetableInclude = {
  course: { select: { id: true, code: true, name: true, credits: true } },
  teacher: { select: { id: true, name: true, email: true } },
  department: { select: { id: true, code: true, name: true } },
} satisfies Prisma.TimetableEntryInclude;

export type TimetableConflictType = 'teacher' | 'room' | 'section';

export interface TimetableSlotCandidate {
  id?: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  teacherId: string;
  room: string;
  departmentId: string;
  semester: number;
  section: string;
}

export interface TimetableConflictDetail {
  type: TimetableConflictType;
  conflictingEntryId: string;
  message: string;
}

export type TodayClassStatus = 'completed' | 'current' | 'next' | 'upcoming';

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function timesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  const aStart = timeToMinutes(startA);
  const aEnd = timeToMinutes(endA);
  const bStart = timeToMinutes(startB);
  const bEnd = timeToMinutes(endB);
  return aStart < bEnd && bStart < aEnd;
}

export function getDayOfWeekFromDate(date: Date = new Date()): DayOfWeek {
  return JS_DAY_TO_ENUM[date.getDay()];
}

export function formatMinutesAsHHmm(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function findConflicts(
  candidate: TimetableSlotCandidate,
  existingEntries: Array<TimetableSlotCandidate & { id: string }>,
): TimetableConflictDetail[] {
  const conflicts: TimetableConflictDetail[] = [];
  const normalizedRoom = candidate.room.trim().toLowerCase();
  const normalizedSection = candidate.section.trim().toLowerCase();

  for (const existing of existingEntries) {
    if (candidate.id && existing.id === candidate.id) continue;
    if (existing.dayOfWeek !== candidate.dayOfWeek) continue;
    if (
      !timesOverlap(candidate.startTime, candidate.endTime, existing.startTime, existing.endTime)
    ) {
      continue;
    }

    if (existing.teacherId === candidate.teacherId) {
      conflicts.push({
        type: 'teacher',
        conflictingEntryId: existing.id,
        message: `Teacher is already scheduled from ${existing.startTime} to ${existing.endTime}`,
      });
    }

    if (existing.room.trim().toLowerCase() === normalizedRoom) {
      conflicts.push({
        type: 'room',
        conflictingEntryId: existing.id,
        message: `Room "${existing.room}" is already booked from ${existing.startTime} to ${existing.endTime}`,
      });
    }

    if (
      existing.departmentId === candidate.departmentId &&
      existing.semester === candidate.semester &&
      existing.section.trim().toLowerCase() === normalizedSection
    ) {
      conflicts.push({
        type: 'section',
        conflictingEntryId: existing.id,
        message: `Semester ${existing.semester} Section ${existing.section} already has a class from ${existing.startTime} to ${existing.endTime}`,
      });
    }
  }

  return conflicts;
}

export function classifyTodayClasses<T extends { startTime: string; endTime: string }>(
  entries: T[],
  now: Date = new Date(),
): {
  entries: Array<T & { status: TodayClassStatus }>;
  currentClass: T | null;
  nextClass: T | null;
} {
  const sorted = [...entries].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
  );
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  let currentClass: T | null = null;
  let nextClass: T | null = null;
  let assignedNext = false;

  const annotated = sorted.map((entry) => {
    const start = timeToMinutes(entry.startTime);
    const end = timeToMinutes(entry.endTime);

    if (nowMinutes >= start && nowMinutes < end) {
      currentClass = currentClass ?? entry;
      return { ...entry, status: 'current' as const };
    }

    if (nowMinutes >= end) {
      return { ...entry, status: 'completed' as const };
    }

    if (!assignedNext) {
      assignedNext = true;
      nextClass = entry;
      return { ...entry, status: 'next' as const };
    }

    return { ...entry, status: 'upcoming' as const };
  });

  return { entries: annotated, currentClass, nextClass };
}

export function filterUpcomingWithinWindow<T extends { dayOfWeek: DayOfWeek; startTime: string }>(
  entries: T[],
  withinMinutes: number,
  now: Date = new Date(),
): T[] {
  const today = getDayOfWeekFromDate(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const upperBound = nowMinutes + withinMinutes;

  return entries
    .filter((entry) => {
      if (entry.dayOfWeek !== today) return false;
      const start = timeToMinutes(entry.startTime);
      return start >= nowMinutes && start <= upperBound;
    })
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
}

function buildRoleScopedWhere(
  user: AuthUser,
  query: ListTimetableQuery,
): Prisma.TimetableEntryWhereInput {
  const where: Prisma.TimetableEntryWhereInput = {};

  if (query.dayOfWeek) where.dayOfWeek = query.dayOfWeek;
  if (query.courseId) where.courseId = query.courseId;
  if (query.teacherId) where.teacherId = query.teacherId;
  if (query.departmentId) where.departmentId = query.departmentId;
  if (query.semester) where.semester = query.semester;
  if (query.section) where.section = { equals: query.section, mode: 'insensitive' };

  if (user.role === Role.TEACHER) {
    // Teachers see their own schedule by default unless explicitly querying another teacher
    if (!query.teacherId && !query.departmentId && !query.section) {
      where.teacherId = user.id;
    }
  } else if (user.role === Role.STUDENT) {
    // Students see their own department/semester/section schedule
    if (user.departmentId) where.departmentId = user.departmentId;
    if (user.semester) where.semester = user.semester;
    if (user.section) where.section = { equals: user.section, mode: 'insensitive' };
  }

  return where;
}

async function assertNoConflicts(candidate: TimetableSlotCandidate): Promise<void> {
  const sameDayEntries = await prisma.timetableEntry.findMany({
    where: {
      dayOfWeek: candidate.dayOfWeek,
      ...(candidate.id ? { id: { not: candidate.id } } : {}),
    },
    select: {
      id: true,
      dayOfWeek: true,
      startTime: true,
      endTime: true,
      teacherId: true,
      room: true,
      departmentId: true,
      semester: true,
      section: true,
    },
  });

  const conflicts = findConflicts(candidate, sameDayEntries);
  if (conflicts.length > 0) {
    throw new AppError(
      `Timetable conflict detected: ${conflicts.map((c) => c.message).join('; ')}`,
      409,
      'TIMETABLE_CONFLICT',
      conflicts,
    );
  }
}

export async function listTimetableEntries(user: AuthUser, query: ListTimetableQuery) {
  const where = buildRoleScopedWhere(user, query);
  const entries = await prisma.timetableEntry.findMany({
    where,
    include: timetableInclude,
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
  });

  return entries.sort((a, b) => {
    const dayDiff = DAY_ORDER[a.dayOfWeek] - DAY_ORDER[b.dayOfWeek];
    if (dayDiff !== 0) return dayDiff;
    return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
  });
}

export async function getTodayTimetable(user: AuthUser, now: Date = new Date()) {
  const dayOfWeek = getDayOfWeekFromDate(now);
  const where = buildRoleScopedWhere(user, { dayOfWeek });

  const entries = await prisma.timetableEntry.findMany({
    where,
    include: timetableInclude,
    orderBy: { startTime: 'asc' },
  });

  const classified = classifyTodayClasses(entries, now);
  return {
    dayOfWeek,
    currentTime: formatMinutesAsHHmm(now),
    ...classified,
  };
}

/**
 * Reminder helper callable via HTTP or imported directly by notifications jobs.
 */
export async function getUpcomingClasses(
  user: AuthUser,
  withinMinutes = 30,
  now: Date = new Date(),
) {
  const dayOfWeek = getDayOfWeekFromDate(now);
  const where = buildRoleScopedWhere(user, { dayOfWeek });

  const entries = await prisma.timetableEntry.findMany({
    where,
    include: timetableInclude,
    orderBy: { startTime: 'asc' },
  });

  return filterUpcomingWithinWindow(entries, withinMinutes, now).map((entry) => ({
    ...entry,
    minutesUntilStart: timeToMinutes(entry.startTime) - (now.getHours() * 60 + now.getMinutes()),
  }));
}

export async function getTimetableEntryById(id: string) {
  const entry = await prisma.timetableEntry.findUnique({
    where: { id },
    include: timetableInclude,
  });
  if (!entry) {
    throw new AppError('Timetable entry not found', 404, 'NOT_FOUND');
  }
  return entry;
}

export async function createTimetableEntry(input: CreateTimetableInput) {
  const [course, teacher, department] = await Promise.all([
    prisma.course.findUnique({ where: { id: input.courseId }, select: { id: true } }),
    prisma.user.findUnique({ where: { id: input.teacherId }, select: { id: true, role: true } }),
    prisma.department.findUnique({ where: { id: input.departmentId }, select: { id: true } }),
  ]);

  if (!course) throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  if (!teacher || (teacher.role !== Role.TEACHER && teacher.role !== Role.ADMIN)) {
    throw new AppError('Valid teacher not found', 404, 'TEACHER_NOT_FOUND');
  }
  if (!department) throw new AppError('Department not found', 404, 'DEPARTMENT_NOT_FOUND');

  await assertNoConflicts(input);

  return prisma.timetableEntry.create({
    data: {
      courseId: input.courseId,
      teacherId: input.teacherId,
      departmentId: input.departmentId,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      room: input.room.trim(),
      semester: input.semester,
      section: input.section.trim().toUpperCase(),
    },
    include: timetableInclude,
  });
}

export async function updateTimetableEntry(id: string, input: UpdateTimetableInput) {
  const existing = await prisma.timetableEntry.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Timetable entry not found', 404, 'NOT_FOUND');
  }

  const merged: TimetableSlotCandidate = {
    id,
    courseId: input.courseId ?? existing.courseId,
    teacherId: input.teacherId ?? existing.teacherId,
    departmentId: input.departmentId ?? existing.departmentId,
    dayOfWeek: input.dayOfWeek ?? existing.dayOfWeek,
    startTime: input.startTime ?? existing.startTime,
    endTime: input.endTime ?? existing.endTime,
    room: (input.room ?? existing.room).trim(),
    semester: input.semester ?? existing.semester,
    section: (input.section ?? existing.section).trim().toUpperCase(),
  } as TimetableSlotCandidate;

  if (timeToMinutes(merged.endTime) <= timeToMinutes(merged.startTime)) {
    throw new AppError('endTime must be after startTime', 400, 'VALIDATION_ERROR');
  }

  await assertNoConflicts(merged);

  return prisma.timetableEntry.update({
    where: { id },
    data: {
      courseId: input.courseId,
      teacherId: input.teacherId,
      departmentId: input.departmentId,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      room: input.room ? input.room.trim() : undefined,
      semester: input.semester,
      section: input.section ? input.section.trim().toUpperCase() : undefined,
    },
    include: timetableInclude,
  });
}

export async function deleteTimetableEntry(id: string) {
  const existing = await prisma.timetableEntry.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError('Timetable entry not found', 404, 'NOT_FOUND');
  }
  await prisma.timetableEntry.delete({ where: { id } });
  return { id };
}

export async function listTimetableMeta() {
  const [departments, courses, teachers] = await Promise.all([
    prisma.department.findMany({
      orderBy: { code: 'asc' },
      select: { id: true, code: true, name: true },
    }),
    prisma.course.findMany({
      orderBy: { code: 'asc' },
      select: {
        id: true,
        code: true,
        name: true,
        departmentId: true,
        semester: true,
        teacherId: true,
      },
    }),
    prisma.user.findMany({
      where: { role: { in: [Role.TEACHER, Role.ADMIN] }, isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, email: true, role: true, departmentId: true },
    }),
  ]);

  return { departments, courses, teachers };
}
