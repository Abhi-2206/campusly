import { describe, expect, it } from 'vitest';
import { DayOfWeek } from '@prisma/client';
import {
  classifyTodayClasses,
  filterUpcomingWithinWindow,
  findConflicts,
  timesOverlap,
} from './timetable.service.js';
import { requireRole } from '../../middleware/auth.middleware.js';
import { AppError } from '../../utils/AppError.js';
import type { Request, Response } from 'express';

const baseEntry = {
  id: 'entry-1',
  dayOfWeek: DayOfWeek.MONDAY,
  startTime: '09:00',
  endTime: '10:00',
  teacherId: 'teacher-1',
  room: 'Block A - 301',
  departmentId: 'dept-cse',
  semester: 5,
  section: 'A',
};

describe('timetable conflict detection', () => {
  it('treats overlapping intervals as conflicting and adjacent slots as non-conflicting', () => {
    expect(timesOverlap('09:00', '10:00', '09:30', '10:30')).toBe(true);
    expect(timesOverlap('09:00', '10:00', '09:00', '10:00')).toBe(true);
    expect(timesOverlap('09:00', '10:00', '10:00', '11:00')).toBe(false);
    expect(timesOverlap('11:00', '12:00', '09:00', '10:00')).toBe(false);
  });

  it('detects teacher, room, and section conflicts simultaneously', () => {
    const conflicts = findConflicts(
      {
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:30',
        endTime: '10:30',
        teacherId: 'teacher-1',
        room: 'block a - 301',
        departmentId: 'dept-cse',
        semester: 5,
        section: 'a',
      },
      [baseEntry],
    );

    expect(conflicts.map((c) => c.type).sort()).toEqual(['room', 'section', 'teacher']);
  });

  it('allows same teacher/room/section on a different day or after previous slot ends', () => {
    const differentDay = findConflicts(
      { ...baseEntry, id: undefined, dayOfWeek: DayOfWeek.TUESDAY },
      [baseEntry],
    );
    const backToBack = findConflicts(
      { ...baseEntry, id: undefined, startTime: '10:00', endTime: '11:00' },
      [baseEntry],
    );

    expect(differentDay).toHaveLength(0);
    expect(backToBack).toHaveLength(0);
  });

  it('excludes the entry itself when updating', () => {
    const conflicts = findConflicts({ ...baseEntry }, [baseEntry]);
    expect(conflicts).toHaveLength(0);
  });
});

describe('timetable today & reminder helpers', () => {
  it('classifies completed, current, next, and upcoming classes', () => {
    const now = new Date('2026-12-21T09:30:00');
    const result = classifyTodayClasses(
      [
        { id: 'c3', startTime: '11:30', endTime: '12:30' },
        { id: 'c1', startTime: '08:00', endTime: '09:00' },
        { id: 'c2', startTime: '09:00', endTime: '10:00' },
        { id: 'c4', startTime: '10:15', endTime: '11:15' },
      ],
      now,
    );

    expect(result.currentClass?.id).toBe('c2');
    expect(result.nextClass?.id).toBe('c4');
    expect(result.entries.map((e) => [e.id, e.status])).toEqual([
      ['c1', 'completed'],
      ['c2', 'current'],
      ['c4', 'next'],
      ['c3', 'upcoming'],
    ]);
  });

  it('returns only classes starting within the reminder window today', () => {
    const mondayAtNine = new Date('2026-12-21T09:00:00'); // Monday
    const upcoming = filterUpcomingWithinWindow(
      [
        { id: 'u1', dayOfWeek: DayOfWeek.MONDAY, startTime: '09:20' },
        { id: 'u2', dayOfWeek: DayOfWeek.MONDAY, startTime: '09:45' },
        { id: 'u3', dayOfWeek: DayOfWeek.MONDAY, startTime: '08:45' },
        { id: 'u4', dayOfWeek: DayOfWeek.TUESDAY, startTime: '09:10' },
      ],
      30,
      mondayAtNine,
    );

    expect(upcoming.map((u) => u.id)).toEqual(['u1']);
  });
});

describe('timetable role permissions', () => {
  it('blocks non-admin roles with 403 and allows ADMIN', () => {
    const guard = requireRole('ADMIN');
    let studentErr: unknown;
    guard(
      { user: { id: 's1', email: 's@test.local', role: 'STUDENT' } } as Request,
      {} as Response,
      (err?: unknown) => {
        studentErr = err;
      },
    );
    expect(studentErr).toBeInstanceOf(AppError);
    expect((studentErr as AppError).statusCode).toBe(403);

    let adminErr: unknown = 'not-called';
    guard(
      { user: { id: 'a1', email: 'a@test.local', role: 'ADMIN' } } as Request,
      {} as Response,
      (err?: unknown) => {
        adminErr = err;
      },
    );
    expect(adminErr).toBeUndefined();
  });
});
