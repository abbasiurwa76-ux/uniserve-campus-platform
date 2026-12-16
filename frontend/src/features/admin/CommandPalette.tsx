import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Command } from 'cmdk'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  FileText,
  Building2,
  Calendar,
  LayoutDashboard,
  ShieldCheck,
  Ban,
  CreditCard,
  Bus,
} from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { closeCommandPalette } from '@/store/uiSlice'

const commands = [
  {
    group: 'Navigation',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', path: '/admin', keywords: ['home', 'overview'] },
      { icon: ShieldCheck, label: 'Content Review', path: '/admin/review', keywords: ['moderation', 'approve'] },
      { icon: Ban, label: 'Spam', path: '/admin/spam', keywords: ['flagged'] },
      { icon: CreditCard, label: 'Events & tickets', path: '/admin/event-payments', keywords: ['raast', 'paid', 'attendees'] },
      { icon: Calendar, label: 'Admin Bookings', path: '/admin/bookings', keywords: ['approve', 'facility'] },
      { icon: Building2, label: 'Facilities', path: '/admin/facilities', keywords: ['rooms', 'labs'] },
      { icon: Bus, label: 'Transport', path: '/admin/transport', keywords: ['bus', 'route', 'ride', 'carpool'] },
    ],
  },
  {
    group: 'Quick Actions',
    items: [
      { icon: FileText, label: 'Complaints', path: '/admin/complaints', keywords: ['issues', 'triage'] },
      { icon: Calendar, label: 'Announcements', path: '/admin/announcements', keywords: ['notice', 'post'] },
      { icon: FileText, label: 'Officer duties', path: '/admin/duties', keywords: ['assign', 'task', 'officer'] },
    ],
  },
]

export function CommandPalette() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { commandPaletteOpen } = useAppSelector((state) => state.ui)
  const [search, setSearch] = useState('')

  const handleClose = useCallback(() => {
    dispatch(closeCommandPalette())
    setSearch('')
  }, [dispatch])

  const handleSelect = useCallback(
    (path: string) => {
      navigate(path)
      handleClose()
    },
    [navigate, handleClose]
  )

  // Close on Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && commandPaletteOpen) {
        handleClose()
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [commandPaletteOpen, handleClose])

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />

          {/* Command Palette */}
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ duration: 0.15 }}
              className="w-full max-w-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <Command
                className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-2xl overflow-hidden"
                loop
              >
                <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-color)]">
                  <Search className="w-5 h-5 text-[var(--text-tertiary)]" />
                  <Command.Input
                    value={search}
                    onValueChange={setSearch}
                    placeholder="Search commands or navigate..."
                    className="flex-1 bg-transparent outline-none text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
                  />
                </div>

                <Command.List className="max-h-[400px] overflow-y-auto p-2">
                  <Command.Empty className="py-6 text-center text-sm text-[var(--text-tertiary)]">
                    No results found.
                  </Command.Empty>

                  {commands.map((group) => (
                    <Command.Group
                      key={group.group}
                      heading={group.group}
                      className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--text-tertiary)]"
                    >
                      {group.items.map((item) => (
                        <Command.Item
                          key={item.path}
                          value={`${item.label} ${item.keywords.join(' ')}`}
                          onSelect={() => handleSelect(item.path)}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer data-[selected=true]:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] data-[selected=true]:text-[var(--text-primary)] transition-colors"
                        >
                          <item.icon className="w-5 h-5 shrink-0" />
                          <span>{item.label}</span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  ))}
                </Command.List>

                <div className="px-4 py-2 border-t border-[var(--border-color)] flex items-center gap-4 text-xs text-[var(--text-tertiary)]">
                  <div className="flex items-center gap-2">
                    <kbd className="px-2 py-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                      ↑↓
                    </kbd>
                    <span>Navigate</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-2 py-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                      ↵
                    </kbd>
                    <span>Select</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-2 py-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                      ESC
                    </kbd>
                    <span>Close</span>
                  </div>
                </div>
              </Command>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}
