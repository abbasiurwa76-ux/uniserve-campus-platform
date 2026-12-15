import { FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { KeyRound, Save, UserCircle } from 'lucide-react'
import { getErrorMessage, usersApi } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { logout, updateUser } from '@/store/authSlice'
import { addToast } from '@/store/uiSlice'
import { nameSchema, passwordSchema } from '@/utils/validators'
import { formatDate, formatEnumValue } from '@/utils/format'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

export function ProfilePage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const authUser = useAppSelector((s) => s.auth.user)
  const profile = useQuery({ queryKey: ['profile'], queryFn: usersApi.getProfile })
  const user = profile.data ?? authUser

  const [name, setName] = useState('')
  const [nameError, setNameError] = useState<string>()
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({})

  const onError = (err: unknown) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) }))

  const saveName = useMutation({
    mutationFn: (value: string) => usersApi.updateProfile({ name: value }),
    onSuccess: (u) => {
      dispatch(updateUser({ ...(authUser as NonNullable<typeof authUser>), name: u.name }))
      profile.refetch()
      setName('')
      dispatch(addToast({ type: 'success', message: 'Profile updated' }))
    },
    onError,
  })

  const changePassword = useMutation({
    mutationFn: () => usersApi.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword }),
    onSuccess: async () => {
      dispatch(addToast({ type: 'success', message: 'Password changed. Please sign in again.' }))
      await dispatch(logout())
      navigate('/login', { replace: true })
    },
    onError,
  })

  const submitName = (e: FormEvent) => {
    e.preventDefault()
    const parsed = nameSchema.safeParse(name)
    if (!parsed.success) return setNameError(parsed.error.issues[0].message)
    setNameError(undefined)
    saveName.mutate(parsed.data)
  }

  const submitPassword = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!pw.currentPassword) errs.currentPassword = 'Enter your current password'
    const parsed = passwordSchema.safeParse(pw.newPassword)
    if (!parsed.success) errs.newPassword = parsed.error.issues[0].message
    else if (pw.newPassword === pw.currentPassword) errs.newPassword = 'Choose a different password'
    if (pw.confirm !== pw.newPassword) errs.confirm = "Passwords don't match"
    setPwErrors(errs)
    if (!Object.keys(errs).length) changePassword.mutate()
  }

  if (!user) return null

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary text-2xl font-bold text-white">
          {user.name.charAt(0)}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{user.name}</h1>
          <div className="mt-1 flex flex-wrap gap-2">
            <Badge variant="primary">{formatEnumValue(user.role)}</Badge>
            {user.department?.name && <Badge>{user.department.name}</Badge>}
          </div>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="w-5 h-5" /> Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-[var(--text-tertiary)]">Email</dt>
              <dd className="text-[var(--text-primary)] break-all">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-tertiary)]">Registration ID</dt>
              <dd className="text-[var(--text-primary)]">{user.registrationId || '-'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-tertiary)]">Member since</dt>
              <dd className="text-[var(--text-primary)]">{user.createdAt ? formatDate(user.createdAt) : '-'}</dd>
            </div>
          </dl>
          <form onSubmit={submitName} className="flex flex-wrap items-end gap-3" noValidate>
            <div className="min-w-[240px] flex-1">
              <Input label="Display name" placeholder={user.name} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} error={nameError} />
            </div>
            <Button type="submit" disabled={!name.trim()} loading={saveName.isPending}>
              <Save className="w-4 h-4 mr-2" /> Save
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="w-5 h-5" /> Change password
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitPassword} className="grid gap-4 sm:grid-cols-3" noValidate>
            <Input type="password" label="Current password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} error={pwErrors.currentPassword} />
            <Input type="password" label="New password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} error={pwErrors.newPassword} />
            <Input type="password" label="Confirm new password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={pwErrors.confirm} />
            <p className="text-xs text-[var(--text-tertiary)] sm:col-span-2">Changing your password signs you out on every device.</p>
            <div className="sm:text-right">
              <Button type="submit" loading={changePassword.isPending}>
                Update password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
