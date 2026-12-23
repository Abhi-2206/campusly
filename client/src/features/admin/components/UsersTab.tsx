import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Pencil, Plus, Search, Shield, Upload, UserCheck, UserX } from 'lucide-react';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import DataTable, { type DataTableColumn } from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import { useAuth, type UserRole } from '../../../context/AuthContext';
import { extractApiErrorMessage } from '../../../lib/api';
import {
  changeAdminUserRole,
  createAdminUser,
  fetchAdminDepartments,
  fetchAdminUsers,
  importAdminUsersCsv,
  resetAdminUserPassword,
  setAdminUserStatus,
  updateAdminUser,
  type AdminUser,
  type CsvImportResult,
} from '../api';

const SAMPLE_CSV = [
  'name,email,role,departmentCode,semester,section,year,enrollmentNumber,rollNumber',
  'Neha Gupta,neha.gupta@campusly.local,STUDENT,CSE,5,A,3,ENR2023CSE010,CSE23A010',
  'Dr. Vikram Rao,vikram.rao@campusly.local,TEACHER,ECE,,,,EMP-ECE-201,',
].join('\n');

export default function UsersTab() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'true' | 'false' | ''>('');

  // Create / Edit modal state
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    password: '',
    role: 'STUDENT' as UserRole,
    departmentId: '',
    year: '',
    semester: '',
    section: '',
    rollNumber: '',
    enrollmentNumber: '',
    designation: '',
    employeeId: '',
    phone: '',
  });

  // Status toggle dialog
  const [statusTarget, setStatusTarget] = useState<AdminUser | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Change role modal
  const [roleTarget, setRoleTarget] = useState<AdminUser | null>(null);
  const [nextRole, setNextRole] = useState<UserRole>('STUDENT');
  const [roleError, setRoleError] = useState<string | null>(null);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<AdminUser | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);

  // Bulk CSV modal
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvDefaultPassword, setCsvDefaultPassword] = useState('');
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvResult, setCsvResult] = useState<CsvImportResult | null>(null);

  const departmentsQuery = useQuery({
    queryKey: ['admin', 'departments'],
    queryFn: fetchAdminDepartments,
  });

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', { page, search, roleFilter, deptFilter, statusFilter }],
    queryFn: () =>
      fetchAdminUsers({
        page,
        limit: 10,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(deptFilter ? { departmentId: deptFilter } : {}),
        ...(statusFilter ? { isActive: statusFilter } : {}),
      }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'departments'] });
  };

  const createMutation = useMutation({
    mutationFn: createAdminUser,
    onSuccess: () => {
      setUserModalOpen(false);
      setUserFormError(null);
      invalidate();
    },
    onError: (err) => setUserFormError(extractApiErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      updateAdminUser(id, payload),
    onSuccess: () => {
      setUserModalOpen(false);
      setEditingUser(null);
      setUserFormError(null);
      invalidate();
    },
    onError: (err) => setUserFormError(extractApiErrorMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      setAdminUserStatus(id, isActive),
    onSuccess: () => {
      setStatusTarget(null);
      setStatusError(null);
      invalidate();
    },
    onError: (err) => setStatusError(extractApiErrorMessage(err)),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => changeAdminUserRole(id, role),
    onSuccess: () => {
      setRoleTarget(null);
      setRoleError(null);
      invalidate();
    },
    onError: (err) => setRoleError(extractApiErrorMessage(err)),
  });

  const resetPwdMutation = useMutation({
    mutationFn: ({ id, newPassword }: { id: string; newPassword: string }) =>
      resetAdminUserPassword(id, newPassword),
    onSuccess: () => {
      setResetTarget(null);
      setResetPassword('');
      setResetError(null);
      invalidate();
    },
    onError: (err) => setResetError(extractApiErrorMessage(err)),
  });

  const csvMutation = useMutation({
    mutationFn: importAdminUsersCsv,
    onSuccess: (res) => {
      setCsvError(null);
      setCsvResult(res);
      invalidate();
    },
    onError: (err) => setCsvError(extractApiErrorMessage(err)),
  });

  const openCreateModal = () => {
    setEditingUser(null);
    setUserFormError(null);
    setFormState({
      name: '',
      email: '',
      password: '',
      role: 'STUDENT',
      departmentId: departmentsQuery.data?.[0]?.id ?? '',
      year: '',
      semester: '',
      section: '',
      rollNumber: '',
      enrollmentNumber: '',
      designation: '',
      employeeId: '',
      phone: '',
    });
    setUserModalOpen(true);
  };

  const openEditModal = (u: AdminUser) => {
    setEditingUser(u);
    setUserFormError(null);
    setFormState({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      departmentId: u.departmentId ?? '',
      year: u.year ? String(u.year) : '',
      semester: u.semester ? String(u.semester) : '',
      section: u.section ?? '',
      rollNumber: u.rollNumber ?? '',
      enrollmentNumber: u.enrollmentNumber ?? '',
      designation: u.designation ?? '',
      employeeId: u.employeeId ?? '',
      phone: u.phone ?? '',
    });
    setUserModalOpen(true);
  };

  const handleUserSubmit = (e: FormEvent) => {
    e.preventDefault();
    setUserFormError(null);

    const common = {
      name: formState.name.trim(),
      email: formState.email.trim().toLowerCase(),
      role: formState.role,
      departmentId: formState.departmentId || null,
      year: formState.year ? Number(formState.year) : null,
      semester: formState.semester ? Number(formState.semester) : null,
      section: formState.section.trim().toUpperCase() || null,
      rollNumber: formState.rollNumber.trim() || null,
      enrollmentNumber: formState.enrollmentNumber.trim() || null,
      designation: formState.designation.trim() || null,
      employeeId: formState.employeeId.trim() || null,
      phone: formState.phone.trim() || null,
    };

    if (editingUser) {
      updateMutation.mutate({ id: editingUser.id, payload: common });
    } else {
      createMutation.mutate({
        ...common,
        password: formState.password,
      });
    }
  };

  const handleCsvFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result ?? ''));
    reader.readAsText(file);
  };

  const downloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'campusly-users-template.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const columns: DataTableColumn<AdminUser>[] = [
    {
      key: 'user',
      header: 'User',
      render: (u) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-white">{u.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => (
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {u.role}
        </span>
      ),
    },
    {
      key: 'department',
      header: 'Department & Info',
      render: (u) => (
        <div className="text-xs">
          <p className="font-medium text-slate-700 dark:text-slate-200">
            {u.department ? `${u.department.code} — ${u.department.name}` : 'Unassigned'}
          </p>
          <p className="text-slate-500 dark:text-slate-400">
            {u.role === 'STUDENT'
              ? [
                  u.enrollmentNumber || u.rollNumber,
                  u.semester ? `Sem ${u.semester}` : null,
                  u.section ? `Sec ${u.section}` : null,
                ]
                  .filter(Boolean)
                  .join(' • ') || 'Student'
              : [u.designation, u.employeeId].filter(Boolean).join(' • ') || u.role}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            u.isActive
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
          }`}
        >
          {u.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (u) => {
        const isSelf = currentUser?.id === u.id;
        return (
          <div className="flex flex-wrap justify-end gap-1.5">
            <button
              type="button"
              onClick={() => openEditModal(u)}
              title="Edit user"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={isSelf}
              onClick={() => {
                setRoleError(null);
                setNextRole(u.role);
                setRoleTarget(u);
              }}
              title={isSelf ? 'Cannot change your own role' : 'Change role'}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Shield className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setResetError(null);
                setResetPassword('');
                setResetTarget(u);
              }}
              title="Reset password"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={isSelf && u.isActive}
              onClick={() => {
                setStatusError(null);
                setStatusTarget(u);
              }}
              title={u.isActive ? 'Deactivate user' : 'Activate user'}
              className={`rounded-lg border p-1.5 disabled:opacity-40 ${
                u.isActive
                  ? 'border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40'
                  : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-950/40'
              }`}
            >
              {u.isActive ? (
                <UserX className="h-3.5 w-3.5" />
              ) : (
                <UserCheck className="h-3.5 w-3.5" />
              )}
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
        data={usersQuery.data?.items ?? []}
        rowKey={(u) => u.id}
        isLoading={usersQuery.isLoading}
        emptyMessage="No users match the selected filters."
        pagination={
          usersQuery.data
            ? {
                page: usersQuery.data.pagination.page,
                totalPages: usersQuery.data.pagination.totalPages,
                total: usersQuery.data.pagination.total,
                onPageChange: setPage,
              }
            : undefined
        }
        toolbar={
          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name, email, roll, employee ID..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCsvError(null);
                    setCsvResult(null);
                    setCsvModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Upload className="h-4 w-4" />
                  Bulk CSV Import
                </button>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  New User
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value as UserRole | '');
                  setPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">All Roles</option>
                <option value="STUDENT">Students</option>
                <option value="TEACHER">Teachers</option>
                <option value="ADMIN">Admins</option>
              </select>

              <select
                value={deptFilter}
                onChange={(e) => {
                  setDeptFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">All Departments</option>
                {(departmentsQuery.data ?? []).map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.code} — {dept.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'true' | 'false' | '');
                  setPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">All Statuses</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>
            </div>
          </div>
        }
      />

      {/* Create / Edit User Modal */}
      <FormModal
        open={userModalOpen}
        title={editingUser ? `Edit ${editingUser.name}` : 'Create User Account'}
        maxWidthClass="max-w-2xl"
        errorMessage={userFormError}
        onClose={() => setUserModalOpen(false)}
      >
        <form onSubmit={handleUserSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Full Name
            </span>
            <input
              required
              minLength={2}
              value={formState.name}
              onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Email
            </span>
            <input
              type="email"
              required
              value={formState.email}
              onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          {!editingUser && (
            <label>
              <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Initial Password
              </span>
              <input
                type="password"
                required
                minLength={8}
                value={formState.password}
                onChange={(e) => setFormState((s) => ({ ...s, password: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
          )}

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Role
            </span>
            <select
              value={formState.role}
              onChange={(e) => setFormState((s) => ({ ...s, role: e.target.value as UserRole }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="STUDENT">STUDENT</option>
              <option value="TEACHER">TEACHER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Department
            </span>
            <select
              value={formState.departmentId}
              onChange={(e) => setFormState((s) => ({ ...s, departmentId: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">Unassigned</option>
              {(departmentsQuery.data ?? []).map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.code} — {dept.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Phone
            </span>
            <input
              value={formState.phone}
              onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          {formState.role === 'STUDENT' ? (
            <>
              <label>
                <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Enrollment Number
                </span>
                <input
                  value={formState.enrollmentNumber}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, enrollmentNumber: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <label>
                <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Roll Number
                </span>
                <input
                  value={formState.rollNumber}
                  onChange={(e) => setFormState((s) => ({ ...s, rollNumber: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <label>
                <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Year / Semester / Section
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min={1}
                    max={8}
                    placeholder="Year"
                    value={formState.year}
                    onChange={(e) => setFormState((s) => ({ ...s, year: e.target.value }))}
                    className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="number"
                    min={1}
                    max={12}
                    placeholder="Sem"
                    value={formState.semester}
                    onChange={(e) => setFormState((s) => ({ ...s, semester: e.target.value }))}
                    className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    placeholder="Sec"
                    maxLength={10}
                    value={formState.section}
                    onChange={(e) => setFormState((s) => ({ ...s, section: e.target.value }))}
                    className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </label>
            </>
          ) : (
            <>
              <label>
                <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Designation
                </span>
                <input
                  value={formState.designation}
                  onChange={(e) => setFormState((s) => ({ ...s, designation: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <label>
                <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Employee ID
                </span>
                <input
                  value={formState.employeeId}
                  onChange={(e) => setFormState((s) => ({ ...s, employeeId: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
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
                : editingUser
                  ? 'Save Changes'
                  : 'Create User'}
            </button>
          </div>
        </form>
      </FormModal>

      {/* Activate / Deactivate Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={
          statusTarget?.isActive
            ? `Deactivate ${statusTarget.name}?`
            : `Activate ${statusTarget?.name ?? 'user'}?`
        }
        description={
          statusTarget?.isActive
            ? 'Deactivated users cannot sign in and their existing sessions are invalidated.'
            : 'This restores account access for the user.'
        }
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        isLoading={statusMutation.isPending}
        errorMessage={statusError}
        onConfirm={() =>
          statusTarget &&
          statusMutation.mutate({ id: statusTarget.id, isActive: !statusTarget.isActive })
        }
        onCancel={() => {
          setStatusTarget(null);
          setStatusError(null);
        }}
      />

      {/* Change Role Modal */}
      <FormModal
        open={Boolean(roleTarget)}
        title={`Change Role — ${roleTarget?.name ?? ''}`}
        errorMessage={roleError}
        onClose={() => setRoleTarget(null)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (roleTarget) roleMutation.mutate({ id: roleTarget.id, role: nextRole });
          }}
          className="space-y-4"
        >
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              New Role
            </span>
            <select
              value={nextRole}
              onChange={(e) => setNextRole(e.target.value as UserRole)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="STUDENT">STUDENT</option>
              <option value="TEACHER">TEACHER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRoleTarget(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={roleMutation.isPending}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {roleMutation.isPending ? 'Updating...' : 'Update Role'}
            </button>
          </div>
        </form>
      </FormModal>

      {/* Reset Password Modal */}
      <FormModal
        open={Boolean(resetTarget)}
        title={`Reset Password — ${resetTarget?.name ?? ''}`}
        subtitle="Existing sessions for this user will be revoked."
        errorMessage={resetError}
        onClose={() => setResetTarget(null)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (resetTarget) {
              resetPwdMutation.mutate({ id: resetTarget.id, newPassword: resetPassword });
            }
          }}
          className="space-y-4"
        >
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              New Password (min 8 chars)
            </span>
            <input
              type="password"
              required
              minLength={8}
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={resetPwdMutation.isPending}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {resetPwdMutation.isPending ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </FormModal>

      {/* Bulk CSV Import Modal */}
      <FormModal
        open={csvModalOpen}
        title="Bulk CSV User Import"
        subtitle="Upload or paste CSV rows with name, email, role, departmentCode, etc."
        maxWidthClass="max-w-2xl"
        errorMessage={csvError}
        onClose={() => setCsvModalOpen(false)}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              <Upload className="h-3.5 w-3.5" />
              Choose .csv file
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileUpload}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={downloadSampleCsv}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Download sample CSV template
            </button>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Default Password (used for rows without a password column)
            </span>
            <input
              type="password"
              minLength={8}
              value={csvDefaultPassword}
              onChange={(e) => setCsvDefaultPassword(e.target.value)}
              placeholder="Optional if CSV includes a password column"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              CSV Content
            </span>
            <textarea
              rows={7}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={SAMPLE_CSV}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCsvModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Close
            </button>
            <button
              type="button"
              disabled={!csvText.trim() || csvMutation.isPending}
              onClick={() => {
                setCsvError(null);
                csvMutation.mutate({
                  csv: csvText,
                  ...(csvDefaultPassword ? { defaultPassword: csvDefaultPassword } : {}),
                });
              }}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {csvMutation.isPending ? 'Importing...' : 'Run CSV Import'}
            </button>
          </div>

          {csvResult && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
              <div className="flex flex-wrap gap-3 text-xs font-semibold">
                <span className="text-slate-700 dark:text-slate-200">
                  Total: {csvResult.totalRows}
                </span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  Created: {csvResult.createdCount}
                </span>
                <span className="text-rose-600 dark:text-rose-400">
                  Failed: {csvResult.failedCount}
                </span>
              </div>

              {csvResult.errors.length > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-lg border border-rose-200 bg-white dark:border-rose-900 dark:bg-slate-900">
                  <table className="min-w-full text-left text-xs">
                    <thead className="bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Email</th>
                        <th className="px-3 py-2">Error</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {csvResult.errors.map((err, idx) => (
                        <tr key={`${err.row}-${idx}`}>
                          <td className="px-3 py-1.5 font-mono">{err.row}</td>
                          <td className="px-3 py-1.5">{err.email ?? '—'}</td>
                          <td className="px-3 py-1.5 text-rose-600 dark:text-rose-400">
                            {err.message}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </FormModal>
    </div>
  );
}
