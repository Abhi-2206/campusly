import { api, type ApiResponse } from '../../lib/api';

export type DayOfWeek =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

export type TodayClassStatus = 'completed' | 'current' | 'next' | 'upcoming';

export interface TimetableEntry {
  id: string;
  courseId: string;
  teacherId: string;
  departmentId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  room: string;
  semester: number;
  section: string;
  status?: TodayClassStatus;
  course: { id: string; code: string; name: string; credits: number };
  teacher: { id: string; name: string; email: string };
  department: { id: string; code: string; name: string };
}

export interface TodayTimetableResponse {
  dayOfWeek: DayOfWeek;
  currentTime: string;
  entries: Array<TimetableEntry & { status: TodayClassStatus }>;
  currentClass: TimetableEntry | null;
  nextClass: TimetableEntry | null;
}

export interface TimetableMeta {
  departments: Array<{ id: string; code: string; name: string }>;
  courses: Array<{
    id: string;
    code: string;
    name: string;
    departmentId: string;
    semester: number;
    teacherId: string | null;
  }>;
  teachers: Array<{ id: string; name: string; email: string; role: string }>;
}

export interface TimetableFilters {
  dayOfWeek?: DayOfWeek;
  courseId?: string;
  teacherId?: string;
}

export interface TimetableMutationPayload {
  courseId: string;
  teacherId: string;
  departmentId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  room: string;
  semester: number;
  section: string;
}

export async function fetchTimetable(filters: TimetableFilters = {}): Promise<TimetableEntry[]> {
  const { data } = await api.get<ApiResponse<TimetableEntry[]>>('/timetable', { params: filters });
  return data.data;
}

export async function fetchTodayTimetable(): Promise<TodayTimetableResponse> {
  const { data } = await api.get<ApiResponse<TodayTimetableResponse>>('/timetable/today');
  return data.data;
}

export async function fetchTimetableMeta(): Promise<TimetableMeta> {
  const { data } = await api.get<ApiResponse<TimetableMeta>>('/timetable/meta');
  return data.data;
}

export async function createTimetableEntry(
  payload: TimetableMutationPayload,
): Promise<TimetableEntry> {
  const { data } = await api.post<ApiResponse<TimetableEntry>>('/timetable', payload);
  return data.data;
}

export async function updateTimetableEntry(
  id: string,
  payload: Partial<TimetableMutationPayload>,
): Promise<TimetableEntry> {
  const { data } = await api.patch<ApiResponse<TimetableEntry>>(`/timetable/${id}`, payload);
  return data.data;
}

export async function deleteTimetableEntry(id: string): Promise<{ id: string }> {
  const { data } = await api.delete<ApiResponse<{ id: string }>>(`/timetable/${id}`);
  return data.data;
}
