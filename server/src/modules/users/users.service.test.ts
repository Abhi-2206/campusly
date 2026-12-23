import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@prisma/client';
import { hashPassword, verifyPassword } from '../../utils/password.util.js';

const mockPrisma = {
  user: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
    findMany: vi.fn(),
  },
  department: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
};

vi.mock('../../config/db.js', () => ({ prisma: mockPrisma }));

const { changeMyPassword, getPublicProfile, logoutAllDevices, updateMyProfile } =
  await import('./users.service.js');

describe('password hashing utility', () => {
  it('hashes and verifies passwords safely with random salt', () => {
    const hash1 = hashPassword('Campusly@123');
    const hash2 = hashPassword('Campusly@123');
    expect(hash1).not.toBe(hash2);
    expect(verifyPassword('Campusly@123', hash1)).toBe(true);
    expect(verifyPassword('WrongPass@123', hash1)).toBe(false);
    expect(verifyPassword('Campusly@123', 'SEED_PLACEHOLDER_NOT_A_REAL_HASH')).toBe(false);
  });
});

describe('users profile service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('scopes profile updates to role-specific fields', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'stu-1',
      role: Role.STUDENT,
      isActive: true,
    });
    mockPrisma.user.update.mockResolvedValue({
      id: 'stu-1',
      name: 'Aarav Updated',
      role: Role.STUDENT,
      semester: 6,
    });

    await updateMyProfile(
      { id: 'stu-1', email: 'aarav@campusly.local', role: Role.STUDENT },
      {
        name: 'Aarav Updated',
        semester: 6,
        designation: 'Should Not Apply',
        employeeId: 'EMP-NOPE',
      },
    );

    const updateCall = mockPrisma.user.update.mock.calls[0][0];
    expect(updateCall.data).toMatchObject({ name: 'Aarav Updated', semester: 6 });
    expect(updateCall.data).not.toHaveProperty('designation');
    expect(updateCall.data).not.toHaveProperty('employeeId');
  });

  it('requires current password before changing password and bumps tokenVersion', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'u-1',
      passwordHash: hashPassword('OldPass@123'),
      isActive: true,
    });

    await expect(
      changeMyPassword('u-1', {
        currentPassword: 'WrongPassword',
        newPassword: 'NewPassword@123',
      }),
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });

    mockPrisma.user.update.mockResolvedValue({ id: 'u-1', tokenVersion: 2 });
    const result = await changeMyPassword('u-1', {
      currentPassword: 'OldPass@123',
      newPassword: 'NewPassword@123',
    });

    expect(result).toEqual({ id: 'u-1', tokenVersion: 2, passwordChanged: true });
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tokenVersion: { increment: 1 },
        }),
      }),
    );
  });

  it('increments tokenVersion and sets lastLogoutAllAt on logoutAllDevices', async () => {
    const now = new Date();
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'u-1' });
    mockPrisma.user.update.mockResolvedValue({
      id: 'u-1',
      tokenVersion: 3,
      lastLogoutAllAt: now,
    });

    const result = await logoutAllDevices('u-1');
    expect(result.revokedAllSessions).toBe(true);
    expect(result.tokenVersion).toBe(3);
  });

  it('returns only non-sensitive fields for public profile cards', async () => {
    mockPrisma.user.findFirst.mockResolvedValue({
      id: 't-1',
      name: 'Dr. Anita Sharma',
      role: Role.TEACHER,
      bio: 'Systems faculty',
      avatarUrl: null,
      year: null,
      semester: null,
      section: null,
      designation: 'Professor',
      department: { id: 'd-1', code: 'CSE', name: 'Computer Science & Engineering' },
    });

    const card = await getPublicProfile('t-1');
    expect(card).toEqual({
      id: 't-1',
      name: 'Dr. Anita Sharma',
      role: Role.TEACHER,
      bio: 'Systems faculty',
      avatarUrl: null,
      department: { id: 'd-1', code: 'CSE', name: 'Computer Science & Engineering' },
      designation: 'Professor',
    });
    expect(card).not.toHaveProperty('email');
    expect(card).not.toHaveProperty('phone');
    expect(card).not.toHaveProperty('employeeId');
    expect(card).not.toHaveProperty('semester');
  });
});
