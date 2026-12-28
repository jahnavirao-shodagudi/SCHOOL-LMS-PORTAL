import { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, Lock, Mail, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { BrandMark, Button, Field, inputClassName } from '@/src/components/common/UI';
import type { BoardType, UserRole } from '@/src/types';

type AuthMode = 'LOGIN' | 'REGISTER' | 'RESET';

const HERO_IMAGE = '/src/assets/images/login_campus_hero_1798432125398.jpg';

export function LoginPage() {
  const {
    user,
    emailNeedsVerification,
    signInWithGoogle,
    loginWithEmail,
    registerWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
    authError,
    clearAuthError,
  } = useAuth();
  const [mode, setMode] = useState<AuthMode>('LOGIN');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Exclude<UserRole, 'ADMIN'>>('STUDENT');
  const [board, setBoard] = useState<BoardType>('CBSE');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    clearAuthError();
    setBusy(true);
    try {
      if (mode === 'LOGIN') {
        await loginWithEmail(email, password);
      } else if (mode === 'REGISTER') {
        await registerWithEmail(name, email, password, role, board);
        setNotice('Verification link sent to your email. Please verify before signing in.');
        setMode('LOGIN');
      } else {
        await sendPasswordReset(email);
        setNotice('If an account exists for that email, a password reset link has been sent.');
        setMode('LOGIN');
      }
    } catch {
      // authError already set in context
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setNotice(null);
    clearAuthError();
    setGoogleBusy(true);
    try {
      await signInWithGoogle();
    } catch {
      // handled in context
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-slate-950">
      {/* Left Visual Column */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 overflow-hidden bg-navy-900">
        {!imgFailed ? (
          <img
            src={HERO_IMAGE}
            alt="Modern Indian school atrium illuminated by natural morning light"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-navy-950 via-navy-800 to-indigo-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/92 via-navy-950/45 to-navy-950/25" />

        <div className="relative z-10 flex flex-col justify-between w-full p-10 xl:p-14">
          <BrandMark light />

          <div className="max-w-xl">
            <p className="text-sm font-medium text-indigo-200 tracking-wide">
              CBSE · ICSE · State Board Edition
            </p>
            <h1 className="mt-3 text-4xl xl:text-5xl font-bold tracking-tight text-white leading-[1.1]">
              Empowering Education. Connecting Futures.
            </h1>
            <p className="mt-4 text-base text-slate-200 leading-relaxed max-w-lg">
              One structured academic platform uniting school administrators, faculty, students, and
              parents around live attendance, coursework, examinations, and INR fee records.
            </p>

            <div className="mt-10 pt-8 border-t border-white/15 grid grid-cols-2 gap-6 text-white">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-indigo-300 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold">Role-Based Security</div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    Protected student &amp; parent data access enforced in Firestore rules.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <GraduationCap className="w-5 h-5 text-indigo-300 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold">Complete Academic Loop</div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    Courses, assignments, attendance, report cards, and fee receipts.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-14 bg-white dark:bg-slate-950">
        <div className="w-full max-w-md mx-auto">
          <div className="lg:hidden mb-8">
            <BrandMark />
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {mode === 'LOGIN' && 'Sign in to your portal'}
              {mode === 'REGISTER' && 'Create your school account'}
              {mode === 'RESET' && 'Reset your password'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              {mode === 'LOGIN' && 'Access your role workspace for EDUVANTA Academy.'}
              {mode === 'REGISTER' && 'Register as a Teacher, Student, or Parent.'}
              {mode === 'RESET' && 'Enter your registered email to receive a reset link.'}
            </p>
          </div>

          {emailNeedsVerification && user ? (
            <div className="mt-6 space-y-4">
              <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-sm text-amber-800 dark:text-amber-200 space-y-1.5">
                <div className="font-semibold">Verify your email address</div>
                <p className="text-xs leading-relaxed">
                  We sent a verification link to <span className="font-mono">{user.email}</span>. Click that link, then press the button below to enter your portal.
                </p>
              </div>
              {notice && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-700 dark:text-emerald-300">
                  {notice}
                </div>
              )}
              {authError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300">
                  {authError}
                </div>
              )}
              <Button
                type="button"
                loading={busy}
                className="w-full py-2.5"
                onClick={async () => {
                  setBusy(true);
                  setNotice(null);
                  try {
                    const ok = await refreshVerificationStatus();
                    if (!ok) setNotice('Not verified yet. Please click the link in your inbox and try again.');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                I have verified — Continue
              </Button>
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await resendVerificationEmail();
                      setNotice('Verification email resent.');
                    } catch {
                      // error shown above
                    }
                  }}
                  className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Resend verification email
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  Use another account
                </button>
              </div>
            </div>
          ) : (
            <>
              {authError && (
                <div className="mt-5 p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 leading-relaxed space-y-2">
                  <div>{authError}</div>
                  {authError.toLowerCase().includes('not yet enabled') && (
                    <a
                      href="https://console.firebase.google.com/project/dynamic-segment-v4cnq/authentication/providers"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block font-semibold underline"
                    >
                      Open Firebase Sign-in Providers
                    </a>
                  )}
                </div>
              )}

              {notice && (
                <div className="mt-5 p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{notice}</span>
                </div>
              )}

          {/* Primary Google Sign-In */}
          <div className="mt-7">
            <Button
              type="button"
              variant="secondary"
              loading={googleBusy}
              onClick={handleGoogle}
              className="w-full py-2.5 text-sm font-semibold border-slate-300 dark:border-slate-700"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Google
            </Button>
          </div>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span className="text-xs text-slate-400">or with email</span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'REGISTER' && (
              <>
                <Field label="Full Name" required>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className={inputClassName}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Role" required>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as Exclude<UserRole, 'ADMIN'>)}
                      className={inputClassName}
                    >
                      <option value="STUDENT">Student</option>
                      <option value="TEACHER">Teacher</option>
                      <option value="PARENT">Parent</option>
                    </select>
                  </Field>
                  <Field label="Board" required>
                    <select
                      value={board}
                      onChange={(e) => setBoard(e.target.value as BoardType)}
                      className={inputClassName}
                    >
                      <option value="CBSE">CBSE</option>
                      <option value="ICSE">ICSE</option>
                      <option value="STATE">State Board</option>
                    </select>
                  </Field>
                </div>
              </>
            )}

            <Field label="Email Address" required>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@school.edu.in"
                  className={`${inputClassName} pl-9`}
                />
              </div>
            </Field>

            {mode !== 'RESET' && (
              <Field label="Password" required>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className={`${inputClassName} pl-9`}
                  />
                </div>
              </Field>
            )}

            {mode === 'LOGIN' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setMode('RESET');
                  }}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <Button type="submit" loading={busy} className="w-full py-2.5">
              {mode === 'LOGIN' && 'Sign In'}
              {mode === 'REGISTER' && 'Create Account'}
              {mode === 'RESET' && 'Send Reset Link'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          <div className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
            {mode === 'LOGIN' ? (
              <>
                New to EDUVANTA?{' '}
                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setMode('REGISTER');
                  }}
                  className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setMode('LOGIN');
                }}
                className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Back to sign in
              </button>
            )}
          </div>
            </>
          )}

          {/* Supported Portal Roles Info */}
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Four Integrated Portals
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>School Admin</span>
              </div>
              <div className="flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Faculty &amp; Teachers</span>
              </div>
              <div className="flex items-center gap-2">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Students &amp; LMS</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Parents Portal</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed pt-1">
              To sign in as a Teacher, Student, or Parent with another account, use <strong>Continue with Google</strong> and select that account (or enable Email/Password in Firebase Console first). Adding a teacher in the Admin directory creates a profile only, not a login password.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
