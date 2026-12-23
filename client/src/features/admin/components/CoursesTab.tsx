import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Search, Trash2, UserPlus, Users } from 'lucide-react';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import DataTable, { type DataTableColumn } from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import { extractApiErrorMessage } from '../../../lib/api';
import {
  bulkEnrollStudents,
  createAdminCourse,
  deleteAdminCourse,
  enrollSingleStudent,
  fetchAdminCourses,
  fetchAdminDepartments,
  fetchAdminUsers,
  fetchCourseEnrollments,
  unenrollStudent,
  updateAdminCourse,
  type AdminCourse,
} from '../api';

export default function CoursesTab() {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');

  // Course form modal
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<AdminCourse | null>(null);
  const [courseError, setCourseError] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    code: '',
    name: '',
    credits: 3,
    departmentId: '',
    semester: 5,
    teacherId: '',
  });

  // Delete course dialog
  const [deletingCourse, setDeletingCourse] = useState<AdminCourse | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Enrollment modal
  const [enrollmentCourse, setEnrollmentCourse] = useState<AdminCourse | null>(null);
  const [singleStudentId, setSingleStudentId] = useState('');
  const [bulkSelectedIds, setBulkSelectedIds] = useState<string[]>([]);
  const [enrollFeedback, setEnrollFeedback] = useState<string | null>(null);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  const departmentsQuery = useQuery({
    queryKey: ['admin', 'departments'],
    queryFn: fetchAdminDepartments,
  });

  const teachersQuery = useQuery({
    queryKey: ['admin', 'users', 'teachers-list'],
    queryFn: () => fetchAdminUsers({ page: 1, limit: 100, role: 'TEACHER', isActive: 'true' }),
  });

  const studentsQuery = useQuery({
    queryKey: ['admin', 'users', 'students-list'],
    queryFn: () => fetchAdminUsers({ page: 1, limit: 100, role: 'STUDENT', isActive: 'true' }),
    enabled: Boolean(enrollmentCourse),
  });

  const coursesQuery = useQuery({
    queryKey: ['admin', 'courses', { page, search, deptFilter, semesterFilter }],
    queryFn: () =>
      fetchAdminCourses({
        page,
        limit: 10,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(deptFilter ? { departmentId: deptFilter } : {}),
        ...(semesterFilter ? { semester: Number(semesterFilter) } : {}),
      }),
  });

  const courseEnrollmentsQuery = useQuery({
    queryKey: ['admin', 'course-enrollments', enrollmentCourse?.id],
    queryFn: () => fetchCourseEnrollments(enrollmentCourse!.id),
    enabled: Boolean(enrollmentCourse),
  });

  const invalidateCourses = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'departments'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'course-enrollments'] });
  };

  const createMutation = useMutation({
    mutationFn: createAdminCourse,
    onSuccess: () => {
      setCourseModalOpen(false);
      setCourseError(null);
      invalidateCourses();
    },
    onError: (err) => setCourseError(extractApiErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        code: string;
        name: string;
        credits: number;
        departmentId: string;
        semester: number;
        teacherId: string | null;
      };
    }) => updateAdminCourse(id, payload),
    onSuccess: () => {
      setCourseModalOpen(false);
      setEditingCourse(null);
      setCourseError(null);
      invalidateCourses();
    },
    onError: (err) => setCourseError(extractApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAdminCourse,
    onSuccess: () => {
      setDeletingCourse(null);
      setDeleteError(null);
      invalidateCourses();
    },
    onError: (err) => setDeleteError(extractApiErrorMessage(err)),
  });

  const singleEnrollMutation = useMutation({
    mutationFn: enrollSingleStudent,
    onSuccess: () => {
      setEnrollError(null);
      setEnrollFeedback('Student enrolled successfully.');
      setSingleStudentId('');
      invalidateCourses();
    },
    onError: (err) => {
      setEnrollFeedback(null);
      setEnrollError(extractApiErrorMessage(err));
    },
  });

  const bulkEnrollMutation = useMutation({
    mutationFn: bulkEnrollStudents,
    onSuccess: (res) => {
      setEnrollError(null);
      setEnrollFeedback(
        `Bulk enrolled ${res.enrolledCount} student(s) (${res.skippedCount} already enrolled).`,
      );
      setBulkSelectedIds([]);
      invalidateCourses();
    },
    onError: (err) => {
      setEnrollFeedback(null);
      setEnrollError(extractApiErrorMessage(err));
    },
  });

  const unenrollMutation = useMutation({
    mutationFn: unenrollStudent,
    onSuccess: () => {
      setEnrollError(null);
      invalidateCourses();
    },
    onError: (err) => setEnrollError(extractApiErrorMessage(err)),
  });

  const openCreateModal = () => {
    setEditingCourse(null);
    setCourseError(null);
    setFormState({
      code: '',
      name: '',
      credits: 3,
      departmentId: departmentsQuery.data?.[0]?.id ?? '',
      semester: 5,
      teacherId: '',
    });
    setCourseModalOpen(true);
  };

  const openEditModal = (course: AdminCourse) => {
    setEditingCourse(course);
    setCourseError(null);
    setFormState({
      code: course.code,
      name: course.name,
      credits: course.credits,
      departmentId: course.departmentId,
      semester: course.semester,
      teacherId: course.teacherId ?? '',
    });
    setCourseModalOpen(true);
  };

  const handleCourseSubmit = (e: FormEvent) => {
    e.preventDefault();
    setCourseError(null);
    const payload = {
      code: formState.code.trim().toUpperCase(),
      name: formState.name.trim(),
      credits: Number(formState.credits),
      departmentId: formState.departmentId,
      semester: Number(formState.semester),
      teacherId: formState.teacherId || null,
    };

    if (editingCourse) {
      updateMutation.mutate({ id: editingCourse.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const enrolledStudentIdSet = new Set(
    (courseEnrollmentsQuery.data?.enrollments ?? []).map((e) => e.studentId),
  );
  const availableStudents = (studentsQuery.data?.items ?? []).filter(
    (s) => !enrolledStudentIdSet.has(s.id),
  );

  const toggleBulkStudent = (id: string) => {
    setBulkSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const columns: DataTableColumn<AdminCourse>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (c) => (
        <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          {c.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Course',
      render: (c) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-white">{c.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {c.department.code} • Sem {c.semester} • {c.credits} credits
          </p>
        </div>
      ),
    },
    {
      key: 'teacher',
      header: 'Teacher',
      render: (c) =>
        c.teacher ? (
          <span className="text-sm">{c.teacher.name}</span>
        ) : (
          <span className="text-xs text-slate-400">Unassigned</span>
        ),
    },
    {
      key: 'enrollments',
      header: 'Enrolled',
      render: (c) => (
        <button
          type="button"
          onClick={() => {
            setEnrollFeedback(null);
            setEnrollError(null);
            setBulkSelectedIds([]);
            setSingleStudentId('');
            setEnrollmentCourse(c);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300"
        >
          <Users className="h-3.5 w-3.5" />
          {c._count.enrollments} students
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (c) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => openEditModal(c)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setDeletingCourse(c);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        columns={columns}
        data={coursesQuery.data?.items ?? []}
        rowKey={(c) => c.id}
        isLoading={coursesQuery.isLoading}
        emptyMessage="No courses match the selected filters."
        pagination={
          coursesQuery.data
            ? {
                page: coursesQuery.data.pagination.page,
                totalPages: coursesQuery.data.pagination.totalPages,
                total: coursesQuery.data.pagination.total,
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
                  placeholder="Search course code or name..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                New Course
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={deptFilter}
                onChange={(e) => {
                  setDeptFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">All Departments</option>
                {(departmentsQuery.data ?? []).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min={1}
                max={12}
                value={semesterFilter}
                onChange={(e) => {
                  setSemesterFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by semester (1-12)..."
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
        }
      />

      {/* Course Create / Edit Modal */}
      <FormModal
        open={courseModalOpen}
        title={editingCourse ? `Edit ${editingCourse.code}` : 'Create Course'}
        errorMessage={courseError}
        onClose={() => setCourseModalOpen(false)}
      >
        <form onSubmit={handleCourseSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Course Code
            </span>
            <input
              required
              minLength={2}
              maxLength={20}
              value={formState.code}
              onChange={(e) => setFormState((s) => ({ ...s, code: e.target.value }))}
              placeholder="CS504"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Credits
            </span>
            <input
              required
              type="number"
              min={1}
              max={12}
              value={formState.credits}
              onChange={(e) => setFormState((s) => ({ ...s, credits: Number(e.target.value) }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <label className="sm:col-span-2">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Course Name
            </span>
            <input
              required
              minLength={2}
              maxLength={140}
              value={formState.name}
              onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
              placeholder="Distributed Systems"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Department
            </span>
            <select
              required
              value={formState.departmentId}
              onChange={(e) => setFormState((s) => ({ ...s, departmentId: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {(departmentsQuery.data ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Semester
            </span>
            <input
              required
              type="number"
              min={1}
              max={12}
              value={formState.semester}
              onChange={(e) => setFormState((s) => ({ ...s, semester: Number(e.target.value) }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <label className="sm:col-span-2">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Assigned Teacher
            </span>
            <select
              value={formState.teacherId}
              onChange={(e) => setFormState((s) => ({ ...s, teacherId: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">Unassigned</option>
              {(teachersQuery.data?.items ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.email})
                </option>
              ))}
            </select>
          </label>

          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setCourseModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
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
                : editingCourse
                  ? 'Save Changes'
                  : 'Create Course'}
            </button>
          </div>
        </form>
      </FormModal>

      {/* Delete Course Dialog */}
      <ConfirmDialog
        open={Boolean(deletingCourse)}
        title={`Delete ${deletingCourse?.code ?? 'course'}?`}
        description="This removes the course along with its enrollments and timetable entries."
        confirmLabel="Delete Course"
        isLoading={deleteMutation.isPending}
        errorMessage={deleteError}
        onConfirm={() => deletingCourse && deleteMutation.mutate(deletingCourse.id)}
        onCancel={() => {
          setDeletingCourse(null);
          setDeleteError(null);
        }}
      />

      {/* Manage Course Enrollments Modal */}
      <FormModal
        open={Boolean(enrollmentCourse)}
        title={`Enrollments — ${enrollmentCourse?.code ?? ''} ${enrollmentCourse?.name ?? ''}`}
        subtitle="Enroll students individually or in bulk, or remove existing enrollments."
        maxWidthClass="max-w-2xl"
        errorMessage={enrollError}
        onClose={() => setEnrollmentCourse(null)}
      >
        <div className="space-y-5">
          {enrollFeedback && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              {enrollFeedback}
            </div>
          )}

          {/* Single student enroll */}
          <div className="space-y-2 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Single Student Enrollment
            </h3>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                value={singleStudentId}
                onChange={(e) => setSingleStudentId(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">Select a student...</option>
                {availableStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.enrollmentNumber || s.rollNumber || s.email})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!singleStudentId || singleEnrollMutation.isPending}
                onClick={() =>
                  enrollmentCourse &&
                  singleStudentId &&
                  singleEnrollMutation.mutate({
                    courseId: enrollmentCourse.id,
                    studentId: singleStudentId,
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" />
                Enroll
              </button>
            </div>
          </div>

          {/* Bulk student enroll */}
          <div className="space-y-2 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Bulk Enrollment ({bulkSelectedIds.length} selected)
              </h3>
              <button
                type="button"
                disabled={bulkSelectedIds.length === 0 || bulkEnrollMutation.isPending}
                onClick={() =>
                  enrollmentCourse &&
                  bulkEnrollMutation.mutate({
                    courseId: enrollmentCourse.id,
                    studentIds: bulkSelectedIds,
                  })
                }
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {bulkEnrollMutation.isPending ? 'Enrolling...' : 'Enroll Selected'}
              </button>
            </div>

            {availableStudents.length === 0 ? (
              <p className="text-xs text-slate-500">All active students are already enrolled.</p>
            ) : (
              <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
                {availableStudents.map((s) => (
                  <label
                    key={s.id}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={bulkSelectedIds.includes(s.id)}
                        onChange={() => toggleBulkStudent(s.id)}
                        className="rounded border-slate-300"
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {s.name}
                      </span>
                    </span>
                    <span className="text-slate-500">
                      {s.department?.code ?? '—'} • {s.enrollmentNumber || s.rollNumber || s.email}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Current roster */}
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Currently Enrolled ({courseEnrollmentsQuery.data?.enrollments.length ?? 0})
            </h3>
            {courseEnrollmentsQuery.isLoading ? (
              <p className="text-xs text-slate-500">Loading enrollments...</p>
            ) : (courseEnrollmentsQuery.data?.enrollments.length ?? 0) === 0 ? (
              <p className="text-xs text-slate-500">No students enrolled yet.</p>
            ) : (
              <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {courseEnrollmentsQuery.data!.enrollments.map((enr) => (
                  <div
                    key={enr.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">
                        {enr.student.name}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {enr.student.enrollmentNumber ||
                          enr.student.rollNumber ||
                          enr.student.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={unenrollMutation.isPending}
                      onClick={() => unenrollMutation.mutate(enr.id)}
                      className="rounded-lg border border-rose-200 px-2.5 py-1 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </FormModal>
    </div>
  );
}
