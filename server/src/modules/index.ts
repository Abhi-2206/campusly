import { Router } from 'express';
import timetableRouter from './timetable/timetable.routes.js';
import attendanceRouter from './attendance/attendance.routes.js';

const router = Router();

router.use('/timetable', timetableRouter);
router.use('/attendance', attendanceRouter);

export default router;
