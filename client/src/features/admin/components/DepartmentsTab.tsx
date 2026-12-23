import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import DataTable, { type DataTableColumn } from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import { extractApiErrorMessage } from '../../../lib/api';
import {
  createAdminDepartment,
  deleteAdminDepartment,
  fetchAdminDepartments,
  updateAdminDepartment,
  type AdminDepartment,
} from '../api';

export default function DepartmentsTab() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminDepartment | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<AdminDepartment | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const departmentsQuery = useQuery({
    queryKey: ['admin', 'departments'],
    queryFn: fetchAdminDepartments,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'departments'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
    void queryClient.invalidateQueries({ queryKey: ['users', 'departments'] });
  };

  const createMutation = useMutation({
    mutationFn: createAdminDepartment,
    onSuccess: () => {
      setModalOpen(false);
      setFormError(null);
      invalidate();
    },
    onError: (err) => setFormError(extractApiErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { code: string; name: string } }) =>
      updateAdminDepartment(id, payload),
    onSuccess: () => {
      setModalOpen(false);
      setEditing(null);
      setFormError(null);
      invalidate();
    },
    onError: (err) => setFormError(extractApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAdminDepartment,
    onSuccess: () => {
      setDeleting(null);
      setDeleteError(null);
      invalidate();
    },
    onError: (err) => setDeleteError(extractApiErrorMessage(err)),
  });

  const openCreate = () => {
    setEditing(null);
    setCode('');
    setName('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (dept: AdminDepartment) => {
    setEditing(dept);
    setCode(dept.code);
    setName(dept.name);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const payload = { code: code.trim().toUpperCase(), name: name.trim() };
    if (editing) {
      updateMutation.mutate({ id: editing.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const columns: DataTableColumn<AdminDepartment>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (dept) => (
        <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          {dept.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Department Name',
      render: (dept) => (
        <span className="font-medium text-slate-900 dark:text-white">{dept.name}</span>
      ),
    },
    {
      key: 'users',
      header: 'Users',
      render: (dept) => dept._count.users,
    },
    {
      key: 'courses',
      header: 'Courses',
      render: (dept) => dept._count.courses,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (dept) => {
        const hasAttachments =
          dept._count.users > 0 || dept._count.courses > 0 || dept._count.timetableEntries > 0;
        return (
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => openEdit(dept)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setDeleting(dept);
              }}
              title={
                hasAttachments ? 'Department has attached users or courses' : 'Delete department'
              }
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        columns={columns}
        data={departmentsQuery.data ?? []}
        rowKey={(d) => d.id}
        isLoading={departmentsQuery.isLoading}
        emptyMessage="No departments created yet."
        toolbar={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Departments
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Deletion is automatically blocked when users, courses, or timetable entries are
                attached.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              New Department
            </button>
          </div>
        }
      />

      <FormModal
        open={modalOpen}
        title={editing ? 'Edit Department' : 'Create Department'}
        errorMessage={formError}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Code
            </span>
            <input
              required
              minLength={2}
              maxLength={16}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CSE"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Name
            </span>
            <input
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Computer Science & Engineering"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {createMutation.isPending || updateMutation.isPending
                ? 'Saving...'
                : editing
                  ? 'Save Changes'
                  : 'Create Department'}
            </button>
          </div>
        </form>
      </FormModal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.code ?? 'department'}?`}
        description="This permanently removes the department if no users, courses, or timetable entries depend on it."
        confirmLabel="Delete Department"
        isLoading={deleteMutation.isPending}
        errorMessage={deleteError}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        onCancel={() => {
          setDeleting(null);
          setDeleteError(null);
        }}
      />
    </div>
  );
}
