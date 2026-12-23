import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { CalendarDays, ClipboardCheck, ShieldCheck, UserCircle } from 'lucide-react';
import DashboardLayout from './components/layout/DashboardLayout';
import TimetablePage from './features/timetable/TimetablePage';
import AttendancePage from './features/attendance/AttendancePage';
import ProfilePage from './features/profile/ProfilePage';
import AdminPage from './features/admin/AdminPage';

function OverviewPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome to Campusly</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Jump straight into your Timetable or Attendance workspace below.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          to="/timetable"
          className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
        >
          <CalendarDays className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-white">
            Timetable
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Weekly schedule grid, Today&apos;s current/next class, filters, and conflict-free admin
            management.
          </p>
        </Link>

        <Link
          to="/attendance"
          className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
        >
          <ClipboardCheck className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-white">
            Attendance
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Live QR/code sessions, Socket.IO roster updates, student &lt;75% warnings, and CSV
            reports.
          </p>
        </Link>

        <Link
          to="/profile"
          className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
        >
          <UserCircle className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-white">
            Profile &amp; Directory
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Edit your profile, role-specific academic details, security settings, and campus
            directory.
          </p>
        </Link>

        <Link
          to="/admin"
          className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
        >
          <ShieldCheck className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-white">
            Admin Panel
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            User management, bulk CSV import, departments, courses, enrollments, and audit logs.
          </p>
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/timetable" element={<TimetablePage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
