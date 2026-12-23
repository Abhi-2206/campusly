import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@prisma/client';
import type { Request, Response } from 'express';

const mockPrisma = {
  department: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    delete: vi.fn(),
  },
  user: {
    count: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  course: {
    count: vi.fn(),
    findUnique: vi.fn(),
  },
  timetableEntry: {
    count: vi.fn(),
  },
  enrollment: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
  },
  adminAuditLog: {
    create: vi.fn(),
  },
};

vi.mock('../../config/db.js', () => ({ prisma: mockPrisma }));

const {
  bulkEnrollStudents,
  deleteDepartment,
  enrollStudent,
  importUsersCsv,
  parseCsvRows,
  setUserStatus,
} = await import('./admin.service.js');
const { requireRole } = await import('../../middleware/auth.middleware.js');
const { AppError } = await import('../../utils/AppError.js');

describe('admin role permissions', () => {
  it('blocks STUDENT and TEACHER from admin-only routes and allows ADMIN', () => {
    const adminGuard = requireRole('ADMIN');

    for (const role of [Role.STUDENT, Role.TEACHER]) {
      let err: unknown;
      adminGuard(
        { user: { id: 'u1', email: 'u@campusly.local', role } } as Request,
        {} as Response,
        (nextErr?: unknown) => {
          err = nextErr;
        },
      );
      expect(err).toBeInstanceOf(AppError);
      expect((err as InstanceType<typeof AppError>).statusCode).toBe(403);
    }

    let allowedErr: unknown = 'pending';
    adminGuard(
      { user: { id: 'a1', email: 'admin@campusly.local', role: Role.ADMIN } } as Request,
      {} as Response,
      (nextErr?: unknown) => {
        allowedErr = nextErr;
      },
    );
    expect(allowedErr).toBeUndefined();
  });
});

describe('admin delete guards & self protection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('blocks department deletion when users or courses are attached', async () => {
    mockPrisma.department.findUnique.mockResolvedValue({
      id: 'dept-1',
      code: 'CSE',
      name: 'Computer Science',
    });
    mockPrisma.user.count.mockResolvedValue(4);
    mockPrisma.course.count.mockResolvedValue(2);
    mockPrisma.timetableEntry.count.mockResolvedValue(0);

    await expect(deleteDepartment('admin-1', 'dept-1')).rejects.toMatchObject({
      statusCode: 409,
      code: 'DEPARTMENT_IN_USE',
    });
    expect(mockPrisma.department.delete).not.toHaveBeenCalled();
  });

  it('deletes department when no users, courses, or timetable entries are attached', async () => {
    mockPrisma.department.findUnique.mockResolvedValue({
      id: 'dept-2',
      code: 'CIVIL',
      name: 'Civil Engineering',
    });
    mockPrisma.user.count.mockResolvedValue(0);
    mockPrisma.course.count.mockResolvedValue(0);
    mockPrisma.timetableEntry.count.mockResolvedValue(0);
    mockPrisma.department.delete.mockResolvedValue({ id: 'dept-2' });
    mockPrisma.adminAuditLog.create.mockResolvedValue({ id: 'log-1' });

    const res = await deleteDepartment('admin-1', 'dept-2');
    expect(res).toEqual({ id: 'dept-2' });
    expect(mockPrisma.department.delete).toHaveBeenCalledWith({ where: { id: 'dept-2' } });
    expect(mockPrisma.adminAuditLog.create).toHaveBeenCalledOnce();
  });

  it('prevents an admin from deactivating their own account', async () => {
    await expect(setUserStatus('admin-1', 'admin-1', false)).rejects.toMatchObject({
      statusCode: 400,
      code: 'SELF_DEACTIVATE',
    });
  });
});

describe('admin CSV import', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('parses quoted CSV rows correctly', () => {
    const rows = parseCsvRows('name,email\n"Patel, Aarav",aarav@campusly.local\n');
    expect(rows).toEqual([
      ['name', 'email'],
      ['Patel, Aarav', 'aarav@campusly.local'],
    ]);
  });

  it('imports valid users and produces an accurate error report for invalid/duplicate rows', async () => {
    mockPrisma.department.findMany.mockResolvedValue([{ id: 'dept-cse', code: 'CSE' }]);
    mockPrisma.user.findMany.mockResolvedValue([
      {
        email: 'existing@campusly.local',
        rollNumber: 'CSE23A001',
        enrollmentNumber: null,
        employeeId: null,
      },
    ]);
    mockPrisma.user.create.mockImplementation(async ({ data }) => ({
      id: `new-${data.email}`,
      name: data.name,
      email: data.email,
      role: data.role,
    }));
    mockPrisma.adminAuditLog.create.mockResolvedValue({ id: 'log-csv' });

    const csv = [
      'name,email,role,departmentCode,semester,section,rollNumber',
      'Neha Gupta,neha@campusly.local,STUDENT,CSE,5,A,CSE23A010',
      'Bad Email,not-an-email,STUDENT,CSE,5,A,CSE23A011',
      'Unknown Dept,unk@campusly.local,STUDENT,BIO,5,A,BIO23A001',
      'Dup User,existing@campusly.local,STUDENT,CSE,5,A,CSE23A012',
    ].join('\n');

    const result = await importUsersCsv('admin-1', {
      csv,
      defaultPassword: 'Password@123',
    });

    expect(result.totalRows).toBe(4);
    expect(result.createdCount).toBe(1);
    expect(result.failedCount).toBe(3);
    expect(result.created[0].email).toBe('neha@campusly.local');
    expect(result.errors).toEqual([
      { row: 3, email: 'not-an-email', message: 'Invalid email address' },
      { row: 4, email: 'unk@campusly.local', message: 'Unknown department code "BIO"' },
      { row: 5, email: 'existing@campusly.local', message: 'Duplicate email address' },
    ]);
    expect(mockPrisma.adminAuditLog.create).toHaveBeenCalledOnce();
  });
});

describe('admin student enrollment (single & bulk)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects non-student single enrollment and duplicate enrollment', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 't-1',
      name: 'Dr. Anita',
      email: 'anita@campusly.local',
      role: Role.TEACHER,
      isActive: true,
    });
    mockPrisma.course.findUnique.mockResolvedValue({ id: 'c-1', code: 'CS501', name: 'OS' });

    await expect(
      enrollStudent('admin-1', { studentId: 't-1', courseId: 'c-1' }),
    ).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_ROLE' });

    mockPrisma.user.findUnique.mockResolvedValue({
      id: 's-1',
      name: 'Aarav',
      email: 'aarav@campusly.local',
      role: Role.STUDENT,
      isActive: true,
    });
    mockPrisma.enrollment.findUnique.mockResolvedValue({ id: 'enr-existing' });

    await expect(
      enrollStudent('admin-1', { studentId: 's-1', courseId: 'c-1' }),
    ).rejects.toMatchObject({ statusCode: 409, code: 'ALREADY_ENROLLED' });
  });

  it('enrolls valid students in bulk, skips already enrolled, and reports invalid IDs', async () => {
    mockPrisma.course.findUnique.mockResolvedValue({ id: 'c-1', code: 'CS501', name: 'OS' });
    mockPrisma.user.findMany.mockResolvedValue([
      { id: 's-1', name: 'Aarav', role: Role.STUDENT },
      { id: 's-2', name: 'Meera', role: Role.STUDENT },
      { id: 't-1', name: 'Dr. Anita', role: Role.TEACHER },
    ]);
    mockPrisma.enrollment.findMany.mockResolvedValue([{ studentId: 's-1' }]);
    mockPrisma.enrollment.createMany.mockResolvedValue({ count: 1 });
    mockPrisma.adminAuditLog.create.mockResolvedValue({ id: 'log-enr' });

    const result = await bulkEnrollStudents('admin-1', {
      courseId: 'c-1',
      studentIds: ['s-1', 's-2', 't-1', 'missing-id'],
    });

    expect(result.enrolledCount).toBe(1);
    expect(result.skippedCount).toBe(1);
    expect(result.errors).toEqual([
      { studentId: 't-1', message: 'Dr. Anita is not a STUDENT' },
      { studentId: 'missing-id', message: 'Student not found' },
    ]);
    expect(mockPrisma.enrollment.createMany).toHaveBeenCalledWith({
      data: [{ studentId: 's-2', courseId: 'c-1' }],
      skipDuplicates: true,
    });
  });
});
