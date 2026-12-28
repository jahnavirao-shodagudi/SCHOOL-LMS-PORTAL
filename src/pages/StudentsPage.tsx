import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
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
import { apiPost, exportCsvReport } from '@/src/services/api';
import { addStudent, deleteStudent, fetchClasses, fetchStudents, updateStudent } from '@/src/services/db';
import type { BoardType, FeeStatus, SchoolClass, Student } from '@/src/types';

const emptyForm = {
  admissionNo: '',
  name: '',
  email: '',
  classId: '',
  className: 'Class 10',
  sectionName: 'A',
  rollNo: 1,
  board: 'CBSE' as BoardType,
  parentName: '',
  parentPhone: '',
  parentEmail: '',
  attendanceRate: 92,
  averageScore: 85,
  feeStatus: 'PENDING' as FeeStatus,
  status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
};

export function StudentsPage() {
  const { user, activeRole } = useAuth();
  const isAdmin = activeRole === 'ADMIN';
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [boardFilter, setBoardFilter] = useState<'ALL' | BoardType>('ALL');
  const [classFilter, setClassFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, c] = await Promise.all([fetchStudents(true, user?.uid, activeRole), fetchClasses()]);
      setStudents(s);
      setClasses(c);
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to load students.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [user?.uid, activeRole]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (boardFilter !== 'ALL' && s.board !== boardFilter) return false;
      if (classFilter !== 'ALL' && s.className !== classFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q)
      );
    });
  }, [students, search, boardFilter, classFilter]);

  const openCreate = () => {
    const firstCls = classes[0];
    setEditingId(null);
    setForm({
      ...emptyForm,
      admissionNo: `EDV-2026-${String(students.length + 1).padStart(3, '0')}`,
      classId: firstCls?.id || 'cls_10',
      className: firstCls?.name || 'Class 10',
      rollNo: students.length + 1,
    });
    setModalOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditingId(s.id);
    setForm({
      admissionNo: s.admissionNo,
      name: s.name,
      email: s.email || '',
      classId: s.classId,
      className: s.className,
      sectionName: s.sectionName,
      rollNo: s.rollNo,
      board: s.board,
      parentName: s.parentName,
      parentPhone: s.parentPhone || '',
      parentEmail: s.parentEmail || '',
      attendanceRate: s.attendanceRate ?? 90,
      averageScore: s.averageScore ?? 80,
      feeStatus: s.feeStatus,
      status: s.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const check = await apiPost('/api/validate/student', {
        ...form,
        rollNo: Number(form.rollNo),
      });
      if (!check.ok) {
        setToast({ msg: check.error || 'Please check student form fields.', type: 'error' });
        return;
      }
      const payload = {
        admissionNo: form.admissionNo.trim(),
        name: form.name.trim(),
        email: form.email.trim() || undefined,
        classId: form.classId || 'cls_10',
        className: form.className.trim(),
        sectionName: form.sectionName.trim().toUpperCase(),
        rollNo: Number(form.rollNo),
        board: form.board,
        parentName: form.parentName.trim(),
        parentPhone: form.parentPhone.trim() || undefined,
        parentEmail: form.parentEmail.trim() || undefined,
        attendanceRate: Number(form.attendanceRate),
        averageScore: Number(form.averageScore),
        feeStatus: form.feeStatus,
        status: form.status,
      };
      if (editingId) {
        await updateStudent(editingId, payload);
        setToast({ msg: 'Student profile updated.', type: 'success' });
      } else {
        await addStudent(payload);
        setToast({ msg: 'Student enrolled successfully.', type: 'success' });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Save failed.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: Student) => {
    if (!isAdmin) return;
    try {
      await deleteStudent(s.id);
      setStudents((prev) => prev.filter((item) => item.id !== s.id));
      setToast({ msg: `Removed ${s.name}.`, type: 'success' });
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Delete failed.', type: 'error' });
    }
  };

  const handleExport = async () => {
    try {
      await exportCsvReport(
        'Students Directory',
        ['Admission No', 'Name', 'Class', 'Section', 'Roll', 'Board', 'Parent', 'Attendance %', 'Avg Score %', 'Fee Status', 'Status'],
        filtered.map((s) => [
          s.admissionNo,
          s.name,
          s.className,
          s.sectionName,
          s.rollNo,
          s.board,
          s.parentName,
          s.attendanceRate ?? 0,
          s.averageScore ?? 0,
          s.feeStatus,
          s.status,
        ]),
      );
      setToast({ msg: 'Student CSV report downloaded.', type: 'success' });
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Export failed.', type: 'error' });
    }
  };

  const classOptions = Array.from(new Set(students.map((s) => s.className)));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Directory"
        description={`${students.length} enrolled learners across CBSE, ICSE, and State Board cohorts.`}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => void handleExport()} disabled={filtered.length === 0}>
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </Button>
            {isAdmin && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" />
                Add Student
              </Button>
            )}
          </>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, admission no, or parent..."
            className={`${inputClassName} pl-9`}
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className={`${inputClassName} w-auto`}>
            <option value="ALL">All Classes</option>
            {classOptions.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['ALL', 'CBSE', 'ICSE', 'STATE'] as const).map((b) => (
              <button
                key={b}
                onClick={() => setBoardFilter(b)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  boardFilter === b
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {b === 'ALL' ? 'All' : b}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No students found"
          description="Try clearing your search filters or enroll a new student record."
          action={
            isAdmin ? (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" />
                Enroll First Student
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900">
                  <th className="px-4 py-3">Admission No</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Class &amp; Board</th>
                  <th className="px-4 py-3">Guardian</th>
                  <th className="px-4 py-3 text-right">Attendance</th>
                  <th className="px-4 py-3 text-right">Avg Score</th>
                  <th className="px-4 py-3">Fee</th>
                  <th className="px-4 py-3">Status</th>
                  {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {s.admissionNo}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-white">{s.name}</div>
                      <div className="text-xs text-slate-500">{s.email || `Roll #${s.rollNo}`}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {s.className} {s.sectionName} · {s.board}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-slate-800 dark:text-slate-200">{s.parentName}</div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">{s.parentPhone || '—'}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {s.attendanceRate ?? 0}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {s.averageScore ?? 0}%
                    </td>
                    <td className="px-4 py-3"><StatusText status={s.feeStatus} /></td>
                    <td className="px-4 py-3"><StatusText status={s.status} /></td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => openEdit(s)}
                          aria-label={`Edit ${s.name}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => void handleDelete(s)}
                          aria-label={`Delete ${s.name}`}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 ml-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} title={editingId ? 'Edit Student Record' : 'Enroll New Student'} onClose={() => setModalOpen(false)} maxWidth="max-w-xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Admission Number" required>
              <input required value={form.admissionNo} onChange={(e) => setForm({ ...form, admissionNo: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Full Name" required>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Email">
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Class" required>
              <select
                value={form.className}
                onChange={(e) => {
                  const found = classes.find((c) => c.name === e.target.value);
                  setForm({ ...form, className: e.target.value, classId: found?.id || 'cls_10' });
                }}
                className={inputClassName}
              >
                {classes.length > 0
                  ? classes.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)
                  : ['Class 8', 'Class 9', 'Class 10', 'Class 12 Science'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Section" required>
              <input required maxLength={4} value={form.sectionName} onChange={(e) => setForm({ ...form, sectionName: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Roll Number" required>
              <input type="number" min={1} max={999} required value={form.rollNo} onChange={(e) => setForm({ ...form, rollNo: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Board" required>
              <select value={form.board} onChange={(e) => setForm({ ...form, board: e.target.value as BoardType })} className={inputClassName}>
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="STATE">State Board</option>
              </select>
            </Field>
            <Field label="Fee Status" required>
              <select value={form.feeStatus} onChange={(e) => setForm({ ...form, feeStatus: e.target.value as FeeStatus })} className={inputClassName}>
                <option value="PAID">Paid</option>
                <option value="PARTIAL">Partial</option>
                <option value="PENDING">Pending</option>
              </select>
            </Field>
            <Field label="Parent / Guardian Name" required>
              <input required value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Parent Phone">
              <input value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} placeholder="+91 ..." className={inputClassName} />
            </Field>
            <Field label="Attendance Rate (%)">
              <input type="number" min={0} max={100} value={form.attendanceRate} onChange={(e) => setForm({ ...form, attendanceRate: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Average Score (%)">
              <input type="number" min={0} max={100} value={form.averageScore} onChange={(e) => setForm({ ...form, averageScore: Number(e.target.value) })} className={inputClassName} />
            </Field>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editingId ? 'Save Changes' : 'Enroll Student'}</Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
