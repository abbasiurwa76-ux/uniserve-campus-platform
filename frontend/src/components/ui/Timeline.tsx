import { ReactNode } from 'react'
import { formatDateTime } from '@/utils/format'
import { cn } from '@/lib/cn'

interface TimelineItem {
  id: string
  title: string
  description?: string
  timestamp: string
  icon?: ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger'
}

interface TimelineProps {
  items: TimelineItem[]
  className?: string
}

const variantColors = {
  default: 'bg-gray-500',
  success: 'bg-green-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
}

export function Timeline({ items, className }: TimelineProps) {
  return (
    <div className={cn('space-y-4', className)}>
      {items.map((item, index) => (
        <div key={item.id} className="relative flex gap-4">
          {/* Vertical line */}
          {index !== items.length - 1 && (
            <div className="absolute left-4 top-8 bottom-0 w-0.5 bg-[var(--border-color)]" />
          )}
          
          {/* Icon */}
          <div
            className={cn(
              'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
              variantColors[item.variant || 'default']
            )}
          >
            {item.icon || (
              <div className="h-3 w-3 rounded-full bg-white" />
            )}
          </div>
          
          {/* Content */}
          <div className="flex-1 pb-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h4 className="font-medium text-[var(--text-primary)]">{item.title}</h4>
                {item.description && (
                  <p className="text-sm text-[var(--text-secondary)] mt-1">{item.description}</p>
                )}
              </div>
              <time className="text-xs text-[var(--text-tertiary)] shrink-0">
                {formatDateTime(item.timestamp)}
              </time>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
