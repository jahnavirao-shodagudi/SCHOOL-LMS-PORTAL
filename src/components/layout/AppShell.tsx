import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCheck,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/contexts/ThemeContext';
import { BrandMark } from '@/src/components/common/UI';
import { fetchNotifications, markNotificationRead } from '@/src/services/db';
import { cn, formatDateShort, getInitials } from '@/src/utils/format';
import type { AppNotification, UserRole } from '@/src/types';

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] },
  { label: 'Students', to: '/students', icon: GraduationCap, roles: ['ADMIN', 'TEACHER'] },
  { label: 'Teachers', to: '/teachers', icon: Users, roles: ['ADMIN'] },
  { label: 'Classes & Subjects', to: '/academics', icon: BookOpen, roles: ['ADMIN'] },
  { label: 'Courses & Library', to: '/courses', icon: BookOpen, roles: ['ADMIN', 'TEACHER', 'STUDENT'] },
  { label: 'Assignments', to: '/assignments', icon: FileText, roles: ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] },
  { label: 'Attendance', to: '/attendance', icon: ClipboardCheck, roles: ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] },
  { label: 'Exams & Results', to: '/examinations', icon: BarChart3, roles: ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] },
  { label: 'Timetable', to: '/timetable', icon: Clock, roles: ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] },
  { label: 'Fees & Receipts', to: '/fees', icon: CreditCard, roles: ['ADMIN', 'PARENT', 'STUDENT'] },
  { label: 'Calendar & Events', to: '/events', icon: CalendarDays, roles: ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] },
  { label: 'Notice Board', to: '/announcements', icon: Megaphone, roles: ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] },
  { label: 'Messages', to: '/messages', icon: MessageSquare, roles: ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] },
  { label: 'Reports', to: '/reports', icon: Calendar, roles: ['ADMIN', 'TEACHER'] },
  { label: 'Profile & Settings', to: '/settings', icon: Settings, roles: ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, profile, activeRole, isActualAdmin, setPreviewRole, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(activeRole));
  const currentNav = visibleNav.find((item) => location.pathname.startsWith(item.to)) || NAV_ITEMS[0];
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!user?.uid) return;
    let mounted = true;
    fetchNotifications(isActualAdmin, user.uid)
      .then((list) => {
        if (mounted) setNotifications(list);
      })
      .catch(() => {
        // Non-fatal in notification popover
      });
    return () => {
      mounted = false;
    };
  }, [user?.uid, isActualAdmin, location.pathname]);

  const handleMarkRead = async (n: AppNotification) => {
    if (!n.read) {
      await markNotificationRead(n.id);
      setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
    }
    if (n.link) {
      setNotifOpen(false);
      navigate(n.link);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    navigate(`/courses?q=${encodeURIComponent(q)}`);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <BrandMark />
        <button
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100',
                )
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {isActualAdmin && (
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-2 mb-1.5">
            Preview Portal View
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] as UserRole[]).map((role) => (
              <button
                key={role}
                onClick={() => {
                  setPreviewRole(role);
                  navigate('/dashboard');
                }}
                className={cn(
                  'px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap',
                  activeRole === role
                    ? 'bg-white dark:bg-slate-950 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
                )}
              >
                {role.charAt(0) + role.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 max-w-[82vw] bg-white dark:bg-slate-900 h-full shadow-xl border-r border-slate-200 dark:border-slate-800">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 whitespace-nowrap">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">EDUVANTA</span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">{currentNav.label}</span>
              <span className="hidden md:inline text-xs text-slate-400 dark:text-slate-500">·</span>
              <span className="hidden md:inline text-xs text-slate-500 dark:text-slate-400">
                {activeRole.charAt(0) + activeRole.slice(1).toLowerCase()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <form onSubmit={handleSearch} className="hidden md:block relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search courses..."
                className="w-52 lg:w-64 pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 outline-none"
              />
            </form>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-indigo-600 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">Notifications</span>
                    <span className="text-[11px] text-slate-500 tabular-nums">{unreadCount} unread</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">All caught up.</div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => void handleMarkRead(n)}
                          className={cn(
                            'w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer',
                            !n.read && 'bg-indigo-50/50 dark:bg-indigo-950/20',
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</span>
                            {!n.read && <CheckCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{n.message}</p>
                          <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                            {n.category} · {formatDateShort(n.createdAt)}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-navy-900 dark:bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {getInitials(profile?.name || user?.displayName)}
                </div>
                <span className="hidden sm:inline text-sm font-medium text-slate-800 dark:text-slate-200 max-w-[120px] truncate">
                  {profile?.name || user?.displayName || 'Account'}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg py-1.5 z-40">
                  <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {profile?.name || user?.displayName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email}</div>
                  </div>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Settings className="w-4 h-4" />
                    Profile &amp; Settings
                  </button>
                  <button
                    onClick={() => void logout()}
                    className="w-full px-4 py-2 text-left text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
