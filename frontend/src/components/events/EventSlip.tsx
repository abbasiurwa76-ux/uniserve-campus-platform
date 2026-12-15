import { Download, Printer } from 'lucide-react'
import type { CampusEvent, EventRegistration, User } from '@/types'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { TicketBarcode } from '@/components/events/TicketBarcode'

function ticketCodeFor(registration: EventRegistration): string {
  if (registration.barcode?.trim()) return registration.barcode.trim()
  return `US-${registration.id.replace(/-/g, '').slice(0, 12).toUpperCase()}`
}

function formatFee(event: CampusEvent): string {
  if (!event.isPaid) return 'Free'
  const amount = Number(event.feeAmount ?? 0)
  return `PKR ${Number.isFinite(amount) ? amount.toLocaleString() : '0'}`
}

interface EventSlipProps {
  event: CampusEvent
  registration: EventRegistration
  user?: User | null
  downloading?: boolean
  onDownload?: () => void
  onPrint?: () => void
}

export function EventSlip({
  event,
  registration,
  user,
  downloading,
  onDownload,
  onPrint,
}: EventSlipProps) {
  const rollOrReg = user?.registrationId ?? '—'
  const attendeeName = user?.name ?? registration.user?.name ?? 'Guest'

  return (
    <article className="space-y-5 print:p-4" id="event-ticket-print">
      <header className="text-center space-y-1 border-b border-[var(--border-color)] pb-4">
        <p className="text-xs uppercase tracking-wide text-[var(--text-tertiary)]">
          UniServe Event Slip
        </p>
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">{event.title}</h2>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <Badge variant={event.isPaid ? 'warning' : 'success'}>
            {event.isPaid ? 'Paid' : 'Free'}
          </Badge>
          <Badge className="capitalize">{registration.status.replace(/_/g, ' ').toLowerCase()}</Badge>
        </div>
      </header>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-[var(--text-tertiary)]">Attendee</dt>
          <dd className="font-medium text-[var(--text-primary)]">{attendeeName}</dd>
        </div>
        <div>
          <dt className="text-[var(--text-tertiary)]">Roll / Registration ID</dt>
          <dd className="font-medium text-[var(--text-primary)] font-mono">{rollOrReg}</dd>
        </div>
        <div>
          <dt className="text-[var(--text-tertiary)]">Location</dt>
          <dd className="font-medium text-[var(--text-primary)]">
            {event.location}
            {event.city ? ` · ${event.city}` : ''}
          </dd>
        </div>
        <div>
          <dt className="text-[var(--text-tertiary)]">Fee</dt>
          <dd className="font-medium text-[var(--text-primary)]">{formatFee(event)}</dd>
        </div>
        <div>
          <dt className="text-[var(--text-tertiary)]">Date / time</dt>
          <dd className="font-medium text-[var(--text-primary)]">
            {new Date(event.startTime).toLocaleString()}
            <span className="text-[var(--text-tertiary)]"> → </span>
            {new Date(event.endTime).toLocaleString()}
          </dd>
        </div>
        {registration.raastReference && (
          <div>
            <dt className="text-[var(--text-tertiary)]">Raast reference</dt>
            <dd className="font-medium text-[var(--text-primary)] font-mono">
              {registration.raastReference}
            </dd>
          </div>
        )}
      </dl>

      <section aria-label="Barcode">
        <TicketBarcode value={ticketCodeFor(registration)} />
      </section>

      <footer className="flex flex-wrap items-center justify-end gap-2 print:hidden">
        {onDownload && (
          <Button
            size="sm"
            variant="secondary"
            type="button"
            loading={downloading}
            onClick={onDownload}
          >
            <Download className="w-4 h-4 mr-1" />
            Download PDF
          </Button>
        )}
        <Button
          size="sm"
          variant="secondary"
          type="button"
          onClick={onPrint ?? (() => window.print())}
        >
          <Printer className="w-4 h-4 mr-1" />
          Print
        </Button>
      </footer>
    </article>
  )
}
