import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import {
  Button,
  EmptyState,
  Field,
  inputClassName,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Toast,
} from '@/src/components/common/UI';
import {
  addSchoolClass,
  addSubject,
  deleteSchoolClass,
  deleteSubject,
  fetchClasses,
  fetchSubjects,
} from '@/src/services/db';
import type { BoardType, SchoolClass, Subject } from '@/src/types';

export function AcademicsPage() {
  const [tab, setTab] = useState<'CLASSES' | 'SUBJECTS'>('CLASSES');
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [classModal, setClassModal] = useState(false);
  const [subjectModal, setSubjectModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [clsForm, setClsForm] = useState({
    name: '',
    gradeLevel: 10,
    sections: 'A, B',
    academicYear: '2026-27',
    classTeacherName: '',
    roomNo: '',
    studentCount: 35,
  });

  const [subForm, setSubForm] = useState({
    code: '',
    name: '',
    department: 'Sciences & Quantitative',
    board: 'CBSE' as BoardType,
    teacherName: '',
    classNames: 'Class 10',
    credits: 4,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, s] = await Promise.all([fetchClasses(), fetchSubjects()]);
      setClasses(c);
      setSubjects(s);
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to load academic structure.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addSchoolClass({
        name: clsForm.name.trim(),
        gradeLevel: Number(clsForm.gradeLevel),
        sections: clsForm.sections.split(',').map((s) => s.trim()).filter(Boolean),
        academicYear: clsForm.academicYear.trim(),
        classTeacherName: clsForm.classTeacherName.trim() || undefined,
        roomNo: clsForm.roomNo.trim() || undefined,
        studentCount: Number(clsForm.studentCount),
      });
      setClassModal(false);
      setToast({ msg: 'Class created.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to create class.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addSubject({
        code: subForm.code.trim().toUpperCase(),
        name: subForm.name.trim(),
        department: subForm.department.trim(),
        board: subForm.board,
        teacherName: subForm.teacherName.trim() || undefined,
        classNames: subForm.classNames.split(',').map((s) => s.trim()).filter(Boolean),
        credits: Number(subForm.credits),
      });
      setSubjectModal(false);
      setToast({ msg: 'Subject added.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to add subject.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Classes & Subjects"
        description="Configure academic grades, sections, rooms, and curriculum subject mappings."
        actions={
          <Button size="sm" onClick={() => (tab === 'CLASSES' ? setClassModal(true) : setSubjectModal(true))}>
            <Plus className="w-3.5 h-3.5" />
            {tab === 'CLASSES' ? 'Create Class' : 'Add Subject'}
          </Button>
        }
      />

      <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
        {(['CLASSES', 'SUBJECTS'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === t ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t === 'CLASSES' ? `Classes (${classes.length})` : `Subjects (${subjects.length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : tab === 'CLASSES' ? (
        classes.length === 0 ? (
          <EmptyState icon={<BookOpen className="w-5 h-5" />} title="No classes configured" description="Create classes and sections for Academic Year 2026-27." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {classes.map((c) => (
              <div key={c.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-mono text-slate-500">Grade {c.gradeLevel} · {c.academicYear}</div>
                    <button
                      onClick={async () => {
                        await deleteSchoolClass(c.id);
                        setClasses((p) => p.filter((x) => x.id !== c.id));
                      }}
                      aria-label="Delete class"
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">{c.name}</h3>
                  <p className="mt-1 text-xs text-slate-500">Sections: {(c.sections || ['A']).join(', ')}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                  <div>Teacher: {c.classTeacherName || 'Unassigned'}</div>
                  <div className="font-mono tabular-nums">Room {c.roomNo || '—'} · {c.studentCount ?? 0} students</div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : subjects.length === 0 ? (
        <EmptyState icon={<BookOpen className="w-5 h-5" />} title="No subjects configured" description="Add CBSE, ICSE, or State Board curriculum subjects." />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 bg-slate-50/70 dark:bg-slate-900">
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Board</th>
                  <th className="px-4 py-3">Faculty</th>
                  <th className="px-4 py-3 text-right">Credits</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {subjects.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{s.code}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{s.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{s.department}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{s.board}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{s.teacherName || '—'}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{s.credits ?? 0}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={async () => {
                          await deleteSubject(s.id);
                          setSubjects((p) => p.filter((x) => x.id !== s.id));
                        }}
                        aria-label="Delete subject"
                        className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={classModal} title="Create Class" onClose={() => setClassModal(false)}>
        <form onSubmit={handleSaveClass} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Class Name" required>
              <input required value={clsForm.name} onChange={(e) => setClsForm({ ...clsForm, name: e.target.value })} placeholder="Class 11 Commerce" className={inputClassName} />
            </Field>
            <Field label="Grade Level" required>
              <input type="number" min={1} max={12} required value={clsForm.gradeLevel} onChange={(e) => setClsForm({ ...clsForm, gradeLevel: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Sections (comma-separated)">
              <input value={clsForm.sections} onChange={(e) => setClsForm({ ...clsForm, sections: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Academic Year" required>
              <input required value={clsForm.academicYear} onChange={(e) => setClsForm({ ...clsForm, academicYear: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Class Teacher">
              <input value={clsForm.classTeacherName} onChange={(e) => setClsForm({ ...clsForm, classTeacherName: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Room Number">
              <input value={clsForm.roomNo} onChange={(e) => setClsForm({ ...clsForm, roomNo: e.target.value })} className={inputClassName} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setClassModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create Class</Button>
          </div>
        </form>
      </Modal>

      <Modal open={subjectModal} title="Add Subject" onClose={() => setSubjectModal(false)}>
        <form onSubmit={handleSaveSubject} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Subject Code" required>
              <input required value={subForm.code} onChange={(e) => setSubForm({ ...subForm, code: e.target.value })} placeholder="CHM-201" className={inputClassName} />
            </Field>
            <Field label="Subject Name" required>
              <input required value={subForm.name} onChange={(e) => setSubForm({ ...subForm, name: e.target.value })} placeholder="Chemistry" className={inputClassName} />
            </Field>
            <Field label="Department" required>
              <input required value={subForm.department} onChange={(e) => setSubForm({ ...subForm, department: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Board" required>
              <select value={subForm.board} onChange={(e) => setSubForm({ ...subForm, board: e.target.value as BoardType })} className={inputClassName}>
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="STATE">State Board</option>
              </select>
            </Field>
            <Field label="Subject Teacher">
              <input value={subForm.teacherName} onChange={(e) => setSubForm({ ...subForm, teacherName: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Credits">
              <input type="number" min={1} max={12} value={subForm.credits} onChange={(e) => setSubForm({ ...subForm, credits: Number(e.target.value) })} className={inputClassName} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setSubjectModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Add Subject</Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
