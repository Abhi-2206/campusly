import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { AttendanceStatus, Role } from '@prisma/client';
import { prisma } from '../../config/db.js';
import { emitAttendanceUpdate } from '../../config/socket.js';
import { AppError } from '../../utils/AppError.js';
import type { AuthUser } from '../../types/express.js';
import type {
  CheckInInput,
  ListSessionsQuery,
  ManualMarkInput,
  ReportQuery,
  StartSessionInput,
} from './attendance.validation.js';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LOW_ATTENDANCE_THRESHOLD = 75;
const EARTH_RADIUS_METERS = 6_371_000;

export function generateCheckInCode(length = 6): string {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

export function getDefaultCodeTtlSeconds(): number {
  const parsed = Number(process.env.ATTENDANCE_CODE_TTL_SECONDS);
  if (Number.isFinite(parsed) && parsed >= 30 && parsed <= 3600) {
    return Math.floor(parsed);
  }
  return 120;
}

export function isCodeExpired(codeExpiresAt: Date, now: Date = new Date()): boolean {
  return now.getTime() > codeExpiresAt.getTime();
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c * 10) / 10;
}

export function evaluateGeolocation(params: {
  geoRequired: boolean;
  campusLat: number | null;
  campusLng: number | null;
  radiusMeters: number | null;
  studentLat?: number;
  studentLng?: number;
}): { allowed: boolean; distanceMeters: number | null; reason?: string } {
  if (!params.geoRequired) {
    return { allowed: true, distanceMeters: null };
  }
  if (params.campusLat == null || params.campusLng == null || params.radiusMeters == null) {
    return { allowed: true, distanceMeters: null };
  }
  if (params.studentLat == null || params.studentLng == null) {
    return {
      allowed: false,
      distanceMeters: null,
      reason: 'Location coordinates are required for this attendance session',
    };
  }

  const distance = haversineDistanceMeters(
    params.campusLat,
    params.campusLng,
    params.studentLat,
    params.studentLng,
  );
  if (distance > params.radiusMeters) {
    return {
      allowed: false,
      distanceMeters: distance,
      reason: `You are ${Math.round(distance)}m away from campus (allowed radius: ${params.radiusMeters}m)`,
    };
  }

  return { allowed: true, distanceMeters: distance };
}

export function calculateAttendanceSummary(statuses: AttendanceStatus[]) {
  const totalSessions = statuses.length;
  let presentCount = 0;
  let lateCount = 0;
  let excusedCount = 0;
  let absentCount = 0;

  for (const status of statuses) {
    if (status === AttendanceStatus.PRESENT) presentCount += 1;
    else if (status === AttendanceStatus.LATE) lateCount += 1;
    else if (status === AttendanceStatus.EXCUSED) excusedCount += 1;
    else absentCount += 1;
  }

  const attendedCount = presentCount + lateCount + excusedCount;
  const percentage =
    totalSessions === 0 ? 100 : Math.round((attendedCount / totalSessions) * 1000) / 10;

  return {
    totalSessions,
    presentCount,
    lateCount,
    excusedCount,
    absentCount,
    attendedCount,
    percentage,
    lowAttendanceWarning: totalSessions > 0 && percentage < LOW_ATTENDANCE_THRESHOLD,
  };
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildAttendanceCsv(
  rows: Array<{
    courseCode: string;
    courseName: string;
    studentName: string;
    rollNumber: string | null;
    email: string;
    totalSessions: number;
    attendedCount: number;
    presentCount: number;
    lateCount: number;
    excusedCount: number;
    absentCount: number;
    percentage: number;
    lowAttendanceWarning: boolean;
  }>,
): string {
  const header = [
    'Course Code',
    'Course Name',
    'Student Name',
    'Roll Number',
    'Email',
    'Total Sessions',
    'Attended',
    'Present',
    'Late',
    'Excused',
    'Absent',
    'Percentage',
    'Below 75%',
  ];
  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push(
      [
        row.courseCode,
        row.courseName,
        row.studentName,
        row.rollNumber ?? '',
        row.email,
        row.totalSessions,
        row.attendedCount,
        row.presentCount,
        row.lateCount,
        row.excusedCount,
        row.absentCount,
        `${row.percentage}%`,
        row.lowAttendanceWarning ? 'YES' : 'NO',
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return lines.join('\n');
}

async function generateQrPayload(sessionId: string, code: string, expiresAt: Date) {
  const payload = JSON.stringify({ sessionId, code, expiresAt: expiresAt.toISOString() });
  return QRCode.toDataURL(payload, { width: 280, margin: 2 });
}

function resolveEnvGeoDefaults() {
  const envLat = process.env.CAMPUS_LAT ? Number(process.env.CAMPUS_LAT) : undefined;
  const envLng = process.env.CAMPUS_LNG ? Number(process.env.CAMPUS_LNG) : undefined;
  const envRadius = process.env.CAMPUS_RADIUS_METERS
    ? Number(process.env.CAMPUS_RADIUS_METERS)
    : undefined;
  return {
    campusLat: Number.isFinite(envLat) ? envLat! : null,
    campusLng: Number.isFinite(envLng) ? envLng! : null,
    radiusMeters: Number.isFinite(envRadius) ? Math.round(envRadius!) : 250,
  };
}

function parseDateBound(value: string | undefined, endOfDay: boolean): Date | undefined {
  if (!value) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`);
  }
  return new Date(value);
}

export async function startSession(actor: AuthUser, input: StartSessionInput) {
  const course = await prisma.course.findUnique({
    where: { id: input.courseId },
    select: { id: true, code: true, name: true, teacherId: true },
  });
  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }

  if (actor.role === Role.TEACHER && course.teacherId && course.teacherId !== actor.id) {
    throw new AppError('You are not assigned to teach this course', 403, 'FORBIDDEN');
  }

  const ttlSeconds = input.ttlSeconds ?? getDefaultCodeTtlSeconds();
  const code = generateCheckInCode();
  const codeExpiresAt = new Date(Date.now() + ttlSeconds * 1000);
  const envGeo = resolveEnvGeoDefaults();
  const geoRequired = input.geoRequired ?? false;

  const session = await prisma.attendanceSession.create({
    data: {
      courseId: input.courseId,
      timetableEntryId: input.timetableEntryId,
      teacherId: actor.id,
      code,
      codeExpiresAt,
      isActive: true,
      geoRequired,
      campusLat: input.campusLat ?? (geoRequired ? envGeo.campusLat : null),
      campusLng: input.campusLng ?? (geoRequired ? envGeo.campusLng : null),
      radiusMeters: input.radiusMeters ?? (geoRequired ? envGeo.radiusMeters : null),
    },
    include: {
      course: { select: { id: true, code: true, name: true } },
      teacher: { select: { id: true, name: true } },
    },
  });

  const qrCodeDataUrl = await generateQrPayload(session.id, session.code, session.codeExpiresAt);

  return { ...session, qrCodeDataUrl, ttlSeconds };
}

export async function refreshSessionCode(actor: AuthUser, sessionId: string, ttlSeconds?: number) {
  const session = await prisma.attendanceSession.findUnique({ where: { id: sessionId } });
  if (!session) throw new AppError('Attendance session not found', 404, 'NOT_FOUND');
  if (actor.role === Role.TEACHER && session.teacherId !== actor.id) {
    throw new AppError('Only the session owner or admin can refresh this code', 403, 'FORBIDDEN');
  }
  if (!session.isActive) {
    throw new AppError('Cannot refresh code for a closed session', 400, 'SESSION_CLOSED');
  }

  const ttl = ttlSeconds ?? getDefaultCodeTtlSeconds();
  const code = generateCheckInCode();
  const codeExpiresAt = new Date(Date.now() + ttl * 1000);

  const updated = await prisma.attendanceSession.update({
    where: { id: sessionId },
    data: { code, codeExpiresAt },
    include: {
      course: { select: { id: true, code: true, name: true } },
      teacher: { select: { id: true, name: true } },
    },
  });

  const qrCodeDataUrl = await generateQrPayload(updated.id, updated.code, updated.codeExpiresAt);
  emitAttendanceUpdate(sessionId, 'attendance:code-refreshed', {
    sessionId,
    codeExpiresAt: updated.codeExpiresAt,
  });

  return { ...updated, qrCodeDataUrl, ttlSeconds: ttl };
}

export async function listSessions(actor: AuthUser, query: ListSessionsQuery) {
  if (actor.role === Role.STUDENT) {
    const enrollments = await prisma.enrollment.findMany({
      where: { studentId: actor.id },
      select: { courseId: true },
    });
    const courseIds = enrollments.map((e) => e.courseId);
    if (courseIds.length === 0) return [];

    return prisma.attendanceSession.findMany({
      where: {
        courseId: query.courseId ? query.courseId : { in: courseIds },
        ...(query.activeOnly ? { isActive: true } : {}),
      },
      select: {
        id: true,
        courseId: true,
        startedAt: true,
        closedAt: true,
        isActive: true,
        codeExpiresAt: true,
        geoRequired: true,
        course: { select: { id: true, code: true, name: true } },
        teacher: { select: { id: true, name: true } },
        records: {
          where: { studentId: actor.id },
          select: { id: true, status: true, checkedInAt: true },
        },
      },
      orderBy: { startedAt: 'desc' },
      take: 30,
    });
  }

  return prisma.attendanceSession.findMany({
    where: {
      ...(actor.role === Role.TEACHER ? { teacherId: actor.id } : {}),
      ...(query.courseId ? { courseId: query.courseId } : {}),
      ...(query.activeOnly ? { isActive: true } : {}),
    },
    include: {
      course: { select: { id: true, code: true, name: true } },
      teacher: { select: { id: true, name: true } },
      _count: { select: { records: true } },
    },
    orderBy: { startedAt: 'desc' },
    take: 50,
  });
}

export async function getSessionDetail(actor: AuthUser, sessionId: string) {
  const session = await prisma.attendanceSession.findUnique({
    where: { id: sessionId },
    include: {
      course: {
        select: {
          id: true,
          code: true,
          name: true,
          enrollments: {
            include: {
              student: { select: { id: true, name: true, email: true, rollNumber: true } },
            },
            orderBy: { student: { name: 'asc' } },
          },
        },
      },
      teacher: { select: { id: true, name: true } },
      records: {
        include: {
          student: { select: { id: true, name: true, email: true, rollNumber: true } },
        },
        orderBy: { checkedInAt: 'desc' },
      },
    },
  });

  if (!session) throw new AppError('Attendance session not found', 404, 'NOT_FOUND');
  if (actor.role === Role.TEACHER && session.teacherId !== actor.id) {
    throw new AppError('Access denied to this session', 403, 'FORBIDDEN');
  }

  const qrCodeDataUrl = session.isActive
    ? await generateQrPayload(session.id, session.code, session.codeExpiresAt)
    : null;

  return {
    ...session,
    qrCodeDataUrl,
    enrolledCount: session.course.enrollments.length,
  };
}

export async function checkInStudent(student: AuthUser, input: CheckInInput) {
  const session = await prisma.attendanceSession.findFirst({
    where: { code: input.code, isActive: true },
    orderBy: { startedAt: 'desc' },
    include: {
      course: { select: { id: true, code: true, name: true } },
    },
  });

  if (!session) {
    throw new AppError('Invalid or closed attendance code', 404, 'INVALID_CODE');
  }

  if (isCodeExpired(session.codeExpiresAt)) {
    throw new AppError('Attendance code has expired', 410, 'CODE_EXPIRED');
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId: student.id, courseId: session.courseId } },
  });
  if (!enrollment) {
    throw new AppError('You are not enrolled in this course', 403, 'NOT_ENROLLED');
  }

  const existing = await prisma.attendanceRecord.findUnique({
    where: { sessionId_studentId: { sessionId: session.id, studentId: student.id } },
  });
  if (existing) {
    throw new AppError('You have already checked in for this session', 409, 'DUPLICATE_CHECKIN');
  }

  const geo = evaluateGeolocation({
    geoRequired: session.geoRequired,
    campusLat: session.campusLat,
    campusLng: session.campusLng,
    radiusMeters: session.radiusMeters,
    studentLat: input.latitude,
    studentLng: input.longitude,
  });
  if (!geo.allowed) {
    throw new AppError(geo.reason ?? 'Outside allowed campus radius', 403, 'OUT_OF_RANGE', {
      distanceMeters: geo.distanceMeters,
    });
  }

  const record = await prisma.attendanceRecord.create({
    data: {
      sessionId: session.id,
      studentId: student.id,
      status: AttendanceStatus.PRESENT,
      latitude: input.latitude,
      longitude: input.longitude,
      distanceMeters: geo.distanceMeters,
      markedManually: false,
    },
    include: {
      student: { select: { id: true, name: true, email: true, rollNumber: true } },
    },
  });

  emitAttendanceUpdate(session.id, 'attendance:checked-in', { sessionId: session.id, record });

  return {
    record,
    course: session.course,
  };
}

export async function manualMarkAttendance(
  actor: AuthUser,
  sessionId: string,
  input: ManualMarkInput,
) {
  const session = await prisma.attendanceSession.findUnique({
    where: { id: sessionId },
    select: { id: true, courseId: true, teacherId: true },
  });
  if (!session) throw new AppError('Attendance session not found', 404, 'NOT_FOUND');
  if (actor.role === Role.TEACHER && session.teacherId !== actor.id) {
    throw new AppError('Only the session owner or admin can mark attendance', 403, 'FORBIDDEN');
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId: input.studentId, courseId: session.courseId } },
  });
  if (!enrollment) {
    throw new AppError('Student is not enrolled in this course', 400, 'NOT_ENROLLED');
  }

  const record = await prisma.attendanceRecord.upsert({
    where: { sessionId_studentId: { sessionId, studentId: input.studentId } },
    create: {
      sessionId,
      studentId: input.studentId,
      status: input.status,
      note: input.note,
      markedManually: true,
      updatedById: actor.id,
    },
    update: {
      status: input.status,
      note: input.note,
      markedManually: true,
      updatedById: actor.id,
    },
    include: {
      student: { select: { id: true, name: true, email: true, rollNumber: true } },
    },
  });

  emitAttendanceUpdate(sessionId, 'attendance:record-updated', { sessionId, record });
  return record;
}

export async function closeSession(actor: AuthUser, sessionId: string) {
  const session = await prisma.attendanceSession.findUnique({
    where: { id: sessionId },
    select: { id: true, teacherId: true, isActive: true },
  });
  if (!session) throw new AppError('Attendance session not found', 404, 'NOT_FOUND');
  if (actor.role === Role.TEACHER && session.teacherId !== actor.id) {
    throw new AppError('Only the session owner or admin can close this session', 403, 'FORBIDDEN');
  }
  if (!session.isActive) {
    throw new AppError('Attendance session is already closed', 400, 'SESSION_CLOSED');
  }

  const closed = await prisma.attendanceSession.update({
    where: { id: sessionId },
    data: { isActive: false, closedAt: new Date() },
    include: {
      course: { select: { id: true, code: true, name: true } },
      _count: { select: { records: true } },
    },
  });

  emitAttendanceUpdate(sessionId, 'attendance:session-closed', {
    sessionId,
    closedAt: closed.closedAt,
  });
  return closed;
}

export async function getStudentSummary(student: AuthUser) {
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: student.id },
    include: {
      course: {
        select: {
          id: true,
          code: true,
          name: true,
          attendanceSessions: {
            select: {
              id: true,
              startedAt: true,
              isActive: true,
              records: {
                where: { studentId: student.id },
                select: { status: true, checkedInAt: true, markedManually: true },
              },
            },
            orderBy: { startedAt: 'desc' },
          },
        },
      },
    },
  });

  const courseSummaries = enrollments.map((enrollment) => {
    const { course } = enrollment;
    const statuses = course.attendanceSessions.map(
      (sess) =>
        sess.records[0]?.status ??
        (sess.isActive ? AttendanceStatus.EXCUSED : AttendanceStatus.ABSENT),
    );
    const countedStatuses = course.attendanceSessions
      .filter((sess) => !sess.isActive || sess.records.length > 0)
      .map((sess) => sess.records[0]?.status ?? AttendanceStatus.ABSENT);

    return {
      courseId: course.id,
      courseCode: course.code,
      courseName: course.name,
      ...calculateAttendanceSummary(countedStatuses),
      rawSessions: statuses.length,
    };
  });

  const history = await prisma.attendanceRecord.findMany({
    where: { studentId: student.id },
    include: {
      session: {
        select: {
          id: true,
          startedAt: true,
          course: { select: { id: true, code: true, name: true } },
        },
      },
    },
    orderBy: { checkedInAt: 'desc' },
    take: 50,
  });

  return { courses: courseSummaries, history };
}

export async function getAttendanceReport(actor: AuthUser, query: ReportQuery) {
  const startDate = parseDateBound(query.startDate, false);
  const endDate = parseDateBound(query.endDate, true);

  const courses = await prisma.course.findMany({
    where: {
      ...(query.courseId ? { id: query.courseId } : {}),
      ...(actor.role === Role.TEACHER ? { teacherId: actor.id } : {}),
    },
    include: {
      enrollments: {
        include: {
          student: { select: { id: true, name: true, email: true, rollNumber: true } },
        },
        orderBy: { student: { name: 'asc' } },
      },
      attendanceSessions: {
        where: {
          isActive: false,
          ...(startDate || endDate
            ? {
                startedAt: {
                  ...(startDate ? { gte: startDate } : {}),
                  ...(endDate ? { lte: endDate } : {}),
                },
              }
            : {}),
        },
        include: {
          records: { select: { studentId: true, status: true } },
        },
        orderBy: { startedAt: 'desc' },
      },
    },
    orderBy: { code: 'asc' },
  });

  const rows = courses.flatMap((course) =>
    course.enrollments.map((enrollment) => {
      const student = enrollment.student;
      const statuses = course.attendanceSessions.map((session) => {
        const rec = session.records.find((r) => r.studentId === student.id);
        return rec?.status ?? AttendanceStatus.ABSENT;
      });
      return {
        courseId: course.id,
        courseCode: course.code,
        courseName: course.name,
        studentId: student.id,
        studentName: student.name,
        rollNumber: student.rollNumber,
        email: student.email,
        ...calculateAttendanceSummary(statuses),
      };
    }),
  );

  return {
    generatedAt: new Date().toISOString(),
    totalCourses: courses.length,
    rows,
  };
}

export async function exportAttendanceReportCsv(actor: AuthUser, query: ReportQuery) {
  const report = await getAttendanceReport(actor, query);
  return buildAttendanceCsv(report.rows);
}
