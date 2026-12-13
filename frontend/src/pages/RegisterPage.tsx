import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import { Sparkles, ArrowLeft, UserPlus } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { register as registerUser, clearError } from '@/store/authSlice'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ThemeToggle } from '@/components/ThemeToggle'
import { registerSchema } from '@/utils/validators'
import { checkPasswordStrength, getPasswordStrengthColor } from '@/utils/validators'
import { APP_NAME } from '@/utils/constants'
import { cn } from '@/lib/cn'
import type { RegisterData } from '@/types'

export function RegisterPage() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { isLoading, error, isAuthenticated } = useAppSelector((state) => state.auth)
  const [passwordStrength, setPasswordStrength] = useState<'weak' | 'fair' | 'good' | 'strong'>('weak')

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterData>({
    resolver: zodResolver(registerSchema),
  })

  const password = watch('password')

  useEffect(() => {
    if (password) {
      setPasswordStrength(checkPasswordStrength(password))
    }
  }, [password])

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true })
    }
  }, [isAuthenticated, navigate])

  useEffect(() => {
    dispatch(clearError())
  }, [dispatch])

  const onSubmit = async (data: RegisterData) => {
    await dispatch(registerUser(data))
  }

  const strengthLabels = {
    weak: 'Weak',
    fair: 'Fair',
    good: 'Good',
    strong: 'Strong',
  }

  const strengthPercentage = {
    weak: 25,
    fair: 50,
    good: 75,
    strong: 100,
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
              Create your account
            </h1>
            <p className="text-[var(--text-secondary)]">
              Join thousands of students and staff using UniServe
            </p>
          </div>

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

          {/* Register Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              {...register('name')}
              type="text"
              label="Full Name"
              placeholder="John Doe"
              error={errors.name?.message}
              autoComplete="name"
            />

            <Input
              {...register('email')}
              type="email"
              label="Email Address"
              placeholder="you@university.edu"
              error={errors.email?.message}
              autoComplete="email"
              helperText="Use your university email address"
            />

            <Input
              {...register('registrationId')}
              type="text"
              label="Registration ID"
              placeholder="242751"
              error={errors.registrationId?.message}
              helperText="6-digit student/staff ID"
            />

            <Input
              {...register('phone')}
              type="tel"
              label="Phone Number (Optional)"
              placeholder="+92 300 1234567"
              error={errors.phone?.message}
              autoComplete="tel"
            />

            <div>
              <Input
                {...register('password')}
                type="password"
                label="Password"
                placeholder="Create a strong password"
                error={errors.password?.message}
                autoComplete="new-password"
              />
              {password && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-2"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-[var(--text-tertiary)]">
                      Password strength:
                    </span>
                    <span
                      className={cn(
                        'text-xs font-medium',
                        passwordStrength === 'weak' && 'text-red-600',
                        passwordStrength === 'fair' && 'text-orange-600',
                        passwordStrength === 'good' && 'text-yellow-600',
                        passwordStrength === 'strong' && 'text-green-600'
                      )}
                    >
                      {strengthLabels[passwordStrength]}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${strengthPercentage[passwordStrength]}%` }}
                      transition={{ duration: 0.3 }}
                      className={cn('h-full', getPasswordStrengthColor(passwordStrength))}
                    />
                  </div>
                </motion.div>
              )}
            </div>

            <Input
              {...register('confirmPassword')}
              type="password"
              label="Confirm Password"
              placeholder="Re-enter your password"
              error={errors.confirmPassword?.message}
              autoComplete="new-password"
            />

            <div className="pt-2">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  className="w-4 h-4 rounded border-[var(--border-color)] text-brand-primary focus:ring-brand-primary mt-0.5"
                />
                <span className="text-sm text-[var(--text-secondary)]">
                  I agree to the{' '}
                  <Link to="/terms" className="text-brand-primary hover:underline">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-brand-primary hover:underline">
                    Privacy Policy
                  </Link>
                </span>
              </label>
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={isLoading}>
              <UserPlus className="mr-2 w-5 h-5" />
              Create Account
            </Button>
          </form>

          {/* Sign in link */}
          <p className="mt-8 text-center text-sm text-[var(--text-secondary)]">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-primary hover:text-brand-primary-dark font-medium">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>

      {/* Right Side - Visual */}
      <div className="hidden lg:flex items-center justify-center bg-gradient-to-br from-brand-secondary via-brand-accent to-brand-primary p-12 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 text-white text-center max-w-md"
        >
          <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-6">
            <UserPlus className="w-10 h-10" />
          </div>
          <h2 className="text-4xl font-bold mb-4">Join UniServe Today</h2>
          <p className="text-lg opacity-90 mb-8">
            Get started in minutes and experience the future of campus services
          </p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { number: '2500+', label: 'Active Users' },
              { number: '15K+', label: 'Resolved Issues' },
              { number: '90%', label: 'AI Accuracy' },
              { number: '24/7', label: 'Support' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center"
              >
                <div className="text-2xl font-bold mb-1">{stat.number}</div>
                <div className="text-sm opacity-80">{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
