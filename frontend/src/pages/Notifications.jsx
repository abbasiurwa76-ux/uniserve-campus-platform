import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { timeAgo } from '../utils/format'

const ICONS = { complaint: '📝', comment: '💬', booking: '📅', maintenance: '🛠️', triage: '🧭', announcement: '📢' }

export default function Notifications() {
  const { user } = useAuth()
  const { notifications, markRead, markAllRead } = useData()
  const navigate = useNavigate()

  const mine = notifications.filter((n) => n.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const unread = mine.filter((n) => !n.isRead).length

  const open = (n) => {
    markRead({ id: n.id })
    if (n.link) navigate(n.link)
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
          <p>{unread === 0 ? 'You are all caught up.' : `You have ${unread} unread notification${unread === 1 ? '' : 's'}.`}</p>
        </div>
        {unread > 0 && <button className="btn btn-secondary" onClick={() => markAllRead({ userId: user.id })}>Mark all as read</button>}
      </div>
      <section className="panel">
        {mine.length === 0 ? <p className="hint">No notifications yet. Updates on your requests will appear here.</p> : (
          <ul className="item-list">
            {mine.map((n) => (
              <li key={n.id} className={`item notification${n.isRead ? '' : ' unread'}`}>
                <button className="notification-btn" onClick={() => open(n)}>
                  <span aria-hidden="true">{ICONS[n.type] || '🔔'}</span>
                  <span className="notification-text">{n.message}<span className="hint"> {timeAgo(n.createdAt)}</span></span>
                  {!n.isRead && <span className="dot" aria-label="Unread" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
