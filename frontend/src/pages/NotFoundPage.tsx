import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Compass } from 'lucide-react'
import { RootState } from '@/store'
import { Button } from '@/components/ui/Button'
import { UserRole } from '@/utils/constants'

/** Shown for any URL that does not match a route. */
export function NotFoundPage() {
  const navigate = useNavigate()
  const user = useSelector((state: RootState) => state.auth.user)
  const home = !user ? '/' : user.role === UserRole.ADMIN ? '/admin' : '/dashboard'

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-secondary)]">
      <div className="max-w-md px-6 py-12 text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30">
          <Compass className="h-8 w-8 text-brand-primary" />
        </div>
        <h1 className="mb-4 text-4xl font-bold text-[var(--text-primary)]">404</h1>
        <h2 className="mb-2 text-xl font-semibold text-[var(--text-primary)]">Page not found</h2>
        <p className="mb-6 text-[var(--text-secondary)]">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="flex justify-center gap-3">
          <Button variant="secondary" onClick={() => navigate(-1)}>
            Go Back
          </Button>
          <Link to={home}>
            <Button variant="primary">{user ? 'Go to dashboard' : 'Go to home'}</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
