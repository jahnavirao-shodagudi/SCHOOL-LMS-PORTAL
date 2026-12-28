import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, MapPin, Plus, Trash2 } from 'lucide-react';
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
import { addEvent, deleteEvent, fetchEvents } from '@/src/services/db';
import { formatDateShort } from '@/src/utils/format';
import type { AudienceType, EventCategory, SchoolEvent } from '@/src/types';

export function EventsPage() {
  const { activeRole, isActualAdmin } = useAuth();
  const isAdmin = isActualAdmin && activeRole === 'ADMIN';
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [catFilter, setCatFilter] = useState<'ALL' | EventCategory>('ALL');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    eventDate: '2027-02-10',
    category: 'ACADEMIC' as EventCategory,
    location: 'Main Auditorium',
    audience: 'ALL' as AudienceType,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchEvents(isAdmin, activeRole);
      setEvents(list.sort((a, b) => a.eventDate.localeCompare(b.eventDate)));
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to load events.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [isAdmin, activeRole]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addEvent(form);
      setModalOpen(false);
      setForm({ ...form, title: '', description: '' });
      setToast({ msg: 'Event added to calendar.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to add event.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const filtered = catFilter === 'ALL' ? events : events.filter((ev) => ev.category === catFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Calendar & Events"
        description="School milestones, PTMs, sports fixtures, holidays, and cultural programs."
        actions={
          isAdmin && (
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Add Event
            </Button>
          )
        }
      />

      <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit overflow-x-auto max-w-full">
        {(['ALL', 'ACADEMIC', 'PTM', 'SPORTS', 'CULTURAL', 'HOLIDAY'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setCatFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              catFilter === cat ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {cat === 'ALL' ? 'All' : cat.charAt(0) + cat.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<CalendarDays className="w-5 h-5" />} title="No events scheduled" description="Upcoming school calendar items will be displayed here." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((ev) => (
            <div key={ev.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="text-xs font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {formatDateShort(ev.eventDate)} · {ev.category}
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">{ev.title}</h3>
                {ev.description && <p className="text-sm text-slate-600 dark:text-slate-400">{ev.description}</p>}
                <div className="text-xs text-slate-500 flex items-center gap-1.5 pt-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{ev.location}</span>
                </div>
              </div>
              {isAdmin && (
                <button
                  onClick={async () => {
                    await deleteEvent(ev.id);
                    setEvents((p) => p.filter((x) => x.id !== ev.id));
                  }}
                  aria-label="Delete event"
                  className="text-slate-400 hover:text-rose-600 h-fit cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title="Add School Event" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Event Title" required>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClassName} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Date" required>
              <input type="date" required value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Category" required>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as EventCategory })} className={inputClassName}>
                <option value="ACADEMIC">Academic</option>
                <option value="PTM">PTM</option>
                <option value="SPORTS">Sports</option>
                <option value="CULTURAL">Cultural</option>
                <option value="HOLIDAY">Holiday</option>
              </select>
            </Field>
          </div>
          <Field label="Location" required>
            <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={inputClassName} />
          </Field>
          <Field label="Description">
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClassName} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Add Event</Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
