import { ReactNode, useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  Building2,
  Calendar,
  CreditCard,
  Search,
  Menu,
  X,
  LogOut,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Shield,
  Ban,
  Users,
  Network,
  Bus,
  Bot,
  ClipboardList,
  FileText,
  Megaphone,
  Wrench,
  UserCircle,
} from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { logout } from '@/store/authSlice'
import { toggleSidebar, openCommandPalette } from '@/store/uiSlice'
import { ThemeToggle } from '@/components/ThemeToggle'
import { CommandPalette } from '@/features/admin/CommandPalette'
import { NotificationDropdown } from '@/features/admin/NotificationDropdown'
import { APP_NAME } from '@/utils/constants'
import { cn } from '@/lib/cn'

interface AdminLayoutProps {
  children: ReactNode
}

const adminNavItems = [
  { icon: LayoutDashboard, label: 'Overview', path: '/admin' },
  { icon: Ban, label: 'Held by AI', path: '/admin/spam' },
  { icon: Bot, label: 'AI approvals', path: '/admin/review' },
  { icon: FileText, label: 'Complaints', path: '/admin/complaints' },
  { icon: Calendar, label: 'Bookings', path: '/admin/bookings' },
  { icon: CreditCard, label: 'Events & tickets', path: '/admin/event-payments' },
  { icon: Wrench, label: 'Maintenance', path: '/admin/maintenance' },
  { icon: Bus, label: 'Transport', path: '/admin/transport' },
  { icon: ClipboardList, label: 'Officer duties', path: '/admin/duties' },
  { icon: Megaphone, label: 'Announcements', path: '/admin/announcements' },
  { icon: Users, label: 'Users', path: '/admin/users' },
  { icon: Network, label: 'Departments', path: '/admin/departments' },
  { icon: Building2, label: 'Facilities', path: '/admin/facilities' },
  { icon: UserCircle, label: 'Profile', path: '/admin/profile' },
]

export function AdminLayout({ children }: AdminLayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  const { sidebarOpen } = useAppSelector((state) => state.ui)

  // The mobile menu belongs to the page it was opened on, so navigating closes it.
  const [menuOpenedOn, setMenuOpenedOn] = useState<string | null>(null)
  const mobileMenuOpen = menuOpenedOn === location.pathname
  const setMobileMenuOpen = (open: boolean) => setMenuOpenedOn(open ? location.pathname : null)

  // Command palette shortcut (Ctrl/Cmd + K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        dispatch(openCommandPalette())
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [dispatch])

  const handleLogout = async () => {
    await dispatch(logout())
    navigate('/login')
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
          {/* Logo */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-[var(--border-color)]">
            <Link to="/admin" className="flex items-center gap-2">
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

          {/* Admin Badge */}
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-4 py-3"
            >
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border border-orange-200 dark:border-orange-800">
                <Shield className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
                <span className="text-sm font-semibold text-orange-600 dark:text-orange-400">
                  Admin Mode
                </span>
              </div>
            </motion.div>
          )}

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {adminNavItems.map((item) => {
              const isActive =
                item.path === '/admin'
                  ? location.pathname === '/admin'
                  : location.pathname.startsWith(item.path)
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
                    isActive
                      ? 'bg-brand-primary text-white'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
                  )}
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

          {/* User Profile */}
          <div className="p-3 border-t border-[var(--border-color)]">
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-semibold shrink-0">
                {user?.name.charAt(0)}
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
                      {user?.email}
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

          {/* Collapse Button */}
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
        <Link to="/admin" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-[var(--text-primary)]">{APP_NAME}</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <NotificationDropdown />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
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
              {adminNavItems.map((item) => {
                const isActive =
                  item.path === '/admin'
                    ? location.pathname === '/admin'
                    : location.pathname.startsWith(item.path)
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
                      isActive
                        ? 'bg-brand-primary text-white'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'
                    )}
                  >
                    <item.icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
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

      {/* Main Content */}
      <div
        className={cn(
          'lg:ml-64 transition-all duration-300',
          !sidebarOpen && 'lg:ml-20',
          'pt-16 lg:pt-0'
        )}
      >
        {/* Top Bar */}
        <header className="hidden lg:flex h-16 items-center justify-between px-6 bg-[var(--bg-primary)] border-b border-[var(--border-color)]">
          <div className="flex items-center gap-4 flex-1">
            <button
              onClick={() => dispatch(openCommandPalette())}
              className="flex items-center gap-3 px-4 py-2 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors max-w-md w-full"
            >
              <Search className="w-4 h-4" />
              <span className="text-sm">Search or jump to...</span>
              <kbd className="ml-auto text-xs px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border-color)]">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <NotificationDropdown />
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">{children}</main>
      </div>

      {/* Command Palette */}
      <CommandPalette />
    </div>
  )
}
