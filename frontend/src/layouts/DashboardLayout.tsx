import { ReactNode, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  FileText,
  Calendar,
  BookOpen,
  Star,
  PartyPopper,
  Wrench,
  Megaphone,
  Bell,
  Menu,
  X,
  LogOut,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Bus,
  PackageSearch,
  UserCircle,
  ClipboardList,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { notificationCountApi } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { logout } from '@/store/authSlice'
import { toggleSidebar } from '@/store/uiSlice'
import { ThemeToggle } from '@/components/ThemeToggle'
import { APP_NAME, UserRole } from '@/utils/constants'
import { cn } from '@/lib/cn'

interface NavItem {
  icon: typeof LayoutDashboard
  label: string
  path: string
  roles?: UserRole[]
}

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: 'Overview', path: '/dashboard' },
  {
    icon: ClipboardList,
    label: 'Duties',
    path: '/dashboard/duties',
    roles: [UserRole.DEPARTMENT_OFFICER, UserRole.FACULTY],
  },
  { icon: FileText, label: 'Complaints', path: '/dashboard/complaints' },
  { icon: Calendar, label: 'Bookings', path: '/dashboard/bookings' },
  { icon: BookOpen, label: 'Past Papers', path: '/dashboard/past-papers' },
  { icon: Star, label: 'Teacher Reviews', path: '/dashboard/teacher-reviews' },
  { icon: PartyPopper, label: 'Events', path: '/dashboard/events' },
  { icon: Wrench, label: 'Maintenance', path: '/dashboard/maintenance' },
  { icon: Bus, label: 'Transport', path: '/dashboard/transport' },
  { icon: PackageSearch, label: 'Lost & Found', path: '/dashboard/lost-found' },
  { icon: Megaphone, label: 'Announcements', path: '/dashboard/announcements' },
  { icon: Bell, label: 'Notifications', path: '/dashboard/notifications' },
  { icon: UserCircle, label: 'Profile', path: '/dashboard/profile' },
]

interface DashboardLayoutProps {
  children?: ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  const { sidebarOpen } = useAppSelector((state) => state.ui)
  const unread = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: notificationCountApi.unread,
    refetchInterval: 30_000,
    enabled: !!user,
  })
  const unreadCount = unread.data ?? 0

  // The mobile menu belongs to the page it was opened on, so navigating closes it.
  const [menuOpenedOn, setMenuOpenedOn] = useState<string | null>(null)
  const mobileMenuOpen = menuOpenedOn === location.pathname
  const setMobileMenuOpen = (open: boolean) => setMenuOpenedOn(open ? location.pathname : null)

  const handleLogout = async () => {
    await dispatch(logout())
    navigate('/login')
  }

  const visibleNav = navItems.filter(
    (item) => !item.roles || (user?.role && item.roles.includes(user.role))
  )

  const isActive = (path: string) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard'
    }
    return location.pathname.startsWith(path)
  }

  const renderNavLink = (item: NavItem, compact = false) => {
    const active = isActive(item.path)
    return (
      <Link
        key={item.path}
        to={item.path}
        className={cn(
          'flex items-center gap-3 rounded-lg transition-colors',
          compact ? 'px-4 py-3' : 'px-3 py-2.5',
          active
            ? 'bg-brand-primary text-white'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
        )}
      >
        <item.icon className="w-5 h-5 shrink-0" />
        {(compact || sidebarOpen) && (
          <span className="whitespace-nowrap overflow-hidden">{item.label}</span>
        )}
      </Link>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg-secondary)]">
      {/* Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarOpen ? 256 : 80 }}
        className="fixed left-0 top-0 h-screen bg-[var(--bg-primary)] border-r border-[var(--border-color)] z-40 hidden lg:block"
      >
        <div className="flex flex-col h-full">
          <div className="h-16 flex items-center justify-between px-4 border-b border-[var(--border-color)]">
            <Link to="/dashboard" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <AnimatePresence>
                {sidebarOpen && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 'auto' }}
                    exit={{ opacity: 0, width: 0 }}
                    className="font-bold text-[var(--text-primary)] whitespace-nowrap overflow-hidden"
                  >
                    {APP_NAME}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {visibleNav.map((item) => {
              const active = isActive(item.path)
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
                    active
                      ? 'bg-brand-primary text-white'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
                  )}
                  title={!sidebarOpen ? item.label : undefined}
                >
                  <item.icon className="w-5 h-5 shrink-0" />
                  <AnimatePresence>
                    {sidebarOpen && (
                      <motion.span
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: 'auto' }}
                        exit={{ opacity: 0, width: 0 }}
                        className="whitespace-nowrap overflow-hidden"
                      >
                        {item.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Link>
              )
            })}
          </nav>

          <div className="p-3 border-t border-[var(--border-color)]">
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-semibold shrink-0">
                {user?.name?.charAt(0) ?? '?'}
              </div>
              <AnimatePresence>
                {sidebarOpen && (
                  <motion.div
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 'auto' }}
                    exit={{ opacity: 0, width: 0 }}
                    className="flex-1 overflow-hidden"
                  >
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {user?.name}
                    </p>
                    <p className="text-xs text-[var(--text-tertiary)] truncate">
                      {user?.role}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {sidebarOpen && (
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 mt-2 rounded-lg text-[var(--text-secondary)] hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm">Sign Out</span>
              </button>
            )}
          </div>

          <button
            onClick={() => dispatch(toggleSidebar())}
            className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] shadow-sm flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
          >
            {sidebarOpen ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>
      </motion.aside>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-[var(--bg-primary)] border-b border-[var(--border-color)] z-40 flex items-center justify-between px-4">
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-[var(--text-primary)]">{APP_NAME}</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween' }}
            className="lg:hidden fixed inset-0 top-16 bg-[var(--bg-primary)] z-40 overflow-y-auto"
          >
            <nav className="p-4 space-y-1">
              {visibleNav.map((item) => renderNavLink(item, true))}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-[var(--text-secondary)] hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span>Sign Out</span>
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        className={cn(
          'lg:ml-64 transition-all duration-300',
          !sidebarOpen && 'lg:ml-20',
          'pt-16 lg:pt-0'
        )}
      >
        <header className="hidden lg:flex h-16 items-center justify-between px-6 bg-[var(--bg-primary)] border-b border-[var(--border-color)]">
          <div>
            <p className="text-sm text-[var(--text-tertiary)]">Campus services</p>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {user?.name} · {user?.role?.replace('_', ' ').toLowerCase()}
              {user?.department?.name && ` · ${user.department.name}`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/dashboard/notifications"
              className="relative p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
              aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="p-6">{children ?? <Outlet />}</main>
      </div>
    </div>
  )
}
