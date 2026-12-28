import { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { Button, PageHeader, Toast } from '@/src/components/common/UI';
import { exportCsvReport } from '@/src/services/api';
import { fetchAttendance, fetchPayments, fetchResults, fetchStudents, fetchTeachers } from '@/src/services/db';

export function ReportsPage() {
  const { user, activeRole, isActualAdmin } = useAuth();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const runExport = async (key: string) => {
    setBusyKey(key);
    try {
      if (key === 'students') {
        const list = await fetchStudents(true, user?.uid, activeRole);
        await exportCsvReport(
          'Students Report',
          ['Admission No', 'Name', 'Class', 'Section', 'Board', 'Attendance %', 'Avg Score %', 'Fee Status'],
          list.map((s) => [s.admissionNo, s.name, s.className, s.sectionName, s.board, s.attendanceRate ?? 0, s.averageScore ?? 0, s.feeStatus]),
        );
      } else if (key === 'teachers') {
        const list = await fetchTeachers();
        await exportCsvReport(
          'Faculty Report',
          ['Employee ID', 'Name', 'Email', 'Qualification', 'Subjects', 'Experience'],
          list.map((t) => [t.employeeId, t.name, t.email, t.qualification, (t.subjectNames || []).join('; '), t.experienceYears ?? 0]),
        );
      } else if (key === 'attendance') {
        const list = await fetchAttendance(true, user?.uid, activeRole);
        await exportCsvReport(
          'Attendance Report',
          ['Date', 'Student', 'Class', 'Section', 'Status', 'Marked By'],
          list.map((a) => [a.date, a.studentName, a.className, a.sectionName, a.status, a.markedBy]),
        );
      } else if (key === 'results') {
        const list = await fetchResults(true, user?.uid, activeRole);
        await exportCsvReport(
          'Academic Results',
          ['Exam', 'Student', 'Class', 'Subject', 'Marks', 'Max Marks', 'Grade'],
          list.map((r) => [r.examTitle, r.studentName, r.className, r.subjectName, r.marksObtained, r.maxMarks, r.grade]),
        );
      } else if (key === 'fees') {
        const list = await fetchPayments(isActualAdmin && activeRole === 'ADMIN', user?.uid, activeRole);
        await exportCsvReport(
          'Fee Collection Report',
          ['Receipt No', 'Student', 'Class', 'Fee Title', 'Paid (INR)', 'Due (INR)', 'Method', 'Status'],
          list.map((p) => [p.receiptNo, p.studentName, p.className, p.feeTitle, p.amountPaid, p.totalDue, p.method, p.status]),
        );
      }
      setToast({ msg: 'Report exported to CSV.', type: 'success' });
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Export failed.', type: 'error' });
    } finally {
      setBusyKey(null);
    }
  };

  const reports = [
    { key: 'students', title: 'Student Enrollment Report', desc: 'Complete roster with admission numbers, class sections, attendance, and fee status.' },
    ...(activeRole === 'ADMIN' ? [{ key: 'teachers', title: 'Faculty Allocation Report', desc: 'Teacher profiles, qualifications, assigned subjects, and years of experience.' }] : []),
    { key: 'attendance', title: 'Attendance Register Report', desc: 'Daily attendance logs including present, late, and absent markings.' },
    { key: 'results', title: 'Academic Performance Report', desc: 'Examination marks, percentages, and computed CBSE/ICSE grade distributions.' },
    ...(activeRole === 'ADMIN' ? [{ key: 'fees', title: 'INR Fee Collection Ledger', desc: 'Settled receipts, pending installments, and payment mode reconciliation.' }] : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Exports"
        description="Generate formula-safe CSV exports powered directly by live school records and the Express reporting endpoint."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map((rep) => (
          <div key={rep.key} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div>
              <FileSpreadsheet className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-3" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">{rep.title}</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{rep.desc}</p>
            </div>
            <Button size="sm" variant="secondary" loading={busyKey === rep.key} onClick={() => void runExport(rep.key)}>
              <Download className="w-3.5 h-3.5" />
              Download CSV
            </Button>
          </div>
        ))}
      </div>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
