import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider, PRESET_TEACHER_EMAILS } from '@/src/lib/firebase';
import { createUserProfile, getUserProfile, updateUserProfile } from '@/src/services/db';
import type { BoardType, UserProfile, UserRole } from '@/src/types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isActualAdmin: boolean;
  activeRole: UserRole;
  setPreviewRole: (role: UserRole) => void;
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    name: string,
    email: string,
    password: string,
    role: Exclude<UserRole, 'ADMIN'>,
    board: BoardType,
  ) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  saveProfileUpdates: (data: Partial<Pick<UserProfile, 'name' | 'schoolName' | 'board' | 'phone'>>) => Promise<void>;
  needsRoleSetup: boolean;
  emailNeedsVerification: boolean;
  completeRoleSetup: (role: Exclude<UserRole, 'ADMIN'>, board: BoardType, name: string) => Promise<void>;
  authError: string | null;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function friendlyAuthMessage(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please verify your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in your Firebase Console. Sign in with Google now, or enable Email/Password under Authentication → Sign-in method.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing sign-in.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This preview domain is not authorized in Firebase Authentication. Add this host under Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase Authentication. Please check your connection and try again.';
    case 'auth/configuration-not-found':
      return 'Firebase Authentication is not configured for this sign-in method yet.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [needsRoleSetup, setNeedsRoleSetup] = useState(false);
  const [emailNeedsVerification, setEmailNeedsVerification] = useState(false);
  const [previewRole, setPreviewRoleState] = useState<UserRole | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const isBootstrappedAdmin = Boolean(
    user?.email && user.emailVerified && user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
  );
  const isActualAdmin = isBootstrappedAdmin || profile?.role === 'ADMIN';
  const activeRole: UserRole = isActualAdmin
    ? previewRole || 'ADMIN'
    : (profile?.role || 'STUDENT');

  const hydrateUserProfile = async (firebaseUser: User) => {
    try {
      const existing = await getUserProfile(firebaseUser.uid);
      if (existing) {
        setProfile(existing);
        setNeedsRoleSetup(false);
      } else if (firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
        const newProfile: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'> = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName || 'School Administrator',
          role: 'ADMIN',
          schoolName: 'EDUVANTA Academy, Bengaluru',
          board: 'CBSE',
          phone: '+91 80 4120 9800',
          active: true,
        };
        await createUserProfile(firebaseUser.uid, newProfile);
        setProfile({ id: firebaseUser.uid, ...newProfile });
        setNeedsRoleSetup(false);
      } else if (
        firebaseUser.email &&
        PRESET_TEACHER_EMAILS.includes(firebaseUser.email.toLowerCase())
      ) {
        const newProfile: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'> = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName || 'Faculty Member',
          role: 'TEACHER',
          schoolName: 'EDUVANTA Academy, Bengaluru',
          board: 'CBSE',
          active: true,
        };
        await createUserProfile(firebaseUser.uid, newProfile);
        setProfile({ id: firebaseUser.uid, ...newProfile });
        setNeedsRoleSetup(false);
      } else {
        setProfile(null);
        setNeedsRoleSetup(true);
      }
    } catch (err) {
      console.error('Failed to load user profile:', err);
      setAuthError('Could not load your account profile. Please try refreshing.');
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setPreviewRoleState(null);
      if (!firebaseUser) {
        setProfile(null);
        setNeedsRoleSetup(false);
        setEmailNeedsVerification(false);
        setAuthReady(true);
        return;
      }
      if (!firebaseUser.emailVerified) {
        setProfile(null);
        setNeedsRoleSetup(false);
        setEmailNeedsVerification(true);
        setAuthReady(true);
        return;
      }
      setEmailNeedsVerification(false);
      await hydrateUserProfile(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(friendlyAuthMessage(err));
      throw err;
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        setAuthError('Please verify your email address from your inbox before accessing school records.');
      }
    } catch (err) {
      setAuthError(friendlyAuthMessage(err));
      throw err;
    }
  };

  const registerWithEmail = async (
    name: string,
    email: string,
    password: string,
    role: Exclude<UserRole, 'ADMIN'>,
    board: BoardType,
  ) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await sendEmailVerification(cred.user);
      // Store selected role in sessionStorage purely until email verification completes on next login
      sessionStorage.setItem('eduvanta_pending_role', JSON.stringify({ role, board, name: name.trim() }));
    } catch (err) {
      setAuthError(friendlyAuthMessage(err));
      throw err;
    }
  };

  const completeRoleSetup = async (
    role: Exclude<UserRole, 'ADMIN'>,
    board: BoardType,
    name: string,
  ) => {
    if (!user || !user.email) return;
    setAuthError(null);
    const newProfile: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'> = {
      uid: user.uid,
      email: user.email,
      name: name.trim() || user.displayName || 'EDUVANTA Member',
      role,
      schoolName: 'EDUVANTA Academy, Bengaluru',
      board,
      active: true,
    };
    await createUserProfile(user.uid, newProfile);
    setProfile({ id: user.uid, ...newProfile });
    setNeedsRoleSetup(false);
    sessionStorage.removeItem('eduvanta_pending_role');
  };

  const sendPasswordReset = async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      setAuthError(friendlyAuthMessage(err));
      throw err;
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      setAuthError(friendlyAuthMessage(err));
      throw err;
    }
  };

  const refreshVerificationStatus = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthError(null);
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    if (refreshed.emailVerified) {
      setUser(refreshed);
      setEmailNeedsVerification(false);
      await hydrateUserProfile(refreshed);
      return true;
    }
    return false;
  };

  const logout = async () => {
    setPreviewRoleState(null);
    setEmailNeedsVerification(false);
    await signOut(auth);
  };

  const saveProfileUpdates = async (
    data: Partial<Pick<UserProfile, 'name' | 'schoolName' | 'board' | 'phone'>>,
  ) => {
    if (!user || !profile) return;
    await updateUserProfile(user.uid, data);
    setProfile({ ...profile, ...data });
  };

  const setPreviewRole = (role: UserRole) => {
    if (isActualAdmin) {
      setPreviewRoleState(role);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isActualAdmin,
        activeRole,
        setPreviewRole,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        refreshVerificationStatus,
        logout,
        saveProfileUpdates,
        needsRoleSetup,
        emailNeedsVerification,
        completeRoleSetup,
        authError,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
