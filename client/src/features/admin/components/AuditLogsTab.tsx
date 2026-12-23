import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import DataTable, { type DataTableColumn } from '../../../components/ui/DataTable';
import { fetchAdminAuditLogs, type AdminAuditLogItem } from '../api';

const ACTION_OPTIONS = [
  'USER_CREATE',
  'USER_UPDATE',
  'USER_ACTIVATE',
  'USER_DEACTIVATE',
  'USER_ROLE_CHANGE',
  'USER_PASSWORD_RESET',
  'USER_BULK_IMPORT',
  'DEPARTMENT_CREATE',
  'DEPARTMENT_UPDATE',
  'DEPARTMENT_DELETE',
  'COURSE_CREATE',
  'COURSE_UPDATE',
  'COURSE_DELETE',
  'ENROLLMENT_CREATE',
  'ENROLLMENT_BULK',
  'ENROLLMENT_DELETE',
  'SYSTEM_SEED',
];

const ENTITY_OPTIONS = ['USER', 'DEPARTMENT', 'COURSE', 'ENROLLMENT'];

export default function AuditLogsTab() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const logsQuery = useQuery({
    queryKey: ['admin', 'audit-logs', { page, search, action, entityType, startDate, endDate }],
    queryFn: () =>
      fetchAdminAuditLogs({
        page,
        limit: 15,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(action ? { action } : {}),
        ...(entityType ? { entityType } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      }),
  });

  const columns: DataTableColumn<AdminAuditLogItem>[] = [
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (log) => (
        <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
          {new Date(log.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (log) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-white">{log.actor.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{log.actor.email}</p>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (log) => (
        <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          {log.action}
        </span>
      ),
    },
    {
      key: 'entityType',
      header: 'Entity',
      render: (log) => (
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {log.entityType}
        </span>
      ),
    },
    {
      key: 'summary',
      header: 'Summary',
      render: (log) => <span className="text-sm">{log.summary}</span>,
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={logsQuery.data?.items ?? []}
      rowKey={(log) => log.id}
      isLoading={logsQuery.isLoading}
      emptyMessage="No audit log entries match the selected filters."
      pagination={
        logsQuery.data
          ? {
              page: logsQuery.data.pagination.page,
              totalPages: logsQuery.data.pagination.totalPages,
              total: logsQuery.data.pagination.total,
              onPageChange: setPage,
            }
          : undefined
      }
      toolbar={
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search summary, action, or actor..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <select
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">All Actions</option>
            {ACTION_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">All Entities</option>
            {ENTITY_OPTIONS.map((entity) => (
              <option key={entity} value={entity}>
                {entity}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              aria-label="Start date"
              className="w-1/2 rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              aria-label="End date"
              className="w-1/2 rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>
      }
    />
  );
}
