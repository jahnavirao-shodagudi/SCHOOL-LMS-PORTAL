import { useCallback, useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, Download, Save } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  Button,
  EmptyState,
  inputClassName,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  StatusText,
  Toast,
} from '@/src/components/common/UI';
import { exportCsvReport } from '@/src/services/api';
import { addAttendance, fetchAttendance, fetchStudents, updateAttendance } from '@/src/services/db';
import { formatDateShort, todayISO } from '@/src/utils/format';
import type { AttendanceRecord, AttendanceStatus, Student } from '@/src/types';

export function AttendancePage() {
  const { user, profile, activeRole } = useAuth();
  const isStaff = activeRole === 'ADMIN' || activeRole === 'TEACHER';

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [classFilter, setClassFilter] = useState('ALL');
  const [drafts, setDrafts] = useState<Record<string, AttendanceStatus>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const load = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const [att, stu] = await Promise.all([
        fetchAttendance(isStaff, user.uid, activeRole),
        isStaff ? fetchStudents(true, user.uid, activeRole) : Promise.resolve([]),
      ]);
      setRecords(att);
      setStudents(stu);
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to load attendance.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [user?.uid, activeRole, isStaff]);

  useEffect(() => {
    void load();
  }, [load]);

  const classOptions = Array.from(new Set(students.map((s) => s.className)));

  const dailyStudents = useMemo(
    () => (classFilter === 'ALL' ? students : students.filter((s) => s.className === classFilter)),
    [students, classFilter],
  );

  const handleSaveRegister = async () => {
    setSaving(true);
    try {
      const marker = profile?.name || user?.displayName || 'Faculty';
      for (const s of dailyStudents) {
        const chosen = drafts[s.id];
        if (!chosen) continue;
        const existing = records.find((r) => r.studentId === s.id && r.date === selectedDate);
        if (existing) {
          await updateAttendance(existing.id, { status: chosen, markedBy: marker });
        } else {
          await addAttendance({
            date: selectedDate,
            className: s.className,
            sectionName: s.sectionName,
            studentId: s.id,
            ownerUid: s.ownerUid,
            parentUid: s.parentUid,
            studentName: s.name,
            status: chosen,
            markedBy: marker,
          });
        }
      }
      setDrafts({});
      setToast({ msg: `Attendance saved for ${formatDateShort(selectedDate)}.`, type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to save register.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const presentCount = records.filter((r) => r.status === 'PRESENT').length;
  const lateCount = records.filter((r) => r.status === 'LATE').length;
  const absentCount = records.filter((r) => r.status === 'ABSENT').length;
  const rate = records.length > 0 ? Math.round(((presentCount + lateCount) / records.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        description={
          isStaff
            ? 'Mark daily student attendance, review registers, and export attendance reports.'
            : 'View daily attendance history and overall presence percentage.'
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              void exportCsvReport(
                'Attendance Log',
                ['Date', 'Student', 'Class', 'Section', 'Status', 'Marked By'],
                records.map((r) => [r.date, r.studentName, r.className, r.sectionName, r.status, r.markedBy]),
              )
            }
            disabled={records.length === 0}
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Overall Attendance" value={`${rate}%`} meta={`${records.length} entries`} icon={<ClipboardCheck className="w-4 h-4" />} />
        <StatCard label="Present" value={presentCount} />
        <StatCard label="Late" value={lateCount} />
        <StatCard label="Absent" value={absentCount} />
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : isStaff ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className={`${inputClassName} w-auto`}
              />
              <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className={`${inputClassName} w-auto`}>
                <option value="ALL">All Classes</option>
                {classOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <Button size="sm" loading={saving} disabled={Object.keys(drafts).length === 0} onClick={() => void handleSaveRegister()}>
              <Save className="w-3.5 h-3.5" />
              Save Register ({Object.keys(drafts).length})
            </Button>
          </div>

          {dailyStudents.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No students available to mark attendance.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 bg-slate-50/70 dark:bg-slate-900">
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Current Status ({formatDateShort(selectedDate)})</th>
                    <th className="px-4 py-3 text-right">Mark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {dailyStudents.map((s) => {
                    const saved = records.find((r) => r.studentId === s.id && r.date === selectedDate)?.status;
                    const activeStatus = drafts[s.id] || saved;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900 dark:text-white">{s.name}</div>
                          <div className="text-xs font-mono text-slate-500">{s.admissionNo}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {s.className} {s.sectionName}
                        </td>
                        <td className="px-4 py-3">
                          {activeStatus ? <StatusText status={activeStatus} /> : <span className="text-xs text-slate-400">Unmarked</span>}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                            {(['PRESENT', 'LATE', 'ABSENT'] as AttendanceStatus[]).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setDrafts((prev) => ({ ...prev, [s.id]: st }))}
                                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                  activeStatus === st
                                    ? 'bg-white dark:bg-slate-950 text-indigo-600 dark:text-indigo-400 shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400'
                                }`}
                              >
                                {st.charAt(0) + st.slice(1).toLowerCase()}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : records.length === 0 ? (
        <EmptyState icon={<ClipboardCheck className="w-5 h-5" />} title="No attendance records" description="Your daily attendance history will appear here once faculty marks the register." />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 bg-slate-50/70 dark:bg-slate-900">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Marked By</th>
                <th className="px-4 py-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {records.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">{formatDateShort(r.date)}</td>
                  <td className="px-4 py-3 text-xs">{r.className} {r.sectionName}</td>
                  <td className="px-4 py-3"><StatusText status={r.status} /></td>
                  <td className="px-4 py-3 text-xs text-slate-500">{r.markedBy}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{r.remarks || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
