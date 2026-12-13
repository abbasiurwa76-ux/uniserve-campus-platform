import { useState } from 'react'
import AnnouncementsPanel from '../components/AnnouncementsPanel'
import BookingApprovals from '../components/BookingApprovals'
import ComplaintTable from '../components/ComplaintTable'
import MaintenanceBoard from '../components/MaintenanceBoard'
import Tabs from '../components/Tabs'
import AuditTab from '../components/admin/AuditTab'
import FacilitiesTab from '../components/admin/FacilitiesTab'
import OverviewTab from '../components/admin/OverviewTab'
import UsersTab from '../components/admin/UsersTab'
import { PriorityBadge } from '../components/StatusBadge'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { greeting } from '../utils/format'

// One row of the manual triage queue: pick a department for a low-confidence complaint.
function TriageRow({ complaint }) {
  const { user } = useAuth()
  const { departments, deptName, userName, assignDepartment } = useData()
  const { showToast } = useToast()
  const [dept, setDept] = useState(complaint.predictedDepartmentId ? String(complaint.predictedDepartmentId) : '')

  const assign = () => {
    const res = assignDepartment({ complaintId: complaint.id, departmentId: Number(dept), userId: user.id })
    showToast(res.ok ? `Complaint #${complaint.id} assigned to ${deptName(Number(dept))}.` : res.error, res.ok ? 'success' : 'error')
  }

  return (
    <li className="item">
      <div>
        <Link to={`/complaints/${complaint.id}`}><strong>#{complaint.id} {complaint.title}</strong></Link> <PriorityBadge priority={complaint.priority} />
        <div>{complaint.description}</div>
        <div className="hint">
          {userName(complaint.userId)} · AI guess: {complaint.predictedDepartmentId ? `${deptName(complaint.predictedDepartmentId)} (${Math.round(complaint.confidence * 100)}%)` : 'no match'}
        </div>
      </div>
      <div className="row-actions">
        <select aria-label={`Department for complaint ${complaint.id}`} value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="">Choose department</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <button className="btn btn-sm" disabled={!dept} onClick={assign}>Assign</button>
      </div>
    </li>
  )
}

export default function AdminDashboard() {
  const { user } = useAuth()
  const { complaints, bookings } = useData()
  const [tab, setTab] = useState('overview')

  const triage = complaints.filter((c) => !c.departmentId)
  const pendingBookings = bookings.filter((b) => b.status === 'pending').length

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'triage', label: 'Triage queue', count: triage.length },
    { id: 'complaints', label: 'All complaints', count: complaints.length },
    { id: 'bookings', label: 'Bookings', count: pendingBookings },
    { id: 'maintenance', label: 'Maintenance' },
    { id: 'users', label: 'Users' },
    { id: 'facilities', label: 'Facilities' },
    { id: 'announce', label: 'Announcements' },
    { id: 'audit', label: 'Audit log' },
  ]

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>{greeting()}, {user.name}</h1>
          <p>Administration, analytics and reports.</p>
        </div>
      </div>

      <section className="panel">
        <Tabs tabs={tabs} active={tab} onChange={setTab} />
        {tab === 'overview' && <OverviewTab />}
        {tab === 'triage' && (
          <div>
            <p className="hint">Complaints the AI could not route with enough confidence. Your choice is stored so AI accuracy can be tracked.</p>
            {triage.length === 0 ? <p>The triage queue is empty. Well done!</p> : <ul className="item-list">{triage.map((c) => <TriageRow key={c.id} complaint={c} />)}</ul>}
          </div>
        )}
        {tab === 'complaints' && <ComplaintTable complaints={complaints} showSubmitter />}
        {tab === 'bookings' && <BookingApprovals />}
        {tab === 'maintenance' && <MaintenanceBoard />}
        {tab === 'users' && <UsersTab />}
        {tab === 'facilities' && <FacilitiesTab />}
        {tab === 'announce' && (
          <AnnouncementsPanel
            audiences={[
              { value: 'all', label: 'Everyone', role: null, departmentId: null },
              { value: 'student', label: 'Students only', role: 'student', departmentId: null },
              { value: 'staff', label: 'Faculty / Staff only', role: 'staff', departmentId: null },
              { value: 'officer', label: 'All officers', role: 'officer', departmentId: null },
            ]}
          />
        )}
        {tab === 'audit' && <AuditTab />}
      </section>
    </main>
  )
}
