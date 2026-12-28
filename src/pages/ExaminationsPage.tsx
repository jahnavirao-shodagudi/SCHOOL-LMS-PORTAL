import { useCallback, useEffect, useState } from 'react';
import { Award, Plus, Printer, Trash2 } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  Button,
  EmptyState,
  Field,
  inputClassName,
  LoadingSkeleton,
  Modal,
  PageHeader,
  StatusText,
  Toast,
} from '@/src/components/common/UI';
import {
  addExamination,
  addResult,
  deleteExamination,
  fetchExaminations,
  fetchResults,
  fetchStudents,
} from '@/src/services/db';
import { calculateGrade, formatDateShort } from '@/src/utils/format';
import type { Examination, ExamResult, ExamType, Student } from '@/src/types';

export function ExaminationsPage() {
  const { user, activeRole } = useAuth();
  const isStaff = activeRole === 'ADMIN' || activeRole === 'TEACHER';

  const [exams, setExams] = useState<Examination[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [examModal, setExamModal] = useState(false);
  const [marksModal, setMarksModal] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [examForm, setExamForm] = useState({
    title: '',
    examType: 'UNIT_TEST' as ExamType,
    className: 'Class 10',
    subjectName: 'Mathematics',
    examDate: '2027-01-25',
    durationMins: 60,
    maxMarks: 50,
    passingMarks: 17,
    published: true,
  });

  const [marksForm, setMarksForm] = useState({
    examId: '',
    studentId: '',
    marksObtained: 42,
    remarks: '',
    published: true,
  });

  const load = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const [e, r, s] = await Promise.all([
        fetchExaminations(isStaff),
        fetchResults(isStaff, user.uid, activeRole),
        isStaff ? fetchStudents(true, user.uid, activeRole) : Promise.resolve([]),
      ]);
      setExams(e);
      setResults(r);
      setStudents(s);
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to load examinations.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [user?.uid, activeRole, isStaff]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addExamination({
        ...examForm,
        durationMins: Number(examForm.durationMins),
        maxMarks: Number(examForm.maxMarks),
        passingMarks: Number(examForm.passingMarks),
      });
      setExamModal(false);
      setExamForm({ ...examForm, title: '' });
      setToast({ msg: 'Examination scheduled.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Save failed.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    const exam = exams.find((x) => x.id === marksForm.examId);
    const stu = students.find((x) => x.id === marksForm.studentId);
    if (!exam || !stu) return;
    setSaving(true);
    try {
      await addResult({
        examId: exam.id,
        examTitle: exam.title,
        studentId: stu.id,
        ownerUid: stu.ownerUid,
        parentUid: stu.parentUid,
        studentName: stu.name,
        className: stu.className,
        subjectName: exam.subjectName,
        marksObtained: Number(marksForm.marksObtained),
        maxMarks: exam.maxMarks,
        grade: calculateGrade(Number(marksForm.marksObtained), exam.maxMarks),
        remarks: marksForm.remarks.trim() || undefined,
        published: marksForm.published,
      });
      setMarksModal(false);
      setToast({ msg: 'Marks recorded and grade computed.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to enter marks.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Examinations & Report Cards"
        description="View exam schedules, publish marks, compute CBSE grades, and print downloadable report cards."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setReportOpen(true)} disabled={results.length === 0}>
              <Printer className="w-3.5 h-3.5" />
              Report Card
            </Button>
            {isStaff && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setMarksForm({
                      examId: exams[0]?.id || '',
                      studentId: students[0]?.id || '',
                      marksObtained: 40,
                      remarks: '',
                      published: true,
                    });
                    setMarksModal(true);
                  }}
                >
                  Enter Marks
                </Button>
                <Button size="sm" onClick={() => setExamModal(true)}>
                  <Plus className="w-3.5 h-3.5" />
                  Schedule Exam
                </Button>
              </>
            )}
          </>
        }
      />

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {exams.length === 0 ? (
              <div className="lg:col-span-3">
                <EmptyState icon={<Award className="w-5 h-5" />} title="No examinations scheduled" description="Upcoming tests, unit assessments, and quizzes will appear here." />
              </div>
            ) : (
              exams.map((ex) => (
                <div key={ex.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs text-slate-500">{ex.examType.replace('_', ' ')} · {ex.className}</span>
                      <StatusText status={ex.published ? 'PUBLISHED' : 'DRAFT'} />
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">{ex.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{ex.subjectName}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-mono tabular-nums text-slate-500">
                    <span>{formatDateShort(ex.examDate)} · {ex.durationMins}m</span>
                    <div className="flex items-center gap-2">
                      <span>Max {ex.maxMarks}</span>
                      {activeRole === 'ADMIN' && (
                        <button
                          onClick={async () => {
                            await deleteExamination(ex.id);
                            setExams((p) => p.filter((x) => x.id !== ex.id));
                          }}
                          aria-label="Delete exam"
                          className="text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Published Marks &amp; Grades</h2>
            </div>
            {results.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No marks recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 bg-slate-50/70 dark:bg-slate-900">
                      <th className="px-4 py-3">Examination</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3 text-right">Marks</th>
                      <th className="px-4 py-3 text-right">Percentage</th>
                      <th className="px-4 py-3">Grade</th>
                      <th className="px-4 py-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {results.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{r.examTitle}</td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{r.studentName} · {r.className}</td>
                        <td className="px-4 py-3 text-xs">{r.subjectName}</td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{r.marksObtained}/{r.maxMarks}</td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                          {r.maxMarks > 0 ? `${Math.round((r.marksObtained / r.maxMarks) * 100)}%` : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-xs text-indigo-600 dark:text-indigo-400">{r.grade}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{r.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <Modal open={examModal} title="Schedule Examination" onClose={() => setExamModal(false)}>
        <form onSubmit={handleSaveExam} className="space-y-4">
          <Field label="Exam Title" required>
            <input required value={examForm.title} onChange={(e) => setExamForm({ ...examForm, title: e.target.value })} className={inputClassName} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Type" required>
              <select value={examForm.examType} onChange={(e) => setExamForm({ ...examForm, examType: e.target.value as ExamType })} className={inputClassName}>
                <option value="UNIT_TEST">Unit Test</option>
                <option value="MID_TERM">Mid-Term</option>
                <option value="FINAL">Final Exam</option>
                <option value="QUIZ">Quiz</option>
              </select>
            </Field>
            <Field label="Class" required>
              <input required value={examForm.className} onChange={(e) => setExamForm({ ...examForm, className: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Subject" required>
              <input required value={examForm.subjectName} onChange={(e) => setExamForm({ ...examForm, subjectName: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Exam Date" required>
              <input type="date" required value={examForm.examDate} onChange={(e) => setExamForm({ ...examForm, examDate: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Duration (min)" required>
              <input type="number" min={10} max={300} required value={examForm.durationMins} onChange={(e) => setExamForm({ ...examForm, durationMins: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Max Marks" required>
              <input type="number" min={5} max={500} required value={examForm.maxMarks} onChange={(e) => setExamForm({ ...examForm, maxMarks: Number(e.target.value) })} className={inputClassName} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setExamModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Schedule</Button>
          </div>
        </form>
      </Modal>

      <Modal open={marksModal} title="Enter Examination Marks" onClose={() => setMarksModal(false)}>
        <form onSubmit={handleSaveMarks} className="space-y-4">
          <Field label="Examination" required>
            <select required value={marksForm.examId} onChange={(e) => setMarksForm({ ...marksForm, examId: e.target.value })} className={inputClassName}>
              {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.title} ({ex.maxMarks})</option>)}
            </select>
          </Field>
          <Field label="Student" required>
            <select required value={marksForm.studentId} onChange={(e) => setMarksForm({ ...marksForm, studentId: e.target.value })} className={inputClassName}>
              {students.map((st) => <option key={st.id} value={st.id}>{st.name} ({st.className})</option>)}
            </select>
          </Field>
          <Field label="Marks Obtained" required>
            <input type="number" min={0} max={500} required value={marksForm.marksObtained} onChange={(e) => setMarksForm({ ...marksForm, marksObtained: Number(e.target.value) })} className={inputClassName} />
          </Field>
          <Field label="Remarks">
            <input value={marksForm.remarks} onChange={(e) => setMarksForm({ ...marksForm, remarks: e.target.value })} className={inputClassName} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setMarksModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Result</Button>
          </div>
        </form>
      </Modal>

      <Modal open={reportOpen} title="Academic Report Card — 2026-27" onClose={() => setReportOpen(false)} maxWidth="max-w-2xl">
        <div className="space-y-5">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-slate-900 dark:text-white">EDUVANTA Academy</div>
              <div className="text-xs text-slate-500">Official Term Report Card · Academic Session 2026-27</div>
            </div>
            <Button size="sm" onClick={() => window.print()} className="no-print">
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </Button>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500">
                <th className="py-2">Student</th>
                <th className="py-2">Subject</th>
                <th className="py-2 text-right">Marks</th>
                <th className="py-2 text-right">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {results.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 font-medium">{r.studentName}</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-300">{r.subjectName}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums">{r.marksObtained}/{r.maxMarks}</td>
                  <td className="py-2.5 text-right font-mono font-semibold text-indigo-600">{r.grade}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
