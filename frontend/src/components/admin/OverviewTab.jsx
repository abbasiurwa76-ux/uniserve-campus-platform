import { Link } from 'react-router-dom'
import BarList from '../BarList'
import StatCard from '../StatCard'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { STATUSES } from '../../services/mockData'
import { downloadCsv, fmtDateTime } from '../../utils/format'

export default function OverviewTab() {
  const { complaints, departments, deptName, userName, resetData } = useData()
  const { showToast } = useToast()

  const total = complaints.length
  const resolved = complaints.filter((c) => c.resolvedAt)
  const avgDays = resolved.length
    ? resolved.reduce((sum, c) => sum + (new Date(c.resolvedAt) - new Date(c.createdAt)) / 864e5, 0) / resolved.length
    : null
  const aiAttempts = complaints.filter((c) => c.routedBy === 'ai' || c.correctedByAdmin)
  const corrected = complaints.filter((c) => c.correctedByAdmin).length
  const aiShare = total ? Math.round((complaints.filter((c) => c.routedBy === 'ai').length / total) * 100) : 0
  const correctedShare = aiAttempts.length ? Math.round((corrected / aiAttempts.length) * 100) : 0
  const triage = complaints.filter((c) => !c.departmentId)

  const byDept = [
    ...departments.map((d) => ({ label: d.name, value: complaints.filter((c) => c.departmentId === d.id).length })),
    { label: 'Not assigned', value: triage.length },
  ].filter((i) => i.value > 0)
  const byStatus = STATUSES.map((s) => ({ label: s, value: complaints.filter((c) => c.status === s).length }))

  const exportCsv = () => {
    downloadCsv('uniserve-complaints.csv', [
      ['ID', 'Title', 'Department', 'Status', 'Priority', 'Submitted by', 'Routing', 'AI confidence', 'Created', 'Resolved'],
      ...complaints.map((c) => [c.id, c.title, deptName(c.departmentId), c.status, c.priority, userName(c.userId), c.routedBy || 'pending', Math.round(c.confidence * 100) + '%', c.createdAt, c.resolvedAt || '']),
    ])
    showToast('CSV report downloaded.')
  }

  return (
    <div>
      <div className="stats">
        <StatCard value={total} label="Total complaints" />
        <StatCard value={avgDays === null ? '-' : `${avgDays.toFixed(1)} d`} label="Average resolution time" />
        <StatCard value={`${aiShare}%`} label="Routed by AI" />
        <StatCard value={`${correctedShare}%`} label="AI choices corrected" hint="Admin changed the department" />
      </div>

      <div className="two-col">
        <section className="panel"><h3>Complaints by department</h3><BarList items={byDept} /></section>
        <section className="panel"><h3>Complaints by status</h3><BarList items={byStatus} /></section>
      </div>

      <section className="panel">
        <h3>Needs your attention</h3>
        {triage.length === 0 ? <p className="hint">The triage queue is empty.</p> : (
          <ul className="item-list">
            {triage.slice(0, 4).map((c) => (
              <li key={c.id} className="item"><div><Link to={`/complaints/${c.id}`}>#{c.id} {c.title}</Link><div className="hint">{userName(c.userId)} · {fmtDateTime(c.createdAt)}</div></div></li>
            ))}
          </ul>
        )}
      </section>

      <div className="form-actions no-print">
        <button className="btn" onClick={exportCsv}>Export CSV report</button>
        <button className="btn btn-secondary" onClick={() => window.print()}>Print or save as PDF</button>
        <button className="btn btn-secondary" onClick={() => { resetData(); showToast('Demo data has been reset.') }}>Reset demo data</button>
      </div>
    </div>
  )
}
