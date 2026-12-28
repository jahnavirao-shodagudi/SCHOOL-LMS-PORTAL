import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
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
import { addTeacher, deleteTeacher, fetchTeachers, updateTeacher } from '@/src/services/db';
import type { Teacher } from '@/src/types';

const emptyTeacher = {
  employeeId: '',
  name: '',
  email: '',
  qualification: '',
  phone: '',
  subjectNames: '',
  classNames: '',
  experienceYears: 5,
  status: 'ACTIVE' as Teacher['status'],
};

export function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyTeacher);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setTeachers(await fetchTeachers());
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Could not load teachers.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.employeeId.toLowerCase().includes(q) ||
        (t.subjectNames || []).some((s) => s.toLowerCase().includes(q)),
    );
  }, [teachers, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyTeacher, employeeId: `EMP-${110 + teachers.length * 3}` });
    setModalOpen(true);
  };

  const openEdit = (t: Teacher) => {
    setEditingId(t.id);
    setForm({
      employeeId: t.employeeId,
      name: t.name,
      email: t.email,
      qualification: t.qualification,
      phone: t.phone || '',
      subjectNames: (t.subjectNames || []).join(', '),
      classNames: (t.classNames || []).join(', '),
      experienceYears: t.experienceYears ?? 0,
      status: t.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        employeeId: form.employeeId.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        qualification: form.qualification.trim(),
        phone: form.phone.trim() || undefined,
        subjectNames: form.subjectNames.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 15),
        classNames: form.classNames.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 15),
        experienceYears: Number(form.experienceYears),
        status: form.status,
      };
      if (editingId) {
        await updateTeacher(editingId, payload);
        setToast({ msg: 'Faculty profile updated.', type: 'success' });
      } else {
        await addTeacher(payload);
        setToast({ msg: 'Teacher added successfully.', type: 'success' });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Save failed.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t: Teacher) => {
    try {
      await deleteTeacher(t.id);
      setTeachers((prev) => prev.filter((item) => item.id !== t.id));
      setToast({ msg: `Removed ${t.name}.`, type: 'success' });
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Delete failed.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculty & Teachers"
        description="Manage faculty profiles, subject allocations, and assigned class cohorts."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add Teacher
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, ID, or subject..."
          className={`${inputClassName} pl-9`}
        />
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No teachers registered"
          description="Add faculty members and map them to subjects and classes."
          action={<Button size="sm" onClick={openCreate}>Add First Teacher</Button>}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 bg-slate-50/70 dark:bg-slate-900">
                  <th className="px-4 py-3">Employee ID</th>
                  <th className="px-4 py-3">Faculty Member</th>
                  <th className="px-4 py-3">Qualification</th>
                  <th className="px-4 py-3">Subjects</th>
                  <th className="px-4 py-3">Classes</th>
                  <th className="px-4 py-3 text-right">Experience</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">{t.employeeId}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-white">{t.name}</div>
                      <div className="text-xs text-slate-500">{t.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{t.qualification}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {(t.subjectNames || []).join(' · ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {(t.classNames || []).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {t.experienceYears ?? 0} yrs
                    </td>
                    <td className="px-4 py-3"><StatusText status={t.status} /></td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button onClick={() => openEdit(t)} aria-label="Edit teacher" className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => void handleDelete(t)} aria-label="Delete teacher" className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 ml-1 cursor-pointer">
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

      <Modal open={modalOpen} title={editingId ? 'Edit Teacher' : 'Add Faculty Member'} onClose={() => setModalOpen(false)} maxWidth="max-w-xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Employee ID" required>
              <input required value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Full Name" required>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Email" required>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Phone">
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 ..." className={inputClassName} />
            </Field>
            <Field label="Qualification" required>
              <input required value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} placeholder="M.Sc., B.Ed." className={inputClassName} />
            </Field>
            <Field label="Experience (Years)">
              <input type="number" min={0} max={60} value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Subjects (comma-separated)">
              <input value={form.subjectNames} onChange={(e) => setForm({ ...form, subjectNames: e.target.value })} placeholder="Mathematics, Physics" className={inputClassName} />
            </Field>
            <Field label="Assigned Classes (comma-separated)">
              <input value={form.classNames} onChange={(e) => setForm({ ...form, classNames: e.target.value })} placeholder="Class 10, Class 12 Science" className={inputClassName} />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Teacher['status'] })} className={inputClassName}>
                <option value="ACTIVE">Active</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editingId ? 'Save Changes' : 'Add Teacher'}</Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
