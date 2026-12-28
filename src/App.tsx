import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/src/components/common/ErrorBoundary';
import { BrandMark } from '@/src/components/common/UI';
import { AppShell } from '@/src/components/layout/AppShell';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { ThemeProvider } from '@/src/contexts/ThemeContext';
import { AcademicsPage } from '@/src/pages/AcademicsPage';
import { AnnouncementsPage } from '@/src/pages/AnnouncementsPage';
import { AssignmentsPage } from '@/src/pages/AssignmentsPage';
import { AttendancePage } from '@/src/pages/AttendancePage';
import { LoginPage } from '@/src/pages/auth/LoginPage';
import { RoleSetupPage } from '@/src/pages/auth/RoleSetupPage';
import { CoursesPage } from '@/src/pages/CoursesPage';
import { DashboardPage } from '@/src/pages/DashboardPage';
import { EventsPage } from '@/src/pages/EventsPage';
import { ExaminationsPage } from '@/src/pages/ExaminationsPage';
import { FeesPage } from '@/src/pages/FeesPage';
import { MessagesPage } from '@/src/pages/MessagesPage';
import { ReportsPage } from '@/src/pages/ReportsPage';
import { SettingsPage } from '@/src/pages/SettingsPage';
import { StudentsPage } from '@/src/pages/StudentsPage';
import { TeachersPage } from '@/src/pages/TeachersPage';
import { TimetablePage } from '@/src/pages/TimetablePage';
import type { UserRole } from '@/src/types';

function RoleRoute({ allowed, children }: { allowed: UserRole[]; children: ReactNode }) {
  const { activeRole } = useAuth();
  if (!allowed.includes(activeRole)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

function AuthenticatedApp() {
  const { user, authReady, needsRoleSetup } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 gap-4">
        <BrandMark />
        <div className="w-40 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div className="w-1/2 h-full bg-indigo-600 animate-pulse rounded-full" />
        </div>
      </div>
    );
  }

  if (!user || !user.emailVerified) {
    return <LoginPage />;
  }

  if (needsRoleSetup) {
    return <RoleSetupPage />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route
          path="/students"
          element={
            <RoleRoute allowed={['ADMIN', 'TEACHER']}>
              <StudentsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/teachers"
          element={
            <RoleRoute allowed={['ADMIN']}>
              <TeachersPage />
            </RoleRoute>
          }
        />
        <Route
          path="/academics"
          element={
            <RoleRoute allowed={['ADMIN']}>
              <AcademicsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/courses"
          element={
            <RoleRoute allowed={['ADMIN', 'TEACHER', 'STUDENT']}>
              <CoursesPage />
            </RoleRoute>
          }
        />
        <Route path="/assignments" element={<AssignmentsPage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/examinations" element={<ExaminationsPage />} />
        <Route path="/timetable" element={<TimetablePage />} />
        <Route
          path="/fees"
          element={
            <RoleRoute allowed={['ADMIN', 'PARENT', 'STUDENT']}>
              <FeesPage />
            </RoleRoute>
          }
        />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/announcements" element={<AnnouncementsPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route
          path="/reports"
          element={
            <RoleRoute allowed={['ADMIN', 'TEACHER']}>
              <ReportsPage />
            </RoleRoute>
          }
        />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AuthenticatedApp />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
