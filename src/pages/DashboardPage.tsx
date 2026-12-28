import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  Database,
  FileText,
  GraduationCap,
  Megaphone,
  Users,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  Button,
  EmptyState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  StatusText,
  Toast,
} from '@/src/components/common/UI';
import { AttendanceChart, ClassPerformanceChart, FeeCollectionChart } from '@/src/components/dashboard/Charts';
import {
  fetchAnnouncements,
  fetchAssignments,
  fetchAttendance,
  fetchClasses,
  fetchCourses,
  fetchEvents,
  fetchExaminations,
  fetchPayments,
  fetchResults,
  fetchStudents,
  fetchSubmissions,
  fetchTeachers,
  fetchTimetables,
} from '@/src/services/db';
import { seedSchoolDemoData } from '@/src/services/seed';
import { formatDateShort, formatINR } from '@/src/utils/format';
import type {
  Announcement,
  Assignment,
  AttendanceRecord,
  Course,
  Examination,
  ExamResult,
  Payment,
  SchoolClass,
  SchoolEvent,
  Student,
  Submission,
  Teacher,
  TimetableSlot,
} from '@/src/types';

export function DashboardPage() {
  const { user, profile, activeRole, isActualAdmin } = useAuth();
  const isStaff = activeRole === 'ADMIN' || activeRole === 'TEACHER';

  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [exams, setExams] = useState<Examination[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);

  const loadData = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const uid = user.uid;
      const [
        stuRes,
        tchRes,
        clsRes,
        crsRes,
        asgRes,
        subRes,
        attRes,
        exmRes,
        resRes,
        payRes,
        annRes,
        evtRes,
        ttRes,
      ] = await Promise.all([
        fetchStudents(isStaff, uid, activeRole),
        activeRole === 'ADMIN' ? fetchTeachers() : Promise.resolve([]),
        fetchClasses(),
        fetchCourses(),
        fetchAssignments(isStaff),
        fetchSubmissions(isStaff, uid, activeRole),
        fetchAttendance(isStaff, uid, activeRole),
        fetchExaminations(isStaff),
        fetchResults(isStaff, uid, activeRole),
        activeRole === 'TEACHER' ? Promise.resolve([]) : fetchPayments(isActualAdmin && activeRole === 'ADMIN', uid, activeRole),
        fetchAnnouncements(isActualAdmin && activeRole === 'ADMIN', activeRole),
        fetchEvents(isActualAdmin && activeRole === 'ADMIN', activeRole),
        fetchTimetables(),
      ]);
      setStudents(stuRes);
      setTeachers(tchRes);
      setClasses(clsRes);
      setCourses(crsRes);
      setAssignments(asgRes);
      setSubmissions(subRes);
      setAttendance(attRes);
      setExams(exmRes);
      setResults(resRes);
      setPayments(payRes);
      setAnnouncements(annRes);
      setEvents(evtRes);
      setTimetable(ttRes);
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : 'Unable to load dashboard data.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [user?.uid, activeRole, isStaff, isActualAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSeed = async () => {
    if (!user?.uid) return;
    setSeeding(true);
    try {
      await seedSchoolDemoData(user.uid, profile?.name || user.displayName || 'Administrator');
      setToast({ msg: 'Sample CBSE/ICSE school dataset created successfully.', type: 'success' });
      await loadData();
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : 'Failed to initialize sample data.',
        type: 'error',
      });
    } finally {
      setSeeding(false);
    }
  };

  // Computed analytics strictly from live Firestore records
  const totalCollected = useMemo(() => payments.reduce((sum, p) => sum + (p.amountPaid || 0), 0), [payments]);
  const totalPending = useMemo(
    () => payments.reduce((sum, p) => sum + Math.max(0, (p.totalDue || 0) - (p.amountPaid || 0)), 0),
    [payments],
  );
  const avgAttendance = useMemo(() => {
    if (attendance.length > 0) {
      const present = attendance.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
      return Math.round((present / attendance.length) * 100);
    }
    if (students.length > 0) {
      const valid = students.filter((s) => typeof s.attendanceRate === 'number');
      if (valid.length > 0) {
        return Math.round(valid.reduce((sum, s) => sum + (s.attendanceRate || 0), 0) / valid.length);
      }
    }
    return 0;
  }, [attendance, students]);

  const avgExamScore = useMemo(() => {
    if (results.length > 0) {
      const pctSum = results.reduce((sum, r) => sum + (r.maxMarks > 0 ? (r.marksObtained / r.maxMarks) * 100 : 0), 0);
      return Math.round(pctSum / results.length);
    }
    if (students.length > 0) {
      const valid = students.filter((s) => typeof s.averageScore === 'number');
      if (valid.length > 0) {
        return Math.round(valid.reduce((sum, s) => sum + (s.averageScore || 0), 0) / valid.length);
      }
    }
    return 0;
  }, [results, students]);

  const classPerformanceData = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    for (const s of students) {
      if (typeof s.averageScore !== 'number') continue;
      const cur = map.get(s.className) || { total: 0, count: 0 };
      map.set(s.className, { total: cur.total + s.averageScore, count: cur.count + 1 });
    }
    return Array.from(map.entries()).map(([className, v]) => ({
      className: className.replace(' Science', ''),
      avgScore: Math.round(v.total / v.count),
    }));
  }, [students]);

  const feeChartData = useMemo(() => {
    const map = new Map<string, { collected: number; pending: number }>();
    for (const p of payments) {
      const cur = map.get(p.className) || { collected: 0, pending: 0 };
      map.set(p.className, {
        collected: cur.collected + (p.amountPaid || 0),
        pending: cur.pending + Math.max(0, (p.totalDue || 0) - (p.amountPaid || 0)),
      });
    }
    return Array.from(map.entries()).map(([label, v]) => ({
      label: label.replace(' Science', ''),
      ...v,
    }));
  }, [payments]);

  const attendanceChartData = useMemo(() => {
    const byDate = new Map<string, { present: number; total: number }>();
    for (const a of attendance) {
      const cur = byDate.get(a.date) || { present: 0, total: 0 };
      byDate.set(a.date, {
        present: cur.present + (a.status !== 'ABSENT' ? 1 : 0),
        total: cur.total + 1,
      });
    }
    if (byDate.size >= 2) {
      return Array.from(byDate.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, v]) => ({ label: formatDateShort(date).slice(0, 6), rate: Math.round((v.present / v.total) * 100) }));
    }
    // Single-day live breakdown grouped by class
    const byClass = new Map<string, { present: number; total: number }>();
    for (const a of attendance) {
      const cur = byClass.get(a.className) || { present: 0, total: 0 };
      byClass.set(a.className, {
        present: cur.present + (a.status !== 'ABSENT' ? 1 : 0),
        total: cur.total + 1,
      });
    }
    return Array.from(byClass.entries()).map(([cls, v]) => ({
      label: cls.replace(' Science', ''),
      rate: Math.round((v.present / v.total) * 100),
    }));
  }, [attendance]);

  const isEmptyDatabase =
    !loading &&
    isActualAdmin &&
    students.length === 0 &&
    classes.length === 0 &&
    courses.length === 0 &&
    teachers.length === 0;

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Loading Workspace..." description="Syncing live records from EDUVANTA Academy." />
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={
          activeRole === 'ADMIN'
            ? 'School Administration Overview'
            : activeRole === 'TEACHER'
              ? 'Faculty Workspace'
              : activeRole === 'STUDENT'
                ? `Welcome back, ${(profile?.name || user?.displayName || 'Student').split(' ')[0]}`
                : 'Parent Portal Overview'
        }
        description={
          activeRole === 'ADMIN'
            ? 'Academic Year 2026-27 · Live enrollment, attendance, examination, and INR fee analytics.'
            : activeRole === 'TEACHER'
              ? 'Manage assigned classes, learning resources, attendance logs, and student evaluations.'
              : activeRole === 'STUDENT'
                ? 'Track your courses, upcoming assignments, timetable, attendance, and published results.'
                : 'Monitor your child’s academic progress, attendance, fee payments, and school circulars.'
        }
        actions={
          isActualAdmin && activeRole === 'ADMIN' && isEmptyDatabase ? (
            <Button onClick={() => void handleSeed()} loading={seeding}>
              <Database className="w-4 h-4" />
              Load Sample School Data
            </Button>
          ) : activeRole === 'ADMIN' ? (
            <Link to="/students">
              <Button variant="secondary" size="sm">
                Manage Students
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          ) : activeRole === 'TEACHER' ? (
            <Link to="/attendance">
              <Button size="sm">
                Mark Attendance
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          ) : activeRole === 'STUDENT' ? (
            <Link to="/courses">
              <Button size="sm">
                Resume Learning
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          ) : undefined
        }
      />

      {isEmptyDatabase && (
        <EmptyState
          icon={<Database className="w-5 h-5" />}
          title="Your school database is ready"
          description="Populate realistic CBSE/ICSE classes, students, faculty, courses, exams, and INR fee receipts in one click, or start adding records manually."
          action={
            <Button onClick={() => void handleSeed()} loading={seeding}>
              <Database className="w-4 h-4" />
              Initialize Sample School Dataset
            </Button>
          }
        />
      )}

      {/* ADMIN KPI GRID */}
      {activeRole === 'ADMIN' && !isEmptyDatabase && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Students"
              value={students.length}
              meta={`${students.filter((s) => s.status === 'ACTIVE').length} active enrollments`}
              icon={<GraduationCap className="w-4 h-4" />}
            />
            <StatCard
              label="Faculty Members"
              value={teachers.length}
              meta={`${classes.length} active classes`}
              icon={<Users className="w-4 h-4" />}
            />
            <StatCard
              label="Attendance Rate"
              value={`${avgAttendance}%`}
              meta={`${attendance.length} logs recorded`}
              icon={<ClipboardCheck className="w-4 h-4" />}
            />
            <StatCard
              label="Fees Collected (INR)"
              value={formatINR(totalCollected)}
              meta={`${formatINR(totalPending)} pending balance`}
              icon={<CreditCard className="w-4 h-4" />}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Attendance Overview</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Live rate from marked registers</p>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums">{avgAttendance}% avg</span>
              </div>
              {attendanceChartData.length > 0 ? (
                <AttendanceChart data={attendanceChartData} />
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                  No attendance registers recorded yet.
                </div>
              )}
            </div>

            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Class-wise Performance</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Average student score percentage</p>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums">{avgExamScore}% overall</span>
              </div>
              {classPerformanceData.length > 0 ? (
                <ClassPerformanceChart data={classPerformanceData} />
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                  No student score metrics recorded yet.
                </div>
              )}
            </div>

            <div className="lg:col-span-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Fee Collection Analytics (INR)</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Collected vs pending balances by class</p>
                </div>
                <Link to="/fees" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                  View fee ledger
                </Link>
              </div>
              {feeChartData.length > 0 ? (
                <FeeCollectionChart data={feeChartData} />
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                  No payment records available yet.
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* TEACHER KPI GRID */}
      {activeRole === 'TEACHER' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Assigned Classes" value={classes.length} meta={`${courses.length} active courses`} icon={<BookOpen className="w-4 h-4" />} />
            <StatCard label="Total Students" value={students.length} meta="Across your classes" icon={<GraduationCap className="w-4 h-4" />} />
            <StatCard
              label="Pending Evaluations"
              value={submissions.filter((s) => s.status === 'SUBMITTED').length}
              meta={`${assignments.length} total assignments`}
              icon={<FileText className="w-4 h-4" />}
            />
            <StatCard label="Attendance Summary" value={`${avgAttendance}%`} meta={`${exams.length} upcoming/recent exams`} icon={<ClipboardCheck className="w-4 h-4" />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Submissions Requiring Review</h2>
                <Link to="/assignments" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                  Open assignments
                </Link>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {submissions.length === 0 ? (
                  <p className="p-6 text-sm text-slate-500">No submissions received yet.</p>
                ) : (
                  submissions.slice(0, 5).map((sub) => (
                    <div key={sub.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{sub.assignmentTitle}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {sub.studentName} · {sub.className} · {sub.fileName || 'Notes submitted'}
                        </div>
                      </div>
                      <StatusText status={sub.status} />
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Students Needing Support</h2>
              <div className="space-y-3">
                {students.filter((s) => (s.averageScore ?? 100) < 80 || (s.attendanceRate ?? 100) < 85).length === 0 ? (
                  <p className="text-xs text-slate-500">All students are performing above target thresholds.</p>
                ) : (
                  students
                    .filter((s) => (s.averageScore ?? 100) < 80 || (s.attendanceRate ?? 100) < 85)
                    .slice(0, 5)
                    .map((s) => (
                      <div key={s.id} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                        <div>
                          <div className="text-sm font-medium text-slate-900 dark:text-white">{s.name}</div>
                          <div className="text-xs text-slate-500">{s.className} · {s.sectionName}</div>
                        </div>
                        <div className="text-right text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          <div>{s.averageScore ?? '—'}% score</div>
                          <div className="text-amber-600 dark:text-amber-400">{s.attendanceRate ?? '—'}% att.</div>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* STUDENT DASHBOARD */}
      {activeRole === 'STUDENT' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="My Courses" value={courses.length} meta="Enrolled Term II subjects" icon={<BookOpen className="w-4 h-4" />} />
            <StatCard label="Pending Assignments" value={assignments.length} meta={`${submissions.length} submitted`} icon={<FileText className="w-4 h-4" />} />
            <StatCard label="Attendance Rate" value={`${avgAttendance}%`} meta="Target minimum 75%" icon={<ClipboardCheck className="w-4 h-4" />} />
            <StatCard label="Recent Average" value={`${avgExamScore}%`} meta={`${results.length} published results`} icon={<GraduationCap className="w-4 h-4" />} />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Active Courses</h2>
              <Link to="/courses" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                View library
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {courses.map((course) => {
                const pct =
                  course.totalLessons > 0
                    ? Math.round((course.completedLessons / course.totalLessons) * 100)
                    : 0;
                return (
                  <Link
                    key={course.id}
                    to="/courses"
                    className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                  >
                    <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      {course.imageUrl ? (
                        <img
                          src={course.imageUrl}
                          alt={course.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <BookOpen className="w-8 h-8" />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {course.subjectName} · {course.className}
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white line-clamp-1">
                        {course.title}
                      </h3>
                      <div className="mt-3">
                        <div className="flex justify-between text-[11px] text-slate-500 tabular-nums mb-1">
                          <span>
                            {course.completedLessons}/{course.totalLessons} lessons
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Weekly Timetable Snapshot</h2>
                <Link to="/timetable" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                  Full schedule
                </Link>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {timetable.slice(0, 5).map((slot) => (
                  <div key={slot.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-white">{slot.subjectName}</div>
                      <div className="text-xs text-slate-500">{slot.teacherName} · Room {slot.roomNo || '—'}</div>
                    </div>
                    <div className="text-right text-xs font-mono tabular-nums text-slate-500">
                      <div>{slot.day}</div>
                      <div>{slot.startTime}–{slot.endTime}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Exam Results</h2>
                <Link to="/examinations" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                  Report card
                </Link>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {results.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">No published results yet.</p>
                ) : (
                  results.slice(0, 5).map((r) => (
                    <div key={r.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <div className="font-medium text-slate-900 dark:text-white">{r.subjectName}</div>
                        <div className="text-xs text-slate-500">{r.examTitle}</div>
                      </div>
                      <div className="text-right font-mono tabular-nums text-xs">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {r.marksObtained}/{r.maxMarks}
                        </div>
                        <div className="text-indigo-600 dark:text-indigo-400">Grade {r.grade}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* PARENT DASHBOARD */}
      {activeRole === 'PARENT' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Linked Children" value={students.length} meta="Active ward profiles" icon={<Users className="w-4 h-4" />} />
            <StatCard label="Ward Attendance" value={`${avgAttendance}%`} meta="Academic Year 2026-27" icon={<ClipboardCheck className="w-4 h-4" />} />
            <StatCard label="Academic Average" value={`${avgExamScore}%`} meta={`${results.length} published marks`} icon={<GraduationCap className="w-4 h-4" />} />
            <StatCard label="Pending Fees (INR)" value={formatINR(totalPending)} meta={`${formatINR(totalCollected)} paid`} icon={<CreditCard className="w-4 h-4" />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Ward Academic Profiles</h2>
              {students.length === 0 ? (
                <p className="text-sm text-slate-500">No children linked to your account yet. Contact school administration.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {students.map((child) => (
                    <div key={child.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">{child.name}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {child.admissionNo} · {child.className} {child.sectionName} · {child.board}
                        </div>
                      </div>
                      <div className="flex items-center gap-5 text-xs tabular-nums">
                        <div>
                          <span className="text-slate-400">Attendance: </span>
                          <span className="font-semibold">{child.attendanceRate ?? 0}%</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Avg: </span>
                          <span className="font-semibold">{child.averageScore ?? 0}%</span>
                        </div>
                        <StatusText status={child.feeStatus} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Homework &amp; Teacher Feedback</h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {submissions.length === 0 ? (
                  <p className="text-xs text-slate-500">No assignment feedback posted yet.</p>
                ) : (
                  submissions.slice(0, 4).map((s) => (
                    <div key={s.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-900 dark:text-white">{s.assignmentTitle}</span>
                        <StatusText status={s.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {s.feedback || 'Submitted — awaiting teacher evaluation.'}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Shared Bottom Section: Notices & Events */}
      {!isEmptyDatabase && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-slate-400" />
                Latest School Notices
              </h2>
              <Link to="/announcements" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                View all
              </Link>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {announcements.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No announcements posted yet.</p>
              ) : (
                announcements.slice(0, 3).map((a) => (
                  <div key={a.id} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{a.title}</h3>
                      <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                        {a.priority === 'HIGH' ? 'Important · ' : ''}
                        {formatDateShort(a.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{a.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-slate-400" />
                Upcoming Events
              </h2>
              <Link to="/events" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                Calendar
              </Link>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {events.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No upcoming events scheduled.</p>
              ) : (
                events.slice(0, 4).map((ev) => (
                  <div key={ev.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{ev.title}</div>
                      <div className="text-xs text-slate-500">{ev.category} · {ev.location}</div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatDateShort(ev.eventDate)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
