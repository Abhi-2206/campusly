import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  DAYS_OF_WEEK,
  type DayOfWeek,
  type TimetableEntry,
  type TimetableMeta,
  type TimetableMutationPayload,
} from '../api';

interface TimetableEntryModalProps {
  meta: TimetableMeta;
  initial?: TimetableEntry | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (payload: TimetableMutationPayload) => void;
}

export default function TimetableEntryModal({
  meta,
  initial,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: TimetableEntryModalProps) {
  const [courseId, setCourseId] = useState(initial?.courseId ?? meta.courses[0]?.id ?? '');
  const [teacherId, setTeacherId] = useState(initial?.teacherId ?? meta.teachers[0]?.id ?? '');
  const [departmentId, setDepartmentId] = useState(
    initial?.departmentId ?? meta.departments[0]?.id ?? '',
  );
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(initial?.dayOfWeek ?? 'MONDAY');
  const [startTime, setStartTime] = useState(initial?.startTime ?? '09:00');
  const [endTime, setEndTime] = useState(initial?.endTime ?? '10:00');
  const [room, setRoom] = useState(initial?.room ?? '');
  const [semester, setSemester] = useState(initial?.semester ?? 5);
  const [section, setSection] = useState(initial?.section ?? 'A');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({
      courseId,
      teacherId,
      departmentId,
      dayOfWeek,
      startTime,
      endTime,
      room: room.trim(),
      semester: Number(semester),
      section: section.trim().toUpperCase(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {initial ? 'Edit Timetable Entry' : 'Add Timetable Entry'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Course
            </span>
            <select
              required
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {meta.courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code} — {course.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Teacher
            </span>
            <select
              required
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {meta.teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Department
            </span>
            <select
              required
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {meta.departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.code} — {dept.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Day
            </span>
            <select
              required
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {DAYS_OF_WEEK.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Room
            </span>
            <input
              required
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Block A - 301"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Start Time
            </span>
            <input
              required
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              End Time
            </span>
            <input
              required
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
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
              value={semester}
              onChange={(e) => setSemester(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Section
            </span>
            <input
              required
              maxLength={10}
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="A"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
            />
          </label>

          <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : initial ? 'Save Changes' : 'Create Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
