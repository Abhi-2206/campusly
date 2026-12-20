import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Download,
  MapPin,
  Play,
  RefreshCw,
  Square,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { extractApiErrorMessage } from '../../lib/api';
import { createAttendanceSocket } from '../../lib/socket';
import { fetchTimetableMeta } from '../timetable/api';
import {
  checkInWithCode,
  closeAttendanceSession,
  downloadAttendanceReportCsv,
  fetchAttendanceReport,
  fetchAttendanceSessionDetail,
  fetchAttendanceSessions,
  fetchMyAttendanceSummary,
  manualMarkStudent,
  refreshAttendanceCode,
  startAttendanceSession,
  type AttendanceStatus,
} from './api';
import QrScannerModal from './components/QrScannerModal';

function formatCountdown(expiresAt: string | undefined): string {
  if (!expiresAt) return '--:--';
  const remaining = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function AttendancePage() {
  const { user } = useAuth();
  const isStaff = user?.role === 'TEACHER' || user?.role === 'ADMIN';

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
          <ClipboardCheck className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          Attendance
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isStaff
            ? 'Start live QR sessions, monitor real-time check-ins, and export course-wise reports.'
            : 'Check in using QR or code, track course percentages, and watch for <75% warnings.'}
        </p>
      </div>

      {isStaff ? <StaffAttendanceView /> : <StudentAttendanceView />}
    </div>
  );
}

function StudentAttendanceView() {
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [useLocation, setUseLocation] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const summaryQuery = useQuery({
    queryKey: ['attendance', 'my-summary'],
    queryFn: fetchMyAttendanceSummary,
  });

  const checkInMutation = useMutation({
    mutationFn: checkInWithCode,
    onSuccess: (res) => {
      setFeedback({
        type: 'success',
        message: `Checked in to ${res.course.code} — ${res.course.name}!`,
      });
      setCode('');
      void queryClient.invalidateQueries({ queryKey: ['attendance', 'my-summary'] });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err) });
    },
  });

  const submitCheckIn = (inputCode: string) => {
    setFeedback(null);
    const trimmed = inputCode.trim().toUpperCase();
    if (!trimmed) return;

    if (useLocation && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          checkInMutation.mutate({
            code: trimmed,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        () => {
          setFeedback({
            type: 'error',
            message: 'Unable to fetch GPS location. Allow location permission and try again.',
          });
        },
      );
      return;
    }

    checkInMutation.mutate({ code: trimmed });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Quick Check-In</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Enter 6-character code"
            maxLength={12}
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold tracking-widest uppercase dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Camera className="h-4 w-4" />
            Scan QR
          </button>
          <button
            type="button"
            disabled={checkInMutation.isPending || !code.trim()}
            onClick={() => submitCheckIn(code)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {checkInMutation.isPending ? 'Checking in...' : 'Check In'}
          </button>
        </div>

        <label className="mt-3 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <input
            type="checkbox"
            checked={useLocation}
            onChange={(e) => setUseLocation(e.target.checked)}
            className="rounded border-slate-300"
          />
          <MapPin className="h-3.5 w-3.5" />
          Share browser location (required when campus geofence is enabled)
        </label>

        {feedback && (
          <div
            className={`mt-4 rounded-xl px-4 py-2.5 text-sm ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
            }`}
          >
            {feedback.message}
          </div>
        )}
      </section>

      {summaryQuery.isLoading ? (
        <p className="text-sm text-slate-500">Loading attendance summary...</p>
      ) : summaryQuery.isError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {extractApiErrorMessage(summaryQuery.error, 'Failed to load attendance summary')}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {summaryQuery.data?.courses.map((course) => (
              <div
                key={course.courseId}
                className={`rounded-2xl border p-5 ${
                  course.lowAttendanceWarning
                    ? 'border-amber-300 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {course.courseCode}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {course.courseName}
                    </h3>
                  </div>
                  <span
                    className={`text-xl font-bold ${
                      course.lowAttendanceWarning
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {course.percentage}%
                  </span>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className={`h-full rounded-full ${
                      course.lowAttendanceWarning ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, course.percentage)}%` }}
                  />
                </div>

                <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                  {course.attendedCount}/{course.totalSessions} attended • {course.absentCount}{' '}
                  absent
                </p>

                {course.lowAttendanceWarning && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Below 75% minimum attendance threshold
                  </p>
                )}
              </div>
            ))}
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Attendance History
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Course</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {summaryQuery.data?.history.map((item) => (
                    <tr key={item.id}>
                      <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">
                        {item.session.course.code} — {item.session.course.name}
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        {new Date(item.checkedInAt).toLocaleString()}
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium dark:bg-slate-800">
                          {item.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        {item.markedManually ? 'Manual' : 'QR / Code'}
                      </td>
                    </tr>
                  ))}
                  {(summaryQuery.data?.history.length ?? 0) === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-slate-400">
                        No attendance records yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {scannerOpen && (
        <QrScannerModal
          onClose={() => setScannerOpen(false)}
          onScanCode={(scanned) => {
            setScannerOpen(false);
            setCode(scanned);
            submitCheckIn(scanned);
          }}
        />
      )}
    </div>
  );
}

function StaffAttendanceView() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'live' | 'reports'>('live');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [ttlSeconds, setTtlSeconds] = useState(120);
  const [geoRequired, setGeoRequired] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [countdownTick, setCountdownTick] = useState(0);
  const [reportCourseId, setReportCourseId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bannerError, setBannerError] = useState<string | null>(null);

  const metaQuery = useQuery({ queryKey: ['timetable', 'meta'], queryFn: fetchTimetableMeta });
  const sessionsQuery = useQuery({
    queryKey: ['attendance', 'sessions'],
    queryFn: () => fetchAttendanceSessions(false),
  });

  const detailQuery = useQuery({
    queryKey: ['attendance', 'session', activeSessionId],
    queryFn: () => fetchAttendanceSessionDetail(activeSessionId!),
    enabled: Boolean(activeSessionId),
  });

  const reportQuery = useQuery({
    queryKey: ['attendance', 'report', reportCourseId, startDate, endDate],
    queryFn: () =>
      fetchAttendanceReport({
        ...(reportCourseId ? { courseId: reportCourseId } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      }),
    enabled: tab === 'reports',
  });

  useEffect(() => {
    const id = window.setInterval(() => setCountdownTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!activeSessionId) return;
    const socket = createAttendanceSocket();
    socket.emit('attendance:join', activeSessionId);

    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: ['attendance', 'session', activeSessionId] });
      void queryClient.invalidateQueries({ queryKey: ['attendance', 'sessions'] });
    };

    socket.on('attendance:checked-in', refresh);
    socket.on('attendance:record-updated', refresh);
    socket.on('attendance:session-closed', refresh);
    socket.on('attendance:code-refreshed', refresh);

    return () => {
      socket.emit('attendance:leave', activeSessionId);
      socket.disconnect();
    };
  }, [activeSessionId, queryClient]);

  const startMutation = useMutation({
    mutationFn: startAttendanceSession,
    onSuccess: (sess) => {
      setBannerError(null);
      setActiveSessionId(sess.id);
      void queryClient.invalidateQueries({ queryKey: ['attendance', 'sessions'] });
    },
    onError: (err) => setBannerError(extractApiErrorMessage(err)),
  });

  const refreshMutation = useMutation({
    mutationFn: (id: string) => refreshAttendanceCode(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['attendance', 'session', activeSessionId] });
    },
  });

  const closeMutation = useMutation({
    mutationFn: (id: string) => closeAttendanceSession(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['attendance', 'session', activeSessionId] });
      void queryClient.invalidateQueries({ queryKey: ['attendance', 'sessions'] });
    },
  });

  const manualMarkMutation = useMutation({
    mutationFn: ({
      sessionId,
      studentId,
      status,
    }: {
      sessionId: string;
      studentId: string;
      status: AttendanceStatus;
    }) => manualMarkStudent(sessionId, { studentId, status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['attendance', 'session', activeSessionId] });
    },
  });

  const defaultCourseId = selectedCourseId || metaQuery.data?.courses[0]?.id || '';
  const activeDetail = detailQuery.data;

  // Keeps timer reactive each second
  void countdownTick;

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setTab('live')}
          className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
            tab === 'live' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Live Sessions
        </button>
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
            tab === 'reports' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Reports & CSV
        </button>
      </div>

      {bannerError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {bannerError}
        </div>
      )}

      {tab === 'live' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Start Session
              </h2>
              <div className="mt-4 space-y-3">
                <select
                  value={defaultCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {metaQuery.data?.courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {course.name}
                    </option>
                  ))}
                </select>

                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Code expiry (seconds)</span>
                  <input
                    type="number"
                    min={30}
                    max={3600}
                    value={ttlSeconds}
                    onChange={(e) => setTtlSeconds(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={geoRequired}
                    onChange={(e) => setGeoRequired(e.target.checked)}
                  />
                  Require campus geolocation check
                </label>

                <button
                  type="button"
                  disabled={!defaultCourseId || startMutation.isPending}
                  onClick={() =>
                    startMutation.mutate({
                      courseId: defaultCourseId,
                      ttlSeconds,
                      geoRequired,
                    })
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Play className="h-4 w-4" />
                  {startMutation.isPending ? 'Starting...' : 'Start Live Session'}
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
                Recent Sessions
              </h2>
              <div className="space-y-2">
                {sessionsQuery.data?.map((sess) => (
                  <button
                    key={sess.id}
                    type="button"
                    onClick={() => setActiveSessionId(sess.id)}
                    className={`w-full rounded-xl border p-3 text-left text-xs transition-colors ${
                      activeSessionId === sess.id
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {sess.course.code}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-medium ${
                          sess.isActive
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                        }`}
                      >
                        {sess.isActive ? 'Live' : 'Closed'}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-500">
                      {new Date(sess.startedAt).toLocaleString()} • {sess._count?.records ?? 0}{' '}
                      marked
                    </p>
                  </button>
                ))}
              </div>
            </section>
          </div>

          <div className="lg:col-span-2">
            {!activeDetail ? (
              <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-slate-300 text-sm text-slate-400 dark:border-slate-700">
                Select or start a session to monitor live attendance.
              </div>
            ) : (
              <div className="space-y-4">
                <section className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
                  {activeDetail.isActive && activeDetail.qrCodeDataUrl && (
                    <img
                      src={activeDetail.qrCodeDataUrl}
                      alt="Attendance QR Code"
                      className="h-44 w-44 rounded-xl border border-slate-200 bg-white p-2"
                    />
                  )}

                  <div className="flex-1 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                      {activeDetail.course.code} — {activeDetail.course.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-3xl font-bold tracking-widest text-slate-900 dark:text-white">
                        {activeDetail.code}
                      </span>
                      {activeDetail.isActive && (
                        <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          Expires in {formatCountdown(activeDetail.codeExpiresAt)}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-500">
                      {activeDetail.records.length} / {activeDetail.enrolledCount} students marked
                    </p>

                    {activeDetail.isActive && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => refreshMutation.mutate(activeDetail.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Refresh Code
                        </button>
                        <button
                          type="button"
                          onClick={() => closeMutation.mutate(activeDetail.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-700"
                        >
                          <Square className="h-3.5 w-3.5" />
                          Close Session
                        </button>
                      </div>
                    )}
                  </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Class Roster (Live Updates via Socket.IO)
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60">
                        <tr>
                          <th className="px-5 py-3">Student</th>
                          <th className="px-5 py-3">Roll No.</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3">Manual Override</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {activeDetail.course.enrollments.map(({ student }) => {
                          const record = activeDetail.records.find(
                            (r) => r.studentId === student.id,
                          );
                          return (
                            <tr key={student.id}>
                              <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">
                                {student.name}
                              </td>
                              <td className="px-5 py-3 text-slate-500">
                                {student.rollNumber ?? '—'}
                              </td>
                              <td className="px-5 py-3">
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium dark:bg-slate-800">
                                  {record?.status ?? 'UNMARKED'}
                                </span>
                              </td>
                              <td className="px-5 py-3">
                                <select
                                  value={record?.status ?? ''}
                                  onChange={(e) => {
                                    const next = e.target.value as AttendanceStatus;
                                    if (!next) return;
                                    manualMarkMutation.mutate({
                                      sessionId: activeDetail.id,
                                      studentId: student.id,
                                      status: next,
                                    });
                                  }}
                                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                                >
                                  <option value="">Mark...</option>
                                  <option value="PRESENT">PRESENT</option>
                                  <option value="LATE">LATE</option>
                                  <option value="EXCUSED">EXCUSED</option>
                                  <option value="ABSENT">ABSENT</option>
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-4">
            <select
              value={reportCourseId}
              onChange={(e) => setReportCourseId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">All Courses</option>
              {metaQuery.data?.courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code} — {course.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={() =>
                void downloadAttendanceReportCsv({
                  ...(reportCourseId ? { courseId: reportCourseId } : {}),
                  ...(startDate ? { startDate } : {}),
                  ...(endDate ? { endDate } : {}),
                })
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60">
                  <tr>
                    <th className="px-5 py-3">Course</th>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3">Attended / Total</th>
                    <th className="px-5 py-3">Percentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reportQuery.data?.rows.map((row) => (
                    <tr key={`${row.courseId}-${row.studentId}`}>
                      <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">
                        {row.courseCode}
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900 dark:text-white">
                          {row.studentName}
                        </p>
                        <p className="text-xs text-slate-500">{row.rollNumber ?? row.email}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                        {row.attendedCount} / {row.totalSessions}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            row.lowAttendanceWarning
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {row.percentage}%
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!reportQuery.isLoading && (reportQuery.data?.rows.length ?? 0) === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-slate-400">
                        No report rows found for selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
