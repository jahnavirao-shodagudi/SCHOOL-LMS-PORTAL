import { useCallback, useEffect, useState } from 'react';
import { Clock, Plus, Trash2 } from 'lucide-react';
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
import { addTimetableSlot, deleteTimetableSlot, fetchTimetables } from '@/src/services/db';
import type { DayOfWeek, TimetableSlot } from '@/src/types';

const DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function TimetablePage() {
  const { activeRole } = useAuth();
  const isAdmin = activeRole === 'ADMIN';
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    className: 'Class 10',
    day: 'Mon' as DayOfWeek,
    periodNo: 1,
    startTime: '08:30',
    endTime: '09:15',
    subjectName: 'Mathematics',
    teacherName: 'Prof. Arvind Iyer',
    roomNo: 'A-102',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSlots(await fetchTimetables());
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to load timetable.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addTimetableSlot({ ...form, periodNo: Number(form.periodNo) });
      setModalOpen(false);
      setToast({ msg: 'Timetable slot added.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Could not add slot.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const visibleDays = selectedDay === 'ALL' ? DAYS : [selectedDay];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interactive Timetable"
        description="Weekly class schedules, room allocations, and faculty periods."
        actions={
          isAdmin && (
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Add Period
            </Button>
          )
        }
      />

      <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit overflow-x-auto max-w-full">
        {(['ALL', ...DAYS] as const).map((day) => (
          <button
            key={day}
            onClick={() => setSelectedDay(day)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              selectedDay === day ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {day === 'ALL' ? 'All Days' : day}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : slots.length === 0 ? (
        <EmptyState icon={<Clock className="w-5 h-5" />} title="No timetable entries" description="Add weekly periods to populate student and teacher schedules." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleDays.map((day) => {
            const daySlots = slots.filter((s) => s.day === day).sort((a, b) => a.periodNo - b.periodNo);
            return (
              <div key={day} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">{day}</span>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">{daySlots.length} periods</span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {daySlots.length === 0 ? (
                    <div className="p-5 text-xs text-slate-400">No classes scheduled.</div>
                  ) : (
                    daySlots.map((slot) => (
                      <div key={slot.id} className="px-4 py-3 flex items-start justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">{slot.subjectName}</div>
                          <div className="text-xs text-slate-500">{slot.teacherName} · {slot.className}</div>
                          <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                            P{slot.periodNo} · {slot.startTime}–{slot.endTime} · Room {slot.roomNo || '—'}
                          </div>
                        </div>
                        {isAdmin && (
                          <button
                            onClick={async () => {
                              await deleteTimetableSlot(slot.id);
                              setSlots((p) => p.filter((x) => x.id !== slot.id));
                            }}
                            aria-label="Remove period"
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} title="Add Timetable Period" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Class" required>
              <input required value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Day" required>
              <select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value as DayOfWeek })} className={inputClassName}>
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="Period #" required>
              <input type="number" min={1} max={12} required value={form.periodNo} onChange={(e) => setForm({ ...form, periodNo: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Room">
              <input value={form.roomNo} onChange={(e) => setForm({ ...form, roomNo: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Start Time" required>
              <input type="time" required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="End Time" required>
              <input type="time" required value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className={inputClassName} />
            </Field>
          </div>
          <Field label="Subject" required>
            <input required value={form.subjectName} onChange={(e) => setForm({ ...form, subjectName: e.target.value })} className={inputClassName} />
          </Field>
          <Field label="Teacher" required>
            <input required value={form.teacherName} onChange={(e) => setForm({ ...form, teacherName: e.target.value })} className={inputClassName} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Period</Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
