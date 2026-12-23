import { useQuery } from '@tanstack/react-query';
import { BookOpen, Building2, ClipboardList, GraduationCap, Users } from 'lucide-react';
import { extractApiErrorMessage } from '../../../lib/api';
import { fetchAdminDashboard } from '../api';

export default function AdminDashboardTab() {
  const dashboardQuery = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: fetchAdminDashboard,
  });

  if (dashboardQuery.isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Loading admin metrics...
      </div>
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
        {extractApiErrorMessage(dashboardQuery.error, 'Failed to load dashboard metrics.')}
      </div>
    );
  }

  const d = dashboardQuery.data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Users"
          value={d.usersByRole.total}
          subtitle={`${d.usersByRole.active} active • ${d.usersByRole.inactive} inactive`}
          icon={<Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
        />
        <MetricCard
          title="Users by Role"
          value={`${d.usersByRole.STUDENT} / ${d.usersByRole.TEACHER} / ${d.usersByRole.ADMIN}`}
          subtitle="Students / Teachers / Admins"
          icon={<GraduationCap className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
        />
        <MetricCard
          title="Departments"
          value={d.departmentsCount}
          subtitle="Academic departments"
          icon={<Building2 className="h-5 w-5 text-amber-600 dark:text-amber-400" />}
        />
        <MetricCard
          title="Courses & Enrollments"
          value={d.coursesCount}
          subtitle={`${d.enrollmentsCount} active student enrollments`}
          icon={<BookOpen className="h-5 w-5 text-violet-600 dark:text-violet-400" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recent Signups</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Latest user accounts added to Campusly
          </p>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {d.recentSignups.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">No users yet.</p>
            ) : (
              d.recentSignups.map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {u.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {u.email}
                      {u.department ? ` • ${u.department.code}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {u.role}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        u.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                      title={u.isActive ? 'Active' : 'Inactive'}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Admin Activity
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Latest audited administrative changes
          </p>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {d.recentAuditLogs.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">No audit entries yet.</p>
            ) : (
              d.recentAuditLogs.map((log) => (
                <div key={log.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {log.action}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{log.summary}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    by {log.actor.name}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
  icon,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {title}
        </span>
        {icon}
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
    </div>
  );
}
