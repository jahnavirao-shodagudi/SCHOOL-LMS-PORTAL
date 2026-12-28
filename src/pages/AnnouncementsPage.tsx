import { useCallback, useEffect, useState } from 'react';
import { Megaphone, Pin, Plus, Trash2 } from 'lucide-react';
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
import { addAnnouncement, deleteAnnouncement, fetchAnnouncements } from '@/src/services/db';
import { formatDateShort } from '@/src/utils/format';
import type { Announcement, AudienceType } from '@/src/types';

export function AnnouncementsPage() {
  const { user, profile, activeRole, isActualAdmin } = useAuth();
  const isStaff = activeRole === 'ADMIN' || activeRole === 'TEACHER';

  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    title: '',
    body: '',
    audience: 'ALL' as AudienceType,
    targetClass: '',
    priority: 'NORMAL' as 'NORMAL' | 'HIGH',
    pinned: false,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAnnouncements(isActualAdmin && activeRole === 'ADMIN', activeRole);
      setItems(list.sort((a, b) => Number(b.pinned) - Number(a.pinned)));
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to load notices.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [isActualAdmin, activeRole]);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    setSaving(true);
    try {
      await addAnnouncement({
        title: form.title.trim(),
        body: form.body.trim(),
        audience: form.audience,
        targetClass: form.targetClass.trim() || undefined,
        authorId: user.uid,
        authorName: profile?.name || user.displayName || 'School Admin',
        priority: form.priority,
        pinned: form.pinned,
      });
      setModalOpen(false);
      setForm({ title: '', body: '', audience: 'ALL', targetClass: '', priority: 'NORMAL', pinned: false });
      setToast({ msg: 'Notice published.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Could not publish notice.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Digital Notice Board"
        description="Official circulars, academic notices, and targeted class announcements."
        actions={
          isStaff && (
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Publish Notice
            </Button>
          )
        }
      />

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState icon={<Megaphone className="w-5 h-5" />} title="No notices published" description="School circulars and updates will appear here." />
      ) : (
        <div className="space-y-4">
          {items.map((a) => (
            <article key={a.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    {a.pinned && <Pin className="w-3.5 h-3.5 text-indigo-600" />}
                    <span>Audience: {a.audience}</span>
                    {a.targetClass && <span>· {a.targetClass}</span>}
                    <span>· {formatDateShort(a.createdAt)}</span>
                  </div>
                  <h2 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">{a.title}</h2>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {a.priority === 'HIGH' && <StatusText status="HIGH" />}
                  {(activeRole === 'ADMIN' || a.authorId === user?.uid) && (
                    <button
                      onClick={async () => {
                        await deleteAnnouncement(a.id);
                        setItems((p) => p.filter((x) => x.id !== a.id));
                      }}
                      aria-label="Delete notice"
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">{a.body}</p>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                Published by {a.authorName}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title="Publish School Notice" onClose={() => setModalOpen(false)}>
        <form onSubmit={handlePublish} className="space-y-4">
          <Field label="Title" required>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClassName} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Audience">
              <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value as AudienceType })} className={inputClassName}>
                <option value="ALL">All Users</option>
                <option value="TEACHER">Teachers</option>
                <option value="STUDENT">Students</option>
                <option value="PARENT">Parents</option>
              </select>
            </Field>
            <Field label="Priority">
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as 'NORMAL' | 'HIGH' })} className={inputClassName}>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High Priority</option>
              </select>
            </Field>
          </div>
          <Field label="Target Class (optional)">
            <input value={form.targetClass} onChange={(e) => setForm({ ...form, targetClass: e.target.value })} placeholder="Class 10" className={inputClassName} />
          </Field>
          <Field label="Notice Body" required>
            <textarea rows={4} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className={inputClassName} />
          </Field>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} />
            Pin to top of notice board
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Publish</Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
