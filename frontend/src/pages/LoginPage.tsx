import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import { Sparkles, ArrowLeft, LogIn } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { login, googleLogin, clearError } from '@/store/authSlice'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AuthDivider, GoogleSignInButton } from '@/components/auth/GoogleSignInButton'
import { loginSchema } from '@/utils/validators'
import { APP_NAME, DEMO_MODE, DEMO_CREDENTIALS, UserRole } from '@/utils/constants'
import { cn } from '@/lib/cn'
import type { LoginCredentials } from '@/types'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useAppDispatch()
  const { isLoading, error, isAuthenticated, user } = useAppSelector((state) => state.auth)
  const requested: string | undefined = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname
  // Admins land in the admin console; everyone else in the campus dashboard.
  const home = user?.role === UserRole.ADMIN ? '/admin' : '/dashboard'
  const from = requested && !(user?.role === UserRole.ADMIN && requested.startsWith('/dashboard')) ? requested : home
  const [selectedDemo, setSelectedDemo] = useState<string | null>(null)


  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<LoginCredentials>({
    resolver: zodResolver(loginSchema),
  })

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true })
    }
  }, [isAuthenticated, navigate, from])

  useEffect(() => {
    dispatch(clearError())
  }, [dispatch])

  const onSubmit = async (data: LoginCredentials) => {
    await dispatch(login(data))
  }

  const fillDemoCredentials = (type: 'admin' | 'officer' | 'student') => {
    const creds = DEMO_CREDENTIALS[type]
    setValue('email', creds.email)
    setValue('password', creds.password)
    setSelectedDemo(type)
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left Side - Form */}
      <div className="flex flex-col justify-center px-6 py-12 lg:px-16 xl:px-24 bg-[var(--bg-primary)] relative">
        {/* Back to home */}
        <Link
          to="/"
          className="absolute top-6 left-6 flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back to home</span>
        </Link>

        {/* Theme toggle */}
        <div className="absolute top-6 right-6">
          <ThemeToggle />
        </div>

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md mx-auto"
        >
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 font-bold text-xl mb-8">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-[var(--text-primary)]">{APP_NAME}</span>
          </Link>

          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-[var(--text-primary)] mb-2">
              Welcome back
            </h1>
            <p className="text-[var(--text-secondary)]">
              Sign in to your account to continue
            </p>
          </div>

          {/* Demo Credentials (Only in Demo Mode) */}
          {DEMO_MODE && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-lg bg-gradient-to-r from-blue-50 to-violet-50 dark:from-blue-900/20 dark:to-violet-900/20 border border-blue-200 dark:border-blue-800"
            >
              <p className="text-sm font-medium text-[var(--text-primary)] mb-3">
                Quick Demo Login:
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(DEMO_CREDENTIALS).map(([key, creds]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => fillDemoCredentials(key as any)}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-xs font-medium transition-all',
                      selectedDemo === key
                        ? 'bg-brand-primary text-white'
                        : 'bg-white dark:bg-gray-800 text-[var(--text-secondary)] hover:bg-brand-primary/10 border border-[var(--border-color)]'
                    )}
                  >
                    {creds.role}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm"
            >
              {error}
            </motion.div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <Input
              {...register('email')}
              type="email"
              label="Email Address"
              placeholder="you@university.edu"
              error={errors.email?.message}
              autoComplete="email"
            />

            <Input
              {...register('password')}
              type="password"
              label="Password"
              placeholder="Enter your password"
              error={errors.password?.message}
              autoComplete="current-password"
            />

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-[var(--border-color)] text-brand-primary focus:ring-brand-primary"
                />
                <span className="text-sm text-[var(--text-secondary)]">Remember me</span>
              </label>
              <Link
                to="/forgot-password"
                className="text-sm text-brand-primary hover:text-brand-primary-dark"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={isLoading}>
              <LogIn className="mr-2 w-5 h-5" />
              Sign In
            </Button>
          </form>

          <AuthDivider />
          <GoogleSignInButton onCredential={(credential) => dispatch(googleLogin(credential))} />

          {/* Sign up link */}
          <p className="mt-8 text-center text-sm text-[var(--text-secondary)]">
            Don't have an account?{' '}
            <Link to="/register" className="text-brand-primary hover:text-brand-primary-dark font-medium">
              Create account
            </Link>
          </p>
        </motion.div>
      </div>

      {/* Right Side - Visual */}
      <div className="hidden lg:flex items-center justify-center bg-gradient-to-br from-brand-primary via-brand-secondary to-brand-accent p-12 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 text-white text-center max-w-md"
        >
          <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-6">
            <Sparkles className="w-10 h-10" />
          </div>
          <h2 className="text-4xl font-bold mb-4">Smart Campus Services</h2>
          <p className="text-lg opacity-90 mb-8">
            AI-powered complaint management and facility booking for modern universities
          </p>
          <div className="space-y-3 text-left bg-white/10 backdrop-blur-sm rounded-xl p-6">
            {['90%+ AI Classification Accuracy', 'Real-time Status Updates', '24/7 Availability'].map(
              (feature) => (
                <div key={feature} className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                  <span>{feature}</span>
                </div>
              )
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
