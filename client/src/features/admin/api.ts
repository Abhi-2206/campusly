import type { UserRole } from '../../context/AuthContext';
import { api, type ApiResponse } from '../../lib/api';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminDepartment {
  id: string;
  code: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  _count: {
    users: number;
    courses: number;
    timetableEntries: number;
  };
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  departmentId: string | null;
  semester: number | null;
  section: string | null;
  year: number | null;
  rollNumber: string | null;
  enrollmentNumber: string | null;
  designation: string | null;
  employeeId: string | null;
  phone: string | null;
  bio: string | null;
  avatarUrl: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  department: { id: string; code: string; name: string } | null;
}

export interface AdminCourse {
  id: string;
  code: string;
  name: string;
  credits: number;
  departmentId: string;
  semester: number;
  teacherId: string | null;
  createdAt: string;
  updatedAt: string;
  department: { id: string; code: string; name: string };
  teacher: { id: string; name: string; email: string } | null;
  _count: { enrollments: number };
}

export interface CourseEnrollmentItem {
  id: string;
  studentId: string;
  courseId: string;
  createdAt: string;
  student: {
    id: string;
    name: string;
    email: string;
    rollNumber: string | null;
    enrollmentNumber: string | null;
    semester: number | null;
    section: string | null;
    department: { id: string; code: string; name: string } | null;
  };
}

export interface AdminAuditLogItem {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

export interface AdminDashboardResponse {
  usersByRole: {
    STUDENT: number;
    TEACHER: number;
    ADMIN: number;
    total: number;
    active: number;
    inactive: number;
  };
  departmentsCount: number;
  coursesCount: number;
  enrollmentsCount: number;
  recentSignups: Array<{
    id: string;
    name: string;
    email: string;
    role: UserRole;
    isActive: boolean;
    createdAt: string;
    department: { id: string; code: string; name: string } | null;
  }>;
  recentAuditLogs: AdminAuditLogItem[];
}

export interface CsvImportResult {
  totalRows: number;
  createdCount: number;
  failedCount: number;
  created: Array<{ id: string; name: string; email: string; role: UserRole }>;
  errors: Array<{ row: number; email?: string; message: string }>;
}

export interface BulkEnrollmentResult {
  courseId: string;
  courseCode: string;
  enrolledCount: number;
  skippedCount: number;
  errors: Array<{ studentId: string; message: string }>;
}

export async function fetchAdminDashboard(): Promise<AdminDashboardResponse> {
  const { data } = await api.get<ApiResponse<AdminDashboardResponse>>('/admin/dashboard');
  return data.data;
}

export async function fetchAdminUsers(params: {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  departmentId?: string;
  isActive?: 'true' | 'false';
}): Promise<{ items: AdminUser[]; pagination: PaginationMeta }> {
  const { data } = await api.get<ApiResponse<{ items: AdminUser[]; pagination: PaginationMeta }>>(
    '/admin/users',
    { params },
  );
  return data.data;
}

export async function createAdminUser(payload: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  departmentId?: string | null;
  semester?: number | null;
  section?: string | null;
  year?: number | null;
  rollNumber?: string | null;
  enrollmentNumber?: string | null;
  designation?: string | null;
  employeeId?: string | null;
  phone?: string | null;
  isActive?: boolean;
}): Promise<AdminUser> {
  const { data } = await api.post<ApiResponse<AdminUser>>('/admin/users', payload);
  return data.data;
}

export async function updateAdminUser(
  id: string,
  payload: Record<string, unknown>,
): Promise<AdminUser> {
  const { data } = await api.patch<ApiResponse<AdminUser>>(`/admin/users/${id}`, payload);
  return data.data;
}

export async function setAdminUserStatus(id: string, isActive: boolean): Promise<AdminUser> {
  const { data } = await api.patch<ApiResponse<AdminUser>>(`/admin/users/${id}/status`, {
    isActive,
  });
  return data.data;
}

export async function changeAdminUserRole(id: string, role: UserRole): Promise<AdminUser> {
  const { data } = await api.patch<ApiResponse<AdminUser>>(`/admin/users/${id}/role`, { role });
  return data.data;
}

export async function resetAdminUserPassword(
  id: string,
  newPassword: string,
): Promise<{ id: string; passwordReset: boolean }> {
  const { data } = await api.post<ApiResponse<{ id: string; passwordReset: boolean }>>(
    `/admin/users/${id}/reset-password`,
    { newPassword },
  );
  return data.data;
}

export async function importAdminUsersCsv(payload: {
  csv: string;
  defaultPassword?: string;
}): Promise<CsvImportResult> {
  const { data } = await api.post<ApiResponse<CsvImportResult>>('/admin/users/import-csv', payload);
  return data.data;
}

export async function fetchAdminDepartments(): Promise<AdminDepartment[]> {
  const { data } = await api.get<ApiResponse<AdminDepartment[]>>('/admin/departments');
  return data.data;
}

export async function createAdminDepartment(payload: {
  code: string;
  name: string;
}): Promise<AdminDepartment> {
  const { data } = await api.post<ApiResponse<AdminDepartment>>('/admin/departments', payload);
  return data.data;
}

export async function updateAdminDepartment(
  id: string,
  payload: { code?: string; name?: string },
): Promise<AdminDepartment> {
  const { data } = await api.patch<ApiResponse<AdminDepartment>>(
    `/admin/departments/${id}`,
    payload,
  );
  return data.data;
}

export async function deleteAdminDepartment(id: string): Promise<{ id: string }> {
  const { data } = await api.delete<ApiResponse<{ id: string }>>(`/admin/departments/${id}`);
  return data.data;
}

export async function fetchAdminCourses(params: {
  page?: number;
  limit?: number;
  search?: string;
  departmentId?: string;
  semester?: number;
}): Promise<{ items: AdminCourse[]; pagination: PaginationMeta }> {
  const { data } = await api.get<ApiResponse<{ items: AdminCourse[]; pagination: PaginationMeta }>>(
    '/admin/courses',
    { params },
  );
  return data.data;
}

export async function createAdminCourse(payload: {
  code: string;
  name: string;
  credits: number;
  departmentId: string;
  semester: number;
  teacherId?: string | null;
}): Promise<AdminCourse> {
  const { data } = await api.post<ApiResponse<AdminCourse>>('/admin/courses', payload);
  return data.data;
}

export async function updateAdminCourse(
  id: string,
  payload: {
    code?: string;
    name?: string;
    credits?: number;
    departmentId?: string;
    semester?: number;
    teacherId?: string | null;
  },
): Promise<AdminCourse> {
  const { data } = await api.patch<ApiResponse<AdminCourse>>(`/admin/courses/${id}`, payload);
  return data.data;
}

export async function deleteAdminCourse(id: string): Promise<{ id: string }> {
  const { data } = await api.delete<ApiResponse<{ id: string }>>(`/admin/courses/${id}`);
  return data.data;
}

export async function fetchCourseEnrollments(courseId: string): Promise<{
  course: { id: string; code: string; name: string; semester: number; departmentId: string };
  enrollments: CourseEnrollmentItem[];
}> {
  const { data } = await api.get<
    ApiResponse<{
      course: { id: string; code: string; name: string; semester: number; departmentId: string };
      enrollments: CourseEnrollmentItem[];
    }>
  >(`/admin/courses/${courseId}/enrollments`);
  return data.data;
}

export async function enrollSingleStudent(payload: {
  studentId: string;
  courseId: string;
}): Promise<CourseEnrollmentItem> {
  const { data } = await api.post<ApiResponse<CourseEnrollmentItem>>('/admin/enrollments', payload);
  return data.data;
}

export async function bulkEnrollStudents(payload: {
  courseId: string;
  studentIds: string[];
}): Promise<BulkEnrollmentResult> {
  const { data } = await api.post<ApiResponse<BulkEnrollmentResult>>(
    '/admin/enrollments/bulk',
    payload,
  );
  return data.data;
}

export async function unenrollStudent(enrollmentId: string): Promise<{ id: string }> {
  const { data } = await api.delete<ApiResponse<{ id: string }>>(
    `/admin/enrollments/${enrollmentId}`,
  );
  return data.data;
}

export async function fetchAdminAuditLogs(params: {
  page?: number;
  limit?: number;
  action?: string;
  entityType?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}): Promise<{ items: AdminAuditLogItem[]; pagination: PaginationMeta }> {
  const { data } = await api.get<
    ApiResponse<{ items: AdminAuditLogItem[]; pagination: PaginationMeta }>
  >('/admin/audit-logs', { params });
  return data.data;
}
