import { useState } from 'react';
import { Moon, Save, ShieldCheck, Sun } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/contexts/ThemeContext';
import { Button, Field, inputClassName, PageHeader, Toast } from '@/src/components/common/UI';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '@/src/lib/firebase';
import type { BoardType } from '@/src/types';

export function SettingsPage() {
  const { user, profile, activeRole, isActualAdmin, saveProfileUpdates } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [name, setName] = useState(profile?.name || user?.displayName || '');
  const [schoolName, setSchoolName] = useState(profile?.schoolName || 'EDUVANTA Academy, Bengaluru');
  const [board, setBoard] = useState<BoardType>(profile?.board || 'CBSE');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfileUpdates({ name: name.trim(), schoolName: schoolName.trim(), board, phone: phone.trim() });
      setToast({ msg: 'Profile updated in Firestore.', type: 'success' });
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to update profile.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Profile & Settings"
        description="Manage your account details, education board preference, and display theme."
      />

      <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name" required>
            <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClassName} />
          </Field>
          <Field label="Email Address">
            <input disabled value={user?.email || ''} className={`${inputClassName} opacity-60 cursor-not-allowed`} />
          </Field>
          <Field label="School / Campus Name">
            <input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className={inputClassName} />
          </Field>
          <Field label="Board Affiliation">
            <select value={board} onChange={(e) => setBoard(e.target.value as BoardType)} className={inputClassName}>
              <option value="CBSE">CBSE</option>
              <option value="ICSE">ICSE</option>
              <option value="STATE">State Board</option>
            </select>
          </Field>
          <Field label="Phone Number">
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 ..." className={inputClassName} />
          </Field>
          <Field label="Assigned Role">
            <input
              disabled
              value={`${activeRole}${isActualAdmin && activeRole !== 'ADMIN' ? ' (Admin preview)' : ''}`}
              className={`${inputClassName} opacity-60 cursor-not-allowed font-mono`}
            />
          </Field>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
          <Button type="submit" loading={saving}>
            <Save className="w-4 h-4" />
            Save Profile
          </Button>
        </div>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Appearance</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Switch between Light and Dark mode across all portals.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={toggleTheme}>
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </Button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Connected Cloud Database
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono space-y-1">
          <div>Project ID: {FIREBASE_PROJECT_ID}</div>
          <div>Database ID: {FIRESTORE_DATABASE_ID}</div>
          <div>Auth Status: {user?.emailVerified ? 'Verified session' : 'Verification pending'}</div>
        </div>
      </div>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
