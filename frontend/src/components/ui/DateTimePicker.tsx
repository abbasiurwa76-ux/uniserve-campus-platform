import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isValid,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from './Button'

export interface DateTimePickerProps {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  min?: string
  error?: string
}

function parseLocal(value: string): Date | null {
  if (!value) return null
  // datetime-local is timezone-naive; parse parts to avoid UTC shift
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value)
  if (!match) {
    const fallback = new Date(value)
    return isValid(fallback) ? fallback : null
  }
  const [, y, m, d, h, min] = match
  const date = new Date(Number(y), Number(m) - 1, Number(d), Number(h), Number(min), 0, 0)
  return isValid(date) ? date : null
}

function toLocalString(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm")
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

const HOURS = Array.from({ length: 24 }, (_, i) => pad2(i))
const MINUTES = Array.from({ length: 60 }, (_, i) => pad2(i))

export function DateTimePicker({
  id,
  label,
  value,
  onChange,
  required,
  min,
  error,
}: DateTimePickerProps) {
  const autoId = useId()
  const fieldId = id || autoId
  const panelId = `${fieldId}-panel`
  const nativeId = `${fieldId}-native`
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const selected = parseLocal(value)
  const minDate = parseLocal(min || '')
  const [monthCursor, setMonthCursor] = useState(() =>
    startOfMonth(selected ?? new Date())
  )
  const [hour, setHour] = useState(() => (selected ? pad2(selected.getHours()) : '09'))
  const [minute, setMinute] = useState(() =>
    selected ? pad2(selected.getMinutes()) : '00'
  )

  useEffect(() => {
    const next = parseLocal(value)
    if (next) {
      setMonthCursor(startOfMonth(next))
      setHour(pad2(next.getHours()))
      setMinute(pad2(next.getMinutes()))
    }
  }, [value])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthCursor))
    const end = endOfWeek(endOfMonth(monthCursor))
    return eachDayOfInterval({ start, end })
  }, [monthCursor])

  const displayLabel = selected
    ? format(selected, 'MMM d, yyyy · h:mm a')
    : 'Select date and time'

  const emit = (day: Date, h: string, m: string) => {
    const next = new Date(day)
    next.setHours(Number(h), Number(m), 0, 0)
    if (minDate && next < minDate) return
    onChange(toLocalString(next))
  }

  const pickDay = (day: Date) => {
    emit(day, hour, minute)
  }

  const goToday = () => {
    const today = new Date()
    setMonthCursor(startOfMonth(today))
    emit(today, hour, minute)
  }

  const isDayDisabled = (day: Date) => {
    if (!minDate) return false
    const dayOnly = new Date(day.getFullYear(), day.getMonth(), day.getDate())
    const minOnly = new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())
    return dayOnly < minOnly
  }

  return (
    <div className="w-full" ref={rootRef}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-[var(--text-primary)] mb-1.5"
        >
          {label}
          {required ? <span className="text-red-500 ml-0.5">*</span> : null}
        </label>
      )}

      <button
        type="button"
        id={fieldId}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        aria-required={required}
        aria-invalid={!!error}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'w-full flex items-center justify-between gap-2 rounded-md border bg-[var(--bg-primary)] px-3 py-2 text-left text-base focus:outline-none focus:ring-2',
          error
            ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500'
            : 'border-[var(--border-color)] focus:ring-brand-primary/20 focus:border-brand-primary',
          !selected && 'text-[var(--text-tertiary)]'
        )}
      >
        <span className={cn(selected && 'text-[var(--text-primary)]')}>{displayLabel}</span>
        <CalendarIcon className="w-5 h-5 shrink-0 text-[var(--text-tertiary)]" aria-hidden />
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={label ? `${label} calendar` : 'Date and time picker'}
          className="relative z-40 mt-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-lg p-3 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                aria-label="Previous month"
                onClick={() => setMonthCursor((m) => addMonths(m, -1))}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                aria-label="Next month"
                onClick={() => setMonthCursor((m) => addMonths(m, 1))}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {format(monthCursor, 'MMMM yyyy')}
            </p>
            <Button type="button" size="sm" variant="secondary" onClick={goToday}>
              Today
            </Button>
          </div>

          <table
            className="w-full border-collapse table-fixed"
            role="grid"
            aria-label={`${format(monthCursor, 'MMMM yyyy')} calendar`}
          >
            <thead>
              <tr>
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                  <th
                    key={d}
                    scope="col"
                    className="p-1 text-center text-xs font-medium text-[var(--text-tertiary)]"
                  >
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: calendarDays.length / 7 }).map((_, weekIdx) => (
                <tr key={weekIdx}>
                  {calendarDays.slice(weekIdx * 7, weekIdx * 7 + 7).map((day) => {
                    const inMonth = isSameMonth(day, monthCursor)
                    const isSelected = selected ? isSameDay(day, selected) : false
                    const isToday = isSameDay(day, new Date())
                    const disabled = isDayDisabled(day)
                    return (
                      <td key={day.toISOString()} className="p-0.5">
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => pickDay(day)}
                          aria-label={format(day, 'MMMM d, yyyy')}
                          aria-pressed={isSelected}
                          className={cn(
                            'w-full aspect-square rounded-md text-sm transition-colors',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary',
                            !inMonth && 'text-[var(--text-tertiary)]',
                            inMonth && 'text-[var(--text-primary)]',
                            isToday && !isSelected && 'ring-1 ring-brand-primary ring-inset',
                            isSelected && 'bg-brand-primary text-white',
                            !isSelected && !disabled && 'hover:bg-[var(--bg-secondary)]',
                            disabled && 'opacity-40 cursor-not-allowed'
                          )}
                        >
                          {format(day, 'd')}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${fieldId}-hour`}
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Hour
              </label>
              <select
                id={`${fieldId}-hour`}
                value={hour}
                onChange={(e) => {
                  const h = e.target.value
                  setHour(h)
                  if (selected) emit(selected, h, minute)
                }}
                className="w-full rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-1.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor={`${fieldId}-minute`}
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Minute
              </label>
              <select
                id={`${fieldId}-minute`}
                value={minute}
                onChange={(e) => {
                  const m = e.target.value
                  setMinute(m)
                  if (selected) emit(selected, hour, m)
                }}
                className="w-full rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-1.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              >
                {MINUTES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-[var(--border-color)] pt-3">
            <label
              htmlFor={nativeId}
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Or type date and time
            </label>
            <input
              id={nativeId}
              type="datetime-local"
              value={value}
              min={min}
              required={required}
              onChange={(e) => onChange(e.target.value)}
              className="w-full rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary"
            />
          </div>

          <div className="flex justify-end">
            <Button type="button" size="sm" variant="secondary" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      )}

      {/* Keep a hidden native input for HTML5 required validation when panel is closed */}
      {!open && (
        <input
          type="datetime-local"
          className="sr-only"
          tabIndex={-1}
          value={value}
          min={min}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          aria-hidden
        />
      )}

      {error && (
        <p className="mt-1.5 text-sm text-red-500 flex items-center gap-1">
          <span className="inline-block w-1 h-1 rounded-full bg-red-500" />
          {error}
        </p>
      )}
    </div>
  )
}
