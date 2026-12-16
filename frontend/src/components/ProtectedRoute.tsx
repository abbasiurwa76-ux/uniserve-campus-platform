import { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { RootState } from '@/store'
import { LoadingPage } from './ui/LoadingSpinner'
import { UserRole } from '@/utils/constants'

/** Pages admins also use, served inside the admin console. */
const ADMIN_SHARED = ['complaints', 'maintenance', 'announcements', 'notifications', 'profile']

interface ProtectedRouteProps {
  children: ReactNode
  /** Campus-member area: admins are sent to the admin console instead. */
  membersOnly?: boolean
}

/**
 * Protected route wrapper that redirects to login if user is not authenticated
 */
export function ProtectedRoute({ children, membersOnly = false }: ProtectedRouteProps) {
  const { user, isLoading } = useSelector((state: RootState) => state.auth)
  const location = useLocation()

  if (isLoading) {
    return <LoadingPage />
  }

  if (!user) {
    // Redirect to login and save the attempted location
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (membersOnly && user.role === UserRole.ADMIN) {
    const section = location.pathname.split('/')[2]
    return <Navigate to={section && ADMIN_SHARED.includes(section) ? `/admin/${section}` : '/admin'} replace />
  }

  return <>{children}</>
}
