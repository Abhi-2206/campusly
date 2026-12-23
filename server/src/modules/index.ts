import { Router } from 'express';
import timetableRouter from './timetable/timetable.routes.js';
import attendanceRouter from './attendance/attendance.routes.js';
import usersRouter from './users/users.routes.js';
import adminRouter from './admin/admin.routes.js';

const router = Router();

router.use('/timetable', timetableRouter);
router.use('/attendance', attendanceRouter);
router.use('/users', usersRouter);
router.use('/admin', adminRouter);

export default router;
