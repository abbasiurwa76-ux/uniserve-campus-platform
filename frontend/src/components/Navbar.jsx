import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { homePathForRole, ROLE_LABELS } from '../utils/roles'

const LINKS = {
  student: [['/dashboard', 'Dashboard'], ['/bookings', 'Bookings'], ['/maintenance', 'Maintenance']],
  staff: [['/dashboard', 'Dashboard'], ['/bookings', 'Bookings'], ['/maintenance', 'Maintenance']],
  officer: [['/officer', 'Dashboard']],
  admin: [['/admin', 'Dashboard']],
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const { notifications, deptName } = useData()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const unread = user ? notifications.filter((n) => n.userId === user.id && !n.isRead).length : 0

  const handleLogout = () => {
    logout()
    showToast('You have been logged out.')
    navigate('/login')
  }

  return (
    <header className="navbar no-print">
      <div className="navbar-left">
        <Link to={user ? homePathForRole(user.role) : '/login'} className="brand">UniServe</Link>
        {user && (
          <nav className="nav-links" aria-label="Main">
            {LINKS[user.role].map(([to, label]) => (
              <NavLink key={to} to={to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>{label}</NavLink>
            ))}
          </nav>
        )}
      </div>
      {user && (
        <div className="navbar-right">
          <Link to="/notifications" className="bell" aria-label={`Notifications, ${unread} unread`}>
            <span aria-hidden="true">🔔</span>
            {unread > 0 && <span className="bell-count">{unread}</span>}
          </Link>
          <Link to="/profile" className="user-chip" aria-label="My profile">
            <span className="avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>
            <span className="user-meta">
              <span className="user-name">{user.name}</span>
              <span className="user-role">{user.role === 'officer' ? `${deptName(user.departmentId)} Officer` : ROLE_LABELS[user.role]}</span>
            </span>
          </Link>
          <button className="btn btn-light btn-sm" onClick={handleLogout}>Log out</button>
        </div>
      )}
    </header>
  )
}
