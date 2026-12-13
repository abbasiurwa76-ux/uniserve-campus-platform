import { ReactNode } from 'react'
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react'
import { Card } from './Card'
import { cn } from '@/lib/cn'

interface StatCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  trend?: {
    value: number
    isPositive: boolean
  }
  description?: string
  onClick?: () => void
  className?: string
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  description,
  onClick,
  className,
}: StatCardProps) {
  return (
    <Card
      className={cn(
        'relative overflow-hidden',
        onClick && 'cursor-pointer hover:scale-[1.02] transition-transform',
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-[var(--text-secondary)]">{title}</p>
          <p className="mt-2 text-3xl font-bold text-[var(--text-primary)]">{value}</p>
          {trend && (
            <div
              className={cn(
                'mt-2 inline-flex items-center gap-1 text-sm font-medium',
                trend.isPositive ? 'text-green-600' : 'text-red-600'
              )}
            >
              {trend.isPositive ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              {Math.abs(trend.value)}%
            </div>
          )}
          {description && (
            <p className="mt-2 text-xs text-[var(--text-tertiary)]">{description}</p>
          )}
        </div>
        <div className="rounded-lg bg-brand-primary/10 p-3">
          <Icon className="w-6 h-6 text-brand-primary" />
        </div>
      </div>
    </Card>
  )
}
