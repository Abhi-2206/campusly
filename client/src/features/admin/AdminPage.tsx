import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  ClipboardList,
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AdminDashboardTab from './components/AdminDashboardTab';
import AuditLogsTab from './components/AuditLogsTab';
import CoursesTab from './components/CoursesTab';
import DepartmentsTab from './components/DepartmentsTab';
import UsersTab from './components/UsersTab';

type AdminTab = 'dashboard' | 'users' | 'departments' | 'courses' | 'audit-logs';

const TABS: Array<{ id: AdminTab; label: string; icon: ReactNode }> = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'users', label: 'Users', icon: <Users className="h-4 w-4" /> },
  { id: 'departments', label: 'Departments', icon: <Building2 className="h-4 w-4" /> },
  { id: 'courses', label: 'Courses & Enrollments', icon: <BookOpen className="h-4 w-4" /> },
  { id: 'audit-logs', label: 'Audit Logs', icon: <ClipboardList className="h-4 w-4" /> },
];

export default function AdminPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs dark:border-rose-900 dark:bg-slate-900">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
        <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
          Admin Access Required
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          This workspace is restricted to users with the <code className="font-mono">ADMIN</code>{' '}
          role.
        </p>
        <Link
          to="/profile"
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Go to Profile / Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
          <ShieldCheck className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          Admin Control Panel
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage users, bulk CSV imports, departments, courses, student enrollments, and audit logs.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'dashboard' && <AdminDashboardTab />}
      {activeTab === 'users' && <UsersTab />}
      {activeTab === 'departments' && <DepartmentsTab />}
      {activeTab === 'courses' && <CoursesTab />}
      {activeTab === 'audit-logs' && <AuditLogsTab />}
    </div>
  );
}
