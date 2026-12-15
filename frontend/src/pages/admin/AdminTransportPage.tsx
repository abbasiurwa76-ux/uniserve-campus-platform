import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bus, Car, Truck } from 'lucide-react'
import { commuteApi } from '@/api'
import { BusRoutesPanel, RideReviewList } from '@/pages/dashboard/TransportHubPage'
import { VehicleRequestsPanel } from '@/pages/dashboard/TransportPage'
import { cn } from '@/lib/cn'

type Tab = 'routes' | 'rides' | 'vehicles'

export function AdminTransportPage() {
  const [params, setParams] = useSearchParams()
  const tab = (['routes', 'rides', 'vehicles'].includes(params.get('tab') ?? '') ? params.get('tab') : 'routes') as Tab
  const pending = useQuery({ queryKey: ['commute', 'rides', 'pending'], queryFn: commuteApi.pendingRides })

  const tabs = [
    { id: 'routes' as const, label: 'Bus routes', icon: Bus, count: 0 },
    { id: 'rides' as const, label: 'Ride posts to review', icon: Car, count: pending.data?.length ?? 0 },
    { id: 'vehicles' as const, label: 'Vehicle requests', icon: Truck, count: 0 },
  ]

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Transport</h1>
        <p className="text-[var(--text-secondary)]">Keep bus timings up to date, approve student ride-sharing posts and handle vehicle requests.</p>
      </header>
      <div className="flex gap-1 overflow-x-auto rounded-lg bg-[var(--bg-tertiary)] p-1" role="tablist">
        {tabs.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setParams({ tab: id }, { replace: true })}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-md px-4 py-2 text-sm font-medium',
              tab === id ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)]'
            )}
          >
            <Icon className="h-4 w-4" /> {label}
            {count > 0 && <span className="rounded-full bg-amber-500 px-1.5 text-xs text-white">{count}</span>}
          </button>
        ))}
      </div>
      {tab === 'routes' && <BusRoutesPanel />}
      {tab === 'rides' && <RideReviewList items={pending.data ?? []} loading={pending.isLoading} />}
      {tab === 'vehicles' && <VehicleRequestsPanel />}
    </div>
  )
}
