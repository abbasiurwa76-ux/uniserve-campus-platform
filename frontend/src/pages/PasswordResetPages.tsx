import { FormEvent, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, KeyRound, MailCheck, Sparkles } from 'lucide-react'
import { getErrorMessage, passwordApi } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ThemeToggle } from '@/components/ThemeToggle'
import { emailSchema, passwordSchema } from '@/utils/validators'
import { APP_NAME } from '@/utils/constants'

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[var(--bg-secondary)] px-4">
      <Link to="/login" className="absolute left-6 top-6 flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
        <ArrowLeft className="w-4 h-4" /> Back to sign in
      </Link>
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-2 text-xl font-bold">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <span className="text-[var(--text-primary)]">{APP_NAME}</span>
        </div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">{title}</h1>
        <p className="mb-6 mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
        {children}
      </div>
    </div>
  )
}

export function ForgotPasswordPage() {
  const dispatch = useAppDispatch()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const parsed = emailSchema.safeParse(email.trim())
    if (!parsed.success) {
      setError(parsed.error.issues[0].message)
      return
    }
    setError(undefined)
    setLoading(true)
    try {
      await passwordApi.requestReset(email.trim())
      setSent(true)
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(err) }))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your university email and we will send you a reset link.">
      {sent ? (
        <div className="space-y-4 text-sm text-[var(--text-secondary)]">
          <div className="flex items-start gap-3 rounded-lg bg-green-50 p-4 text-green-800 dark:bg-green-900/20 dark:text-green-300">
            <MailCheck className="mt-0.5 w-5 h-5 shrink-0" />
            <p>If an account exists for that email, a reset link is on its way. It expires in 15 minutes.</p>
          </div>
          <p className="text-xs text-[var(--text-tertiary)]">
            Can't find it? Check your spam folder, or request a new link.
            {import.meta.env.DEV && ' (Development: if SMTP is not set up, the link is printed in the backend console.)'}
          </p>
          <Link to="/login" className="text-brand-primary hover:underline">
            Return to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Input type="email" label="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} placeholder="you@uniserve.edu" />
          <Button type="submit" className="w-full" loading={loading}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({})
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    const parsed = passwordSchema.safeParse(password)
    if (!parsed.success) next.password = parsed.error.issues[0].message
    if (password !== confirm) next.confirm = "Passwords don't match"
    setErrors(next)
    if (Object.keys(next).length) return

    setLoading(true)
    try {
      const res = await passwordApi.confirmReset(token, password)
      dispatch(addToast({ type: 'success', message: res.message }))
      navigate('/login', { replace: true })
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(err) }))
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <AuthShell title="Invalid reset link" subtitle="This link is missing its token.">
        <Link to="/forgot-password" className="text-brand-primary hover:underline">
          Request a new link
        </Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Choose a new password" subtitle="At least 8 characters with an uppercase letter, a lowercase letter and a number.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input type="password" label="New password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        <Input type="password" label="Confirm password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
        <Button type="submit" className="w-full" loading={loading}>
          <KeyRound className="w-4 h-4 mr-2" /> Reset password
        </Button>
      </form>
    </AuthShell>
  )
}
