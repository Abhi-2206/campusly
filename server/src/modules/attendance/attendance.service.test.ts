import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AttendanceStatus } from '@prisma/client';
import type { Request, Response } from 'express';

const mockPrisma = {
  attendanceSession: {
    findFirst: vi.fn(),
  },
  enrollment: {
    findUnique: vi.fn(),
  },
  attendanceRecord: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
};

vi.mock('../../config/db.js', () => ({ prisma: mockPrisma }));
vi.mock('../../config/socket.js', () => ({ emitAttendanceUpdate: vi.fn() }));

const {
  buildAttendanceCsv,
  calculateAttendanceSummary,
  checkInStudent,
  evaluateGeolocation,
  generateCheckInCode,
  isCodeExpired,
} = await import('./attendance.service.js');
const { requireRole } = await import('../../middleware/auth.middleware.js');
const { AppError } = await import('../../utils/AppError.js');

const studentUser = {
  id: 'student-1',
  email: 'student@campusly.local',
  role: 'STUDENT' as const,
};

describe('attendance helpers', () => {
  it('generates uppercase alphanumeric check-in codes of requested length', () => {
    const code = generateCheckInCode(6);
    expect(code).toMatch(/^[A-Z2-9]{6}$/);
  });

  it('detects expired vs active check-in codes', () => {
    const now = new Date('2026-12-21T10:00:00Z');
    expect(isCodeExpired(new Date('2026-12-21T09:59:59Z'), now)).toBe(true);
    expect(isCodeExpired(new Date('2026-12-21T10:01:00Z'), now)).toBe(false);
  });

  it('evaluates optional campus geolocation radius accurately', () => {
    const disabled = evaluateGeolocation({
      geoRequired: false,
      campusLat: 28.6139,
      campusLng: 77.209,
      radiusMeters: 200,
    });
    expect(disabled.allowed).toBe(true);

    const inside = evaluateGeolocation({
      geoRequired: true,
      campusLat: 28.6139,
      campusLng: 77.209,
      radiusMeters: 250,
      studentLat: 28.6142,
      studentLng: 77.2091,
    });
    expect(inside.allowed).toBe(true);

    const outside = evaluateGeolocation({
      geoRequired: true,
      campusLat: 28.6139,
      campusLng: 77.209,
      radiusMeters: 250,
      studentLat: 28.625,
      studentLng: 77.22,
    });
    expect(outside.allowed).toBe(false);
  });

  it('flags low attendance when percentage is below 75%', () => {
    const low = calculateAttendanceSummary([
      AttendanceStatus.PRESENT,
      AttendanceStatus.PRESENT,
      AttendanceStatus.ABSENT,
    ]);
    expect(low.percentage).toBe(66.7);
    expect(low.lowAttendanceWarning).toBe(true);

    const ok = calculateAttendanceSummary([
      AttendanceStatus.PRESENT,
      AttendanceStatus.LATE,
      AttendanceStatus.EXCUSED,
      AttendanceStatus.ABSENT,
    ]);
    expect(ok.percentage).toBe(75);
    expect(ok.lowAttendanceWarning).toBe(false);
  });

  it('escapes CSV values with commas or quotes', () => {
    const csv = buildAttendanceCsv([
      {
        courseCode: 'CS501',
        courseName: 'Operating Systems, Lab',
        studentName: 'Aarav "AP" Patel',
        rollNumber: 'CSE23A001',
        email: 'aarav@campusly.local',
        totalSessions: 4,
        attendedCount: 3,
        presentCount: 2,
        lateCount: 1,
        excusedCount: 0,
        absentCount: 1,
        percentage: 75,
        lowAttendanceWarning: false,
      },
    ]);
    expect(csv).toContain('"Operating Systems, Lab"');
    expect(csv).toContain('"Aarav ""AP"" Patel"');
  });
});

describe('attendance check-in business rules', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects expired attendance codes with 410 CODE_EXPIRED', async () => {
    mockPrisma.attendanceSession.findFirst.mockResolvedValue({
      id: 'sess-1',
      courseId: 'course-1',
      code: 'ABC123',
      codeExpiresAt: new Date(Date.now() - 10_000),
      isActive: true,
      geoRequired: false,
      campusLat: null,
      campusLng: null,
      radiusMeters: null,
      course: { id: 'course-1', code: 'CS501', name: 'OS' },
    });

    await expect(checkInStudent(studentUser, { code: 'ABC123' })).rejects.toMatchObject({
      statusCode: 410,
      code: 'CODE_EXPIRED',
    });
  });

  it('rejects non-enrolled students with 403 NOT_ENROLLED', async () => {
    mockPrisma.attendanceSession.findFirst.mockResolvedValue({
      id: 'sess-1',
      courseId: 'course-1',
      code: 'ABC123',
      codeExpiresAt: new Date(Date.now() + 60_000),
      isActive: true,
      geoRequired: false,
      campusLat: null,
      campusLng: null,
      radiusMeters: null,
      course: { id: 'course-1', code: 'CS501', name: 'OS' },
    });
    mockPrisma.enrollment.findUnique.mockResolvedValue(null);

    await expect(checkInStudent(studentUser, { code: 'ABC123' })).rejects.toMatchObject({
      statusCode: 403,
      code: 'NOT_ENROLLED',
    });
  });

  it('rejects duplicate check-ins with 409 DUPLICATE_CHECKIN', async () => {
    mockPrisma.attendanceSession.findFirst.mockResolvedValue({
      id: 'sess-1',
      courseId: 'course-1',
      code: 'ABC123',
      codeExpiresAt: new Date(Date.now() + 60_000),
      isActive: true,
      geoRequired: false,
      campusLat: null,
      campusLng: null,
      radiusMeters: null,
      course: { id: 'course-1', code: 'CS501', name: 'OS' },
    });
    mockPrisma.enrollment.findUnique.mockResolvedValue({ id: 'enr-1' });
    mockPrisma.attendanceRecord.findUnique.mockResolvedValue({ id: 'rec-1' });

    await expect(checkInStudent(studentUser, { code: 'ABC123' })).rejects.toMatchObject({
      statusCode: 409,
      code: 'DUPLICATE_CHECKIN',
    });
  });

  it('creates attendance record on valid check-in', async () => {
    mockPrisma.attendanceSession.findFirst.mockResolvedValue({
      id: 'sess-1',
      courseId: 'course-1',
      code: 'ABC123',
      codeExpiresAt: new Date(Date.now() + 60_000),
      isActive: true,
      geoRequired: false,
      campusLat: null,
      campusLng: null,
      radiusMeters: null,
      course: { id: 'course-1', code: 'CS501', name: 'OS' },
    });
    mockPrisma.enrollment.findUnique.mockResolvedValue({ id: 'enr-1' });
    mockPrisma.attendanceRecord.findUnique.mockResolvedValue(null);
    mockPrisma.attendanceRecord.create.mockResolvedValue({
      id: 'rec-new',
      status: AttendanceStatus.PRESENT,
    });

    const result = await checkInStudent(studentUser, { code: 'ABC123' });
    expect(result.record.id).toBe('rec-new');
    expect(mockPrisma.attendanceRecord.create).toHaveBeenCalledOnce();
  });
});

describe('attendance role permissions', () => {
  it('restricts teacher endpoints from students and allows teachers/admins', () => {
    const teacherGuard = requireRole('TEACHER', 'ADMIN');
    let err: unknown;
    teacherGuard(
      { user: studentUser } as Request,
      {} as Response,
      (nextErr?: unknown) => {
        err = nextErr;
      },
    );
    expect(err).toBeInstanceOf(AppError);
    expect((err as InstanceType<typeof AppError>).statusCode).toBe(403);

    let allowedErr: unknown = 'pending';
    teacherGuard(
      { user: { id: 't1', email: 't@campusly.local', role: 'TEACHER' } } as Request,
      {} as Response,
      (nextErr?: unknown) => {
        allowedErr = nextErr;
      },
    );
    expect(allowedErr).toBeUndefined();
  });
});
