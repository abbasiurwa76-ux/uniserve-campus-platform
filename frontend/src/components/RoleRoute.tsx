import { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { RootState } from '@/store'
import { UserRole } from '@/utils/constants'
import { AlertTriangle } from 'lucide-react'
import { Button } from './ui/Button'

interface RoleRouteProps {
  children: ReactNode
  allowedRoles: UserRole[]
}

/**
 * Role-based route wrapper that shows 403 if user doesn't have required role
 */
export function RoleRoute({ children, allowedRoles }: RoleRouteProps) {
  const { user } = useSelector((state: RootState) => state.auth)

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg-secondary)]">
        <div className="text-center px-6 py-12 max-w-md">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30 mb-6">
            <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-400" />
          </div>
          <h1 className="text-4xl font-bold text-[var(--text-primary)] mb-4">403</h1>
          <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-2">
            Access Forbidden
          </h2>
          <p className="text-[var(--text-secondary)] mb-6">
            You don't have permission to access this page. Please contact an administrator if you
            believe this is an error.
          </p>
          <Button onClick={() => window.history.back()} variant="primary">
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
