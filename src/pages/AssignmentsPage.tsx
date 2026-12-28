import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileText, Plus, Trash2, Upload } from 'lucide-react';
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
import { apiPost } from '@/src/services/api';
import {
  addAssignment,
  addSubmission,
  deleteAssignment,
  fetchAssignments,
  fetchSubmissions,
  updateSubmission,
} from '@/src/services/db';
import { formatDateShort, todayISO } from '@/src/utils/format';
import type { Assignment, AssignmentStatus, Submission } from '@/src/types';

export function AssignmentsPage() {
  const { user, profile, activeRole } = useAuth();
  const isStaff = activeRole === 'ADMIN' || activeRole === 'TEACHER';

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitTarget, setSubmitTarget] = useState<Assignment | null>(null);
  const [gradeTarget, setGradeTarget] = useState<Submission | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    subjectName: 'Mathematics',
    className: 'Class 10',
    dueDate: '2027-01-15',
    maxMarks: 25,
    attachmentName: '',
    status: 'PUBLISHED' as AssignmentStatus,
  });

  const [subForm, setSubForm] = useState({ fileName: '', notes: '' });
  const [gradeForm, setGradeForm] = useState({ marksObtained: 20, feedback: '' });

  const load = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const [a, s] = await Promise.all([
        fetchAssignments(isStaff),
        fetchSubmissions(isStaff, user.uid, activeRole),
      ]);
      setAssignments(a);
      setSubmissions(s);
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to load assignments.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [user?.uid, activeRole, isStaff]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    setSaving(true);
    try {
      const check = await apiPost('/api/validate/assignment', { ...form, maxMarks: Number(form.maxMarks) });
      if (!check.ok) {
        setToast({ msg: check.error || 'Please review assignment details.', type: 'error' });
        return;
      }
      await addAssignment({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        subjectName: form.subjectName.trim(),
        className: form.className.trim(),
        teacherId: user.uid,
        teacherName: profile?.name || user.displayName || 'Faculty',
        dueDate: form.dueDate,
        maxMarks: Number(form.maxMarks),
        attachmentName: form.attachmentName.trim() || undefined,
        status: form.status,
      });
      setCreateOpen(false);
      setForm({ ...form, title: '', description: '', attachmentName: '' });
      setToast({ msg: 'Assignment published.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Could not publish assignment.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await apiPost<{ safeFileName: string }>('/api/validate/upload', {
      fileName: file.name,
      mimeType: file.type || 'application/pdf',
      sizeBytes: file.size || 1024,
      scope: 'SUBMISSION',
    });
    if (!res.ok) {
      setToast({ msg: res.error || 'File type or size not allowed.', type: 'error' });
      return;
    }
    setSubForm((prev) => ({ ...prev, fileName: res.data?.safeFileName || file.name }));
  };

  const handleSubmitWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !submitTarget) return;
    setSaving(true);
    try {
      await addSubmission({
        assignmentId: submitTarget.id,
        assignmentTitle: submitTarget.title,
        studentId: user.uid,
        ownerUid: user.uid,
        studentName: profile?.name || user.displayName || 'Student',
        className: submitTarget.className,
        fileName: subForm.fileName.trim() || 'submission.pdf',
        notes: subForm.notes.trim() || undefined,
        status: 'SUBMITTED',
        maxMarks: submitTarget.maxMarks,
        submittedAt: todayISO(),
      });
      setSubmitTarget(null);
      setSubForm({ fileName: '', notes: '' });
      setToast({ msg: 'Assignment submitted successfully.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Submission failed.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradeTarget) return;
    setSaving(true);
    try {
      await updateSubmission(gradeTarget.id, {
        status: 'GRADED',
        marksObtained: Number(gradeForm.marksObtained),
        feedback: gradeForm.feedback.trim(),
      });
      setGradeTarget(null);
      setToast({ msg: 'Evaluation saved and shared.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Grading failed.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Assignments & Submissions"
        description={
          isStaff
            ? 'Publish coursework, inspect uploaded student files, and grade submissions with feedback.'
            : 'Track assigned homework, submit completed work, and view teacher evaluations.'
        }
        actions={
          isStaff && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Create Assignment
            </Button>
          )
        }
      />

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assignments.length === 0 ? (
              <div className="md:col-span-2">
                <EmptyState icon={<FileText className="w-5 h-5" />} title="No assignments yet" description="Homework and coursework items will appear here once published." />
              </div>
            ) : (
              assignments.map((a) => {
                const mine = submissions.find((s) => s.assignmentId === a.id);
                return (
                  <div key={a.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-xs text-slate-500">
                          {a.subjectName} · {a.className} · Max {a.maxMarks} marks
                        </div>
                        <StatusText status={a.status} />
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">{a.title}</h3>
                      {a.description && <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{a.description}</p>}
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        Due {formatDateShort(a.dueDate)} · {a.teacherName}
                      </span>
                      <div className="flex items-center gap-2">
                        {isStaff && (
                          <button
                            onClick={async () => {
                              await deleteAssignment(a.id);
                              setAssignments((p) => p.filter((x) => x.id !== a.id));
                            }}
                            aria-label="Delete assignment"
                            className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {activeRole === 'STUDENT' && (
                          mine ? (
                            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {mine.status === 'GRADED' ? `${mine.marksObtained}/${mine.maxMarks}` : 'Submitted'}
                            </span>
                          ) : (
                            <Button size="sm" onClick={() => setSubmitTarget(a)}>
                              <Upload className="w-3.5 h-3.5" />
                              Submit
                            </Button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Submissions History / Grading Queue */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {isStaff ? 'Student Submissions Queue' : 'Submission History & Feedback'}
              </h2>
            </div>
            {submissions.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No submissions recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 bg-slate-50/70 dark:bg-slate-900">
                      <th className="px-4 py-3">Assignment</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">File</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Score</th>
                      <th className="px-4 py-3">Feedback</th>
                      {isStaff && <th className="px-4 py-3 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {submissions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{sub.assignmentTitle}</td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{sub.studentName} · {sub.className}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">{sub.fileName || '—'}</td>
                        <td className="px-4 py-3"><StatusText status={sub.status} /></td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                          {sub.marksObtained !== undefined ? `${sub.marksObtained}/${sub.maxMarks}` : `—/${sub.maxMarks}`}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 max-w-xs truncate">{sub.feedback || '—'}</td>
                        {isStaff && (
                          <td className="px-4 py-3 text-right">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setGradeTarget(sub);
                                setGradeForm({
                                  marksObtained: sub.marksObtained ?? Math.round(sub.maxMarks * 0.8),
                                  feedback: sub.feedback || '',
                                });
                              }}
                            >
                              Evaluate
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <Modal open={createOpen} title="Create Assignment" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Title" required>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClassName} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Subject" required>
              <input required value={form.subjectName} onChange={(e) => setForm({ ...form, subjectName: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Class" required>
              <input required value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Due Date" required>
              <input type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Maximum Marks" required>
              <input type="number" min={1} max={500} required value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })} className={inputClassName} />
            </Field>
          </div>
          <Field label="Instructions / Description">
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClassName} />
          </Field>
          <Field label="Attachment File Name (optional)">
            <input value={form.attachmentName} onChange={(e) => setForm({ ...form, attachmentName: e.target.value })} placeholder="Worksheet_Ch4.pdf" className={inputClassName} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Publish</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(submitTarget)} title={`Submit: ${submitTarget?.title || ''}`} onClose={() => setSubmitTarget(null)}>
        <form onSubmit={handleSubmitWork} className="space-y-4">
          <Field label="Upload Document (PDF, DOCX, PNG, JPEG — max 10 MB)">
            <input type="file" onChange={(e) => void handleFilePick(e)} className="block w-full text-xs text-slate-600 dark:text-slate-300" />
            {subForm.fileName && <div className="mt-1 text-xs font-mono text-indigo-600">Validated: {subForm.fileName}</div>}
          </Field>
          <Field label="Submission Notes">
            <textarea rows={3} value={subForm.notes} onChange={(e) => setSubForm({ ...subForm, notes: e.target.value })} placeholder="Add any context for your teacher..." className={inputClassName} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setSubmitTarget(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Submit Work</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(gradeTarget)} title={`Evaluate: ${gradeTarget?.studentName || ''}`} onClose={() => setGradeTarget(null)}>
        <form onSubmit={handleGrade} className="space-y-4">
          <Field label={`Marks Obtained (out of ${gradeTarget?.maxMarks || 0})`} required>
            <input
              type="number"
              min={0}
              max={gradeTarget?.maxMarks || 500}
              required
              value={gradeForm.marksObtained}
              onChange={(e) => setGradeForm({ ...gradeForm, marksObtained: Number(e.target.value) })}
              className={inputClassName}
            />
          </Field>
          <Field label="Teacher Feedback">
            <textarea rows={3} value={gradeForm.feedback} onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })} className={inputClassName} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setGradeTarget(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Evaluation</Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
