import StatusBadge, { PriorityBadge } from './StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { MAINTENANCE_STATUSES } from '../services/mockData'
import { fmtDateTime } from '../utils/format'

// All maintenance requests with a status control (Maintenance officers and admin).
export default function MaintenanceBoard() {
  const { user } = useAuth()
  const { maintenance, facilityName, userName, updateMaintenance } = useData()
  const { showToast } = useToast()

  const change = (m, status) => {
    const result = updateMaintenance({ id: m.id, status, userId: user.id })
    showToast(result.ok ? `Request set to ${status}.` : result.error, result.ok ? 'success' : 'error')
  }

  if (maintenance.length === 0) return <p className="hint">No maintenance requests yet.</p>
  return (
    <ul className="item-list">
      {maintenance.map((m) => (
        <li key={m.id} className="item">
          <div>
            <strong>{m.title}</strong> <PriorityBadge priority={m.priority} />
            <div>{m.description}</div>
            <div className="hint">
              {facilityName(m.facilityId)} · reported by {userName(m.requesterId)} · {fmtDateTime(m.createdAt)}
              {m.assignedOfficerId ? ` · handled by ${userName(m.assignedOfficerId)}` : ''}
            </div>
          </div>
          <div className="row-actions">
            <StatusBadge status={m.status} />
            <select aria-label={`Update status of ${m.title}`} value={m.status} onChange={(e) => change(m, e.target.value)}>
              {MAINTENANCE_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </li>
      ))}
    </ul>
  )
}
