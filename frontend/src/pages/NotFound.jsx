import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { homePathForRole } from '../utils/roles'

export default function NotFound() {
  const { user } = useAuth()
  return (
    <main className="card text-center">
      <h1>Page not found</h1>
      <p className="card-subtitle">The page you are looking for does not exist.</p>
      <Link className="btn" to={user ? homePathForRole(user.role) : '/login'}>
        {user ? 'Go to my dashboard' : 'Go to sign in'}
      </Link>
    </main>
  )
}
