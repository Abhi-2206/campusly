import { PrismaClient, Role, DayOfWeek, AttendanceStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Campusly database (timetable & attendance)...');

  // Departments
  const cse = await prisma.department.upsert({
    where: { code: 'CSE' },
    update: {},
    create: { code: 'CSE', name: 'Computer Science & Engineering' },
  });

  const ece = await prisma.department.upsert({
    where: { code: 'ECE' },
    update: {},
    create: { code: 'ECE', name: 'Electronics & Communication Engineering' },
  });

  // Note: passwordHash values are non-functional placeholders; real auth module hashes passwords.
  const admin = await prisma.user.upsert({
    where: { email: 'admin@campusly.local' },
    update: {},
    create: {
      email: 'admin@campusly.local',
      name: 'Campus Admin',
      passwordHash: 'SEED_PLACEHOLDER_NOT_A_REAL_HASH',
      role: Role.ADMIN,
      departmentId: cse.id,
    },
  });

  const teacher1 = await prisma.user.upsert({
    where: { email: 'anita.sharma@campusly.local' },
    update: {},
    create: {
      email: 'anita.sharma@campusly.local',
      name: 'Dr. Anita Sharma',
      passwordHash: 'SEED_PLACEHOLDER_NOT_A_REAL_HASH',
      role: Role.TEACHER,
      departmentId: cse.id,
    },
  });

  const teacher2 = await prisma.user.upsert({
    where: { email: 'rajesh.verma@campusly.local' },
    update: {},
    create: {
      email: 'rajesh.verma@campusly.local',
      name: 'Prof. Rajesh Verma',
      passwordHash: 'SEED_PLACEHOLDER_NOT_A_REAL_HASH',
      role: Role.TEACHER,
      departmentId: cse.id,
    },
  });

  const student1 = await prisma.user.upsert({
    where: { email: 'aarav.patel@campusly.local' },
    update: {},
    create: {
      email: 'aarav.patel@campusly.local',
      name: 'Aarav Patel',
      passwordHash: 'SEED_PLACEHOLDER_NOT_A_REAL_HASH',
      role: Role.STUDENT,
      departmentId: cse.id,
      semester: 5,
      section: 'A',
      rollNumber: 'CSE23A001',
    },
  });

  const student2 = await prisma.user.upsert({
    where: { email: 'meera.nair@campusly.local' },
    update: {},
    create: {
      email: 'meera.nair@campusly.local',
      name: 'Meera Nair',
      passwordHash: 'SEED_PLACEHOLDER_NOT_A_REAL_HASH',
      role: Role.STUDENT,
      departmentId: cse.id,
      semester: 5,
      section: 'A',
      rollNumber: 'CSE23A002',
    },
  });

  const student3 = await prisma.user.upsert({
    where: { email: 'rohan.das@campusly.local' },
    update: {},
    create: {
      email: 'rohan.das@campusly.local',
      name: 'Rohan Das',
      passwordHash: 'SEED_PLACEHOLDER_NOT_A_REAL_HASH',
      role: Role.STUDENT,
      departmentId: cse.id,
      semester: 5,
      section: 'A',
      rollNumber: 'CSE23A003',
    },
  });

  // Courses
  const cs501 = await prisma.course.upsert({
    where: { code: 'CS501' },
    update: {},
    create: {
      code: 'CS501',
      name: 'Operating Systems',
      departmentId: cse.id,
      semester: 5,
      teacherId: teacher1.id,
      credits: 4,
    },
  });

  const cs502 = await prisma.course.upsert({
    where: { code: 'CS502' },
    update: {},
    create: {
      code: 'CS502',
      name: 'Database Management Systems',
      departmentId: cse.id,
      semester: 5,
      teacherId: teacher2.id,
      credits: 4,
    },
  });

  const cs503 = await prisma.course.upsert({
    where: { code: 'CS503' },
    update: {},
    create: {
      code: 'CS503',
      name: 'Computer Networks',
      departmentId: cse.id,
      semester: 5,
      teacherId: teacher1.id,
      credits: 3,
    },
  });

  await prisma.course.upsert({
    where: { code: 'EC501' },
    update: {},
    create: {
      code: 'EC501',
      name: 'Digital Signal Processing',
      departmentId: ece.id,
      semester: 5,
      credits: 4,
    },
  });

  // Enrollments (CSE Sem 5 Sec A)
  const students = [student1, student2, student3];
  const courses = [cs501, cs502, cs503];
  for (const student of students) {
    for (const course of courses) {
      await prisma.enrollment.upsert({
        where: { studentId_courseId: { studentId: student.id, courseId: course.id } },
        update: {},
        create: { studentId: student.id, courseId: course.id },
      });
    }
  }

  // Timetable entries (idempotent via fixed IDs)
  const timetableData = [
    {
      id: 'tt-mon-cs501',
      courseId: cs501.id,
      teacherId: teacher1.id,
      departmentId: cse.id,
      dayOfWeek: DayOfWeek.MONDAY,
      startTime: '09:00',
      endTime: '10:00',
      room: 'Block A - 301',
      semester: 5,
      section: 'A',
    },
    {
      id: 'tt-mon-cs502',
      courseId: cs502.id,
      teacherId: teacher2.id,
      departmentId: cse.id,
      dayOfWeek: DayOfWeek.MONDAY,
      startTime: '10:15',
      endTime: '11:15',
      room: 'Block A - 302',
      semester: 5,
      section: 'A',
    },
    {
      id: 'tt-tue-cs503',
      courseId: cs503.id,
      teacherId: teacher1.id,
      departmentId: cse.id,
      dayOfWeek: DayOfWeek.TUESDAY,
      startTime: '09:00',
      endTime: '10:00',
      room: 'Block B - 204',
      semester: 5,
      section: 'A',
    },
    {
      id: 'tt-wed-cs501',
      courseId: cs501.id,
      teacherId: teacher1.id,
      departmentId: cse.id,
      dayOfWeek: DayOfWeek.WEDNESDAY,
      startTime: '11:30',
      endTime: '12:30',
      room: 'Block A - 301',
      semester: 5,
      section: 'A',
    },
    {
      id: 'tt-thu-cs502',
      courseId: cs502.id,
      teacherId: teacher2.id,
      departmentId: cse.id,
      dayOfWeek: DayOfWeek.THURSDAY,
      startTime: '14:00',
      endTime: '15:00',
      room: 'Lab 2',
      semester: 5,
      section: 'A',
    },
    {
      id: 'tt-fri-cs503',
      courseId: cs503.id,
      teacherId: teacher1.id,
      departmentId: cse.id,
      dayOfWeek: DayOfWeek.FRIDAY,
      startTime: '10:15',
      endTime: '11:15',
      room: 'Block B - 204',
      semester: 5,
      section: 'A',
    },
  ];

  for (const entry of timetableData) {
    await prisma.timetableEntry.upsert({
      where: { id: entry.id },
      update: {},
      create: entry,
    });
  }

  // Sample closed attendance sessions (demonstrates >=75% and <75% warning states)
  const sessionSpecs = [
    {
      id: 'att-sess-cs501-1',
      courseId: cs501.id,
      timetableEntryId: 'tt-mon-cs501',
      teacherId: teacher1.id,
      daysAgo: 10,
      statuses: [AttendanceStatus.PRESENT, AttendanceStatus.PRESENT, AttendanceStatus.ABSENT],
    },
    {
      id: 'att-sess-cs501-2',
      courseId: cs501.id,
      timetableEntryId: 'tt-wed-cs501',
      teacherId: teacher1.id,
      daysAgo: 7,
      statuses: [AttendanceStatus.PRESENT, AttendanceStatus.LATE, AttendanceStatus.ABSENT],
    },
    {
      id: 'att-sess-cs501-3',
      courseId: cs501.id,
      timetableEntryId: 'tt-mon-cs501',
      teacherId: teacher1.id,
      daysAgo: 3,
      statuses: [AttendanceStatus.PRESENT, AttendanceStatus.PRESENT, AttendanceStatus.PRESENT],
    },
    {
      id: 'att-sess-cs502-1',
      courseId: cs502.id,
      timetableEntryId: 'tt-mon-cs502',
      teacherId: teacher2.id,
      daysAgo: 6,
      statuses: [AttendanceStatus.PRESENT, AttendanceStatus.ABSENT, AttendanceStatus.PRESENT],
    },
  ];

  for (const spec of sessionSpecs) {
    const startedAt = new Date(Date.now() - spec.daysAgo * 24 * 60 * 60 * 1000);
    const closedAt = new Date(startedAt.getTime() + 60 * 60 * 1000);

    await prisma.attendanceSession.upsert({
      where: { id: spec.id },
      update: {},
      create: {
        id: spec.id,
        courseId: spec.courseId,
        timetableEntryId: spec.timetableEntryId,
        teacherId: spec.teacherId,
        code: 'SEED00',
        codeExpiresAt: startedAt,
        isActive: false,
        startedAt,
        closedAt,
      },
    });

    for (let i = 0; i < students.length; i += 1) {
      await prisma.attendanceRecord.upsert({
        where: { sessionId_studentId: { sessionId: spec.id, studentId: students[i].id } },
        update: {},
        create: {
          sessionId: spec.id,
          studentId: students[i].id,
          status: spec.statuses[i],
          checkedInAt: startedAt,
          markedManually: true,
          updatedById: admin.id,
        },
      });
    }
  }

  console.log('Seed completed.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
