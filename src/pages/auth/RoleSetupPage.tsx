import { useState } from 'react';
import { BookOpen, GraduationCap, Users } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { BrandMark, Button, Field, inputClassName } from '@/src/components/common/UI';
import type { BoardType, UserRole } from '@/src/types';

export function RoleSetupPage() {
  const { user, completeRoleSetup, logout } = useAuth();
  const pending = (() => {
    try {
      const raw = sessionStorage.getItem('eduvanta_pending_role');
      return raw ? (JSON.parse(raw) as { role?: Exclude<UserRole, 'ADMIN'>; board?: BoardType; name?: string }) : null;
    } catch {
      return null;
    }
  })();
  const [name, setName] = useState(pending?.name || user?.displayName || '');
  const [role, setRole] = useState<Exclude<UserRole, 'ADMIN'>>(pending?.role || 'STUDENT');
  const [board, setBoard] = useState<BoardType>(pending?.board || 'CBSE');
  const [saving, setSaving] = useState(false);

  const roles: { id: Exclude<UserRole, 'ADMIN'>; label: string; desc: string; icon: typeof GraduationCap }[] = [
    { id: 'STUDENT', label: 'Student', desc: 'Courses, assignments, quizzes, attendance & results', icon: GraduationCap },
    { id: 'TEACHER', label: 'Teacher', desc: 'Classes, materials, grading, attendance & marks', icon: BookOpen },
    { id: 'PARENT', label: 'Parent', desc: 'Monitor child attendance, fees, results & notices', icon: Users },
  ];

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await completeRoleSetup(role, board, name);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <div className="max-w-lg w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8">
        <div className="flex items-center justify-between mb-6">
          <BrandMark />
          <button
            onClick={() => void logout()}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            Sign out
          </button>
        </div>

        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Complete your profile</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Choose how you will use EDUVANTA Academy. Admin roles are assigned by school leadership.
        </p>

        <form onSubmit={handleContinue} className="mt-6 space-y-5">
          <Field label="Display Name" required>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className={inputClassName}
            />
          </Field>

          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Select Role</span>
            <div className="grid grid-cols-1 gap-2.5">
              {roles.map((r) => {
                const Icon = r.icon;
                const active = role === r.id;
                return (
                  <button
                    type="button"
                    key={r.id}
                    onClick={() => setRole(r.id)}
                    className={`flex items-start gap-3 p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 dark:border-indigo-500'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">{r.label}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{r.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <Field label="Education Board" required>
            <select value={board} onChange={(e) => setBoard(e.target.value as BoardType)} className={inputClassName}>
              <option value="CBSE">CBSE</option>
              <option value="ICSE">ICSE</option>
              <option value="STATE">State Board</option>
            </select>
          </Field>

          <Button type="submit" loading={saving} className="w-full py-2.5">
            Enter Workspace
          </Button>
        </form>
      </div>
    </div>
  );
}
