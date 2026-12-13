import { useState } from 'react'
import { Link } from 'react-router-dom'
import AnnouncementsPanel from '../components/AnnouncementsPanel'
import BookingApprovals from '../components/BookingApprovals'
import ComplaintTable from '../components/ComplaintTable'
import MaintenanceBoard from '../components/MaintenanceBoard'
import StatCard from '../components/StatCard'
import Tabs from '../components/Tabs'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { greeting } from '../utils/format'

const AUDIENCES = [
  { value: 'all', label: 'Everyone', role: null, departmentId: null },
  { value: 'student', label: 'Students only', role: 'student', departmentId: null },
  { value: 'staff', label: 'Faculty / Staff only', role: 'staff', departmentId: null },
]

export default function OfficerDashboard() {
  const { user } = useAuth()
  const { complaints, bookings, facilities, maintenance, deptName, acceptComplaint, changeStatus } = useData()
  const { showToast } = useToast()
  const [tab, setTab] = useState('assigned')

  const dept = deptName(user.departmentId)
  const isMaintenance = dept === 'Maintenance'
  const mine = complaints.filter((c) => c.departmentId === user.departmentId)
  const assigned = mine.filter((c) => c.status === 'Assigned')
  const inProgress = mine.filter((c) => c.status === 'In Progress')
  const done = mine.filter((c) => c.status === 'Resolved' || c.status === 'Closed')
  const pendingBookings = bookings.filter((b) => b.status === 'pending' && facilities.find((f) => f.id === b.facilityId)?.departmentId === user.departmentId).length
  const openMaintenance = maintenance.filter((m) => m.status !== 'Completed').length

  const report = (res, ok) => showToast(res.ok ? ok : res.error, res.ok ? 'success' : 'error')

  const actions = (c) => (
    <>
      {c.status === 'Assigned' && <button className="btn btn-sm" onClick={() => report(acceptComplaint({ complaintId: c.id, officerId: user.id }), `Complaint #${c.id} accepted.`)}>Accept</button>}
      {c.status === 'In Progress' && <button className="btn btn-sm" onClick={() => report(changeStatus({ complaintId: c.id, newStatus: 'Resolved', userId: user.id }), `Complaint #${c.id} marked resolved.`)}>Resolve</button>}
      <Link className="btn btn-secondary btn-sm" to={`/complaints/${c.id}`}>Open</Link>
    </>
  )

  const lists = { assigned, progress: inProgress, done }
  const tabs = [
    { id: 'assigned', label: 'New', count: assigned.length },
    { id: 'progress', label: 'In progress', count: inProgress.length },
    { id: 'done', label: 'Resolved', count: done.length },
    { id: 'bookings', label: 'Booking approvals', count: pendingBookings },
    ...(isMaintenance ? [{ id: 'maintenance', label: 'Maintenance', count: openMaintenance }] : []),
    { id: 'announce', label: 'Announcements' },
  ]

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>{greeting()}, {user.name}</h1>
          <p>{dept} department · officer workspace</p>
        </div>
      </div>

      <div className="stats">
        <StatCard value={assigned.length} label="New complaints" hint={assigned.length ? 'Waiting to be accepted' : 'Nothing waiting'} />
        <StatCard value={inProgress.length} label="In progress" />
        <StatCard value={done.length} label="Resolved or closed" />
        <StatCard value={pendingBookings} label="Booking requests" />
      </div>

      <section className="panel">
        <Tabs tabs={tabs} active={tab} onChange={setTab} />
        {lists[tab] && (
          <ComplaintTable
            key={tab}
            complaints={lists[tab]}
            showDepartment={false}
            showSubmitter
            renderActions={tab === 'done' ? undefined : actions}
            emptyText="Nothing here right now."
          />
        )}
        {tab === 'bookings' && <BookingApprovals departmentId={user.departmentId} />}
        {tab === 'maintenance' && <MaintenanceBoard />}
        {tab === 'announce' && <AnnouncementsPanel audiences={AUDIENCES} />}
      </section>
    </main>
  )
}
