import { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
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
import { addMessage, fetchMessages, markMessageRead } from '@/src/services/db';
import { formatDateShort } from '@/src/utils/format';
import type { Message, UserRole } from '@/src/types';

export function MessagesPage() {
  const { user, profile, activeRole, isActualAdmin } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [composeOpen, setComposeOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    recipientName: 'Prof. Arvind Iyer',
    recipientRole: 'TEACHER' as UserRole,
    subject: '',
    body: '',
  });

  const load = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      setMessages(await fetchMessages(isActualAdmin && activeRole === 'ADMIN', user.uid));
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to load messages.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [user?.uid, isActualAdmin, activeRole]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    setSaving(true);
    try {
      await addMessage({
        senderId: user.uid,
        senderName: profile?.name || user.displayName || 'User',
        senderRole: activeRole,
        recipientId: user.uid,
        recipientName: form.recipientName.trim(),
        recipientRole: form.recipientRole,
        subject: form.subject.trim(),
        body: form.body.trim(),
        read: false,
      });
      setComposeOpen(false);
      setForm({ ...form, subject: '', body: '' });
      setToast({ msg: 'Message sent.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to send message.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Communication Center"
        description="Direct teacher-to-parent, faculty, and student messaging."
        actions={
          <Button size="sm" onClick={() => setComposeOpen(true)}>
            <Send className="w-3.5 h-3.5" />
            New Message
          </Button>
        }
      />

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : messages.length === 0 ? (
        <EmptyState icon={<MessageSquare className="w-5 h-5" />} title="No messages yet" description="Start a conversation with faculty, parents, or school administration." />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
          {messages.map((m) => (
            <div
              key={m.id}
              onClick={async () => {
                if (!m.read) {
                  await markMessageRead(m.id);
                  setMessages((p) => p.map((x) => (x.id === m.id ? { ...x, read: true } : x)));
                }
              }}
              className={`p-5 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${!m.read ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">
                    {m.senderName} ({m.senderRole}) → {m.recipientName} ({m.recipientRole})
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{m.subject}</h3>
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">{formatDateShort(m.createdAt)}</span>
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{m.body}</p>
            </div>
          ))}
        </div>
      )}

      <Modal open={composeOpen} title="Compose Message" onClose={() => setComposeOpen(false)}>
        <form onSubmit={handleSend} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Recipient Name" required>
              <input required value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Recipient Role">
              <select value={form.recipientRole} onChange={(e) => setForm({ ...form, recipientRole: e.target.value as UserRole })} className={inputClassName}>
                <option value="TEACHER">Teacher</option>
                <option value="PARENT">Parent</option>
                <option value="STUDENT">Student</option>
                <option value="ADMIN">Admin</option>
              </select>
            </Field>
          </div>
          <Field label="Subject" required>
            <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputClassName} />
          </Field>
          <Field label="Message" required>
            <textarea rows={4} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className={inputClassName} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setComposeOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Send</Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
