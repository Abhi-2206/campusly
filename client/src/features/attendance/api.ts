import { api, type ApiResponse } from '../../lib/api';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface AttendanceSessionSummary {
  id: string;
  courseId: string;
  code?: string;
  codeExpiresAt: string;
  isActive: boolean;
  startedAt: string;
  closedAt: string | null;
  geoRequired: boolean;
  qrCodeDataUrl?: string | null;
  course: { id: string; code: string; name: string };
  teacher: { id: string; name: string };
  _count?: { records: number };
}

export interface AttendanceRecordItem {
  id: string;
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  checkedInAt: string;
  distanceMeters: number | null;
  markedManually: boolean;
  note: string | null;
  student: { id: string; name: string; email: string; rollNumber: string | null };
}

export interface AttendanceSessionDetail extends AttendanceSessionSummary {
  enrolledCount: number;
  course: {
    id: string;
    code: string;
    name: string;
    enrollments: Array<{
      student: { id: string; name: string; email: string; rollNumber: string | null };
    }>;
  };
  records: AttendanceRecordItem[];
}

export interface StudentCourseAttendanceSummary {
  courseId: string;
  courseCode: string;
  courseName: string;
  totalSessions: number;
  presentCount: number;
  lateCount: number;
  excusedCount: number;
  absentCount: number;
  attendedCount: number;
  percentage: number;
  lowAttendanceWarning: boolean;
}

export interface StudentAttendanceSummaryResponse {
  courses: StudentCourseAttendanceSummary[];
  history: Array<{
    id: string;
    status: AttendanceStatus;
    checkedInAt: string;
    markedManually: boolean;
    session: {
      id: string;
      startedAt: string;
      course: { id: string; code: string; name: string };
    };
  }>;
}

export interface AttendanceReportRow {
  courseId: string;
  courseCode: string;
  courseName: string;
  studentId: string;
  studentName: string;
  rollNumber: string | null;
  email: string;
  totalSessions: number;
  attendedCount: number;
  presentCount: number;
  lateCount: number;
  excusedCount: number;
  absentCount: number;
  percentage: number;
  lowAttendanceWarning: boolean;
}

export interface AttendanceReportResponse {
  generatedAt: string;
  totalCourses: number;
  rows: AttendanceReportRow[];
}

export async function startAttendanceSession(payload: {
  courseId: string;
  ttlSeconds?: number;
  geoRequired?: boolean;
  campusLat?: number;
  campusLng?: number;
  radiusMeters?: number;
}): Promise<AttendanceSessionSummary> {
  const { data } = await api.post<ApiResponse<AttendanceSessionSummary>>(
    '/attendance/sessions',
    payload,
  );
  return data.data;
}

export async function fetchAttendanceSessions(
  activeOnly = false,
): Promise<AttendanceSessionSummary[]> {
  const { data } = await api.get<ApiResponse<AttendanceSessionSummary[]>>('/attendance/sessions', {
    params: { activeOnly: activeOnly ? 'true' : 'false' },
  });
  return data.data;
}

export async function fetchAttendanceSessionDetail(id: string): Promise<AttendanceSessionDetail> {
  const { data } = await api.get<ApiResponse<AttendanceSessionDetail>>(
    `/attendance/sessions/${id}`,
  );
  return data.data;
}

export async function refreshAttendanceCode(id: string): Promise<AttendanceSessionSummary> {
  const { data } = await api.post<ApiResponse<AttendanceSessionSummary>>(
    `/attendance/sessions/${id}/refresh-code`,
  );
  return data.data;
}

export async function manualMarkStudent(
  sessionId: string,
  payload: { studentId: string; status: AttendanceStatus; note?: string },
): Promise<AttendanceRecordItem> {
  const { data } = await api.put<ApiResponse<AttendanceRecordItem>>(
    `/attendance/sessions/${sessionId}/records`,
    payload,
  );
  return data.data;
}

export async function closeAttendanceSession(id: string): Promise<AttendanceSessionSummary> {
  const { data } = await api.post<ApiResponse<AttendanceSessionSummary>>(
    `/attendance/sessions/${id}/close`,
  );
  return data.data;
}

export async function checkInWithCode(payload: {
  code: string;
  latitude?: number;
  longitude?: number;
}) {
  const { data } = await api.post<
    ApiResponse<{ record: AttendanceRecordItem; course: { code: string; name: string } }>
  >('/attendance/check-in', payload);
  return data.data;
}

export async function fetchMyAttendanceSummary(): Promise<StudentAttendanceSummaryResponse> {
  const { data } =
    await api.get<ApiResponse<StudentAttendanceSummaryResponse>>('/attendance/my-summary');
  return data.data;
}

export async function fetchAttendanceReport(params: {
  courseId?: string;
  startDate?: string;
  endDate?: string;
}): Promise<AttendanceReportResponse> {
  const { data } = await api.get<ApiResponse<AttendanceReportResponse>>('/attendance/reports', {
    params,
  });
  return data.data;
}

export async function downloadAttendanceReportCsv(params: {
  courseId?: string;
  startDate?: string;
  endDate?: string;
}): Promise<void> {
  const response = await api.get('/attendance/reports/export', {
    params,
    responseType: 'blob',
  });
  const url = URL.createObjectURL(response.data as Blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'campusly-attendance-report.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
