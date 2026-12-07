import StatusBadge from './StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { fmtDate, fmtTime } from '../utils/format'

// Pending booking requests with Approve / Reject. departmentId limits the list to one
// department's facilities (officers); leave it out to see every facility (admin).
export default function BookingApprovals({ departmentId }) {
  const { user } = useAuth()
  const { bookings, facilities, facilityName, userName, decideBooking } = useData()
  const { showToast } = useToast()

  const mine = bookings.filter((b) => !departmentId || facilities.find((f) => f.id === b.facilityId)?.departmentId === departmentId)
  const pending = mine.filter((b) => b.status === 'pending').sort((a, b) => a.startTime.localeCompare(b.startTime))
  const decided = mine.filter((b) => b.status !== 'pending').sort((a, b) => b.startTime.localeCompare(a.startTime)).slice(0, 6)

  const decide = (b, decision) => {
    const result = decideBooking({ bookingId: b.id, decision, userId: user.id })
    showToast(result.ok ? `Booking ${decision}.` : result.error, result.ok ? 'success' : 'error')
  }

  return (
    <div>
      <h3>Pending approvals ({pending.length})</h3>
      {pending.length === 0 ? (
        <p className="hint">No booking requests are waiting for approval.</p>
      ) : (
        <ul className="item-list">
          {pending.map((b) => (
            <li key={b.id} className="item">
              <div>
                <strong>{facilityName(b.facilityId)}</strong>
                <div>{fmtDate(b.startTime)}, {fmtTime(b.startTime)} to {fmtTime(b.endTime)}</div>
                <div className="hint">{userName(b.userId)}: {b.purpose}</div>
              </div>
              <div className="row-actions">
                <button className="btn btn-sm" onClick={() => decide(b, 'approved')}>Approve</button>
                <button className="btn btn-secondary btn-sm" onClick={() => decide(b, 'rejected')}>Reject</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <h3>Recent decisions</h3>
      {decided.length === 0 ? (
        <p className="hint">Nothing decided yet.</p>
      ) : (
        <ul className="item-list">
          {decided.map((b) => (
            <li key={b.id} className="item">
              <div>
                <strong>{facilityName(b.facilityId)}</strong> <span className="hint">{fmtDate(b.startTime)}, {fmtTime(b.startTime)} to {fmtTime(b.endTime)}</span>
                <div className="hint">{userName(b.userId)}</div>
              </div>
              <StatusBadge status={b.status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
