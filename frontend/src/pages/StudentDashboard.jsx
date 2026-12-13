import { Link } from 'react-router-dom'
import ComplaintTable from '../components/ComplaintTable'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { fmtDate, fmtDateTime, fmtTime, greeting, todayStr } from '../utils/format'

export default function StudentDashboard() {
  const { user } = useAuth()
  const { complaints, bookings, maintenance, notifications, announcementsFor, facilityName } = useData()

  const mine = complaints.filter((c) => c.userId === user.id)
  const open = mine.filter((c) => c.status !== 'Resolved' && c.status !== 'Closed').length
  const upcoming = bookings
    .filter((b) => b.userId === user.id && (b.status === 'pending' || b.status === 'approved') && b.startTime.slice(0, 10) >= todayStr())
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
  const openMaintenance = maintenance.filter((m) => m.requesterId === user.id && m.status !== 'Completed').length
  const unread = notifications.filter((n) => n.userId === user.id && !n.isRead).length
  const news = announcementsFor(user).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4)

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>{greeting()}, {user.name}</h1>
          <p>Track your requests and see what is happening on campus.</p>
        </div>
      </div>

      <div className="action-grid">
        <Link to="/complaints/new" className="action-card"><span className="action-icon" aria-hidden="true">📝</span><strong>Submit a complaint</strong><span>Our system sends it to the right department.</span></Link>
        <Link to="/bookings" className="action-card"><span className="action-icon" aria-hidden="true">📅</span><strong>Book a facility</strong><span>Halls, labs and rooms with no clashes.</span></Link>
        <Link to="/maintenance" className="action-card"><span className="action-icon" aria-hidden="true">🛠️</span><strong>Report a maintenance issue</strong><span>Broken light, projector or fan? Tell us.</span></Link>
      </div>

      <div className="stats">
        <StatCard value={open} label="Open complaints" />
        <StatCard value={upcoming.length} label="Upcoming bookings" />
        <StatCard value={openMaintenance} label="Open maintenance requests" />
        <StatCard value={unread} label="Unread notifications" to="/notifications" />
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>My complaints</h2>
          <Link className="btn btn-sm" to="/complaints/new">+ New complaint</Link>
        </div>
        <ComplaintTable complaints={mine} pageSize={5} emptyText="You have not submitted any complaints yet." />
      </section>

      <div className="two-col">
        <section className="panel">
          <h2>Latest announcements</h2>
          {news.length === 0 ? <p className="hint">No announcements right now.</p> : (
            <ul className="item-list">
              {news.map((a) => (
                <li key={a.id} className="item"><div><strong>{a.title}</strong><div>{a.body}</div><div className="hint">{fmtDateTime(a.createdAt)}</div></div></li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Upcoming bookings</h2><Link to="/bookings">Manage</Link></div>
          {upcoming.length === 0 ? <p className="hint">No upcoming bookings.</p> : (
            <ul className="item-list">
              {upcoming.slice(0, 4).map((b) => (
                <li key={b.id} className="item">
                  <div><strong>{facilityName(b.facilityId)}</strong><div>{fmtDate(b.startTime)}, {fmtTime(b.startTime)} to {fmtTime(b.endTime)}</div></div>
                  <StatusBadge status={b.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
