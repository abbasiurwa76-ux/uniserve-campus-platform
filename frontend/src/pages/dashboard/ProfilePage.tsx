import { FormEvent, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Camera, ImagePlus, KeyRound, Save, Trash2, UserCircle } from 'lucide-react'
import { getErrorMessage, usersApi } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { logout, updateUser } from '@/store/authSlice'
import { addToast } from '@/store/uiSlice'
import { nameSchema, passwordSchema } from '@/utils/validators'
import { formatDate, formatEnumValue } from '@/utils/format'
import { compressImage, IMAGE_TYPES } from '@/utils/files'
import { UserRole } from '@/utils/constants'
import type { User } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { CameraCapture } from '@/components/ui/CameraCapture'

const PHONE_RE = /^\+?[0-9][0-9\s-]{6,18}$/
const PROGRAM_RE = /^[\p{L}0-9 .&()/,-]{2,100}$/u
const PROGRAMS = [
  'BS Computer Science',
  'BS Software Engineering',
  'BS Artificial Intelligence',
  'BS Cyber Security',
  'BS Data Science',
  'BS Electrical Engineering',
  'BS Mechanical Engineering',
  'BS Aerospace Engineering',
  'BBA',
  'BS Accounting & Finance',
  'BS English',
  'MS / MPhil',
  'PhD',
]

export function ProfilePage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const authUser = useAppSelector((s) => s.auth.user)
  const profile = useQuery({ queryKey: ['profile'], queryFn: usersApi.getProfile })
  const user = profile.data ?? authUser

  const [form, setForm] = useState({ name: '', phone: '', program: '', semester: '', bio: '' })
  const [avatar, setAvatar] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [camera, setCamera] = useState(false)
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({})

  // Fill the form once the profile arrives.
  useEffect(() => {
    if (!profile.data) return
    const p = profile.data
    setForm({
      name: p.name ?? '',
      phone: p.phone ?? '',
      program: p.program ?? '',
      semester: p.semester ? String(p.semester) : '',
      bio: p.bio ?? '',
    })
    setAvatar(p.avatarUrl ?? null)
  }, [profile.data])

  const onError = (err: unknown) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) }))

  const save = useMutation({
    mutationFn: () =>
      usersApi.updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        program: form.program.trim(),
        semester: form.semester ? Number(form.semester) : null,
        bio: form.bio.trim(),
        avatarUrl: avatar ?? '',
      }),
    onSuccess: (u: User) => {
      if (authUser) {
        // Keep the stored session small: the photo lives in the profile query, not localStorage.
        dispatch(updateUser({ ...authUser, name: u.name, phone: u.phone, program: u.program, semester: u.semester }))
      }
      queryClient.setQueryData(['profile'], u)
      dispatch(addToast({ type: 'success', message: 'Profile saved' }))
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

  const pickPhoto = async (file?: File) => {
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type)) return setErrors((e) => ({ ...e, avatar: 'Use a JPG, PNG, GIF or WEBP image' }))
    try {
      setAvatar(await compressImage(file, 320, 0.85))
      setErrors((e) => ({ ...e, avatar: '' }))
    } catch (err) {
      setErrors((e) => ({ ...e, avatar: (err as Error).message }))
    }
  }

  const submitProfile = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    const n = nameSchema.safeParse(form.name)
    if (!n.success) errs.name = n.error.issues[0].message
    if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) errs.phone = 'Enter a valid phone number, e.g. 0300-1234567'
    if (form.program.trim() && !PROGRAM_RE.test(form.program.trim())) errs.program = 'Letters, numbers and basic punctuation only'
    if (form.bio.length > 500) errs.bio = 'Keep it under 500 characters'
    setErrors(errs)
    if (!Object.keys(errs).length) save.mutate()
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
  const isStudent = user.role === UserRole.STUDENT
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-center gap-4">
        <Avatar url={avatar} name={user.name} size="h-16 w-16 text-2xl" />
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{user.name}</h1>
          <div className="mt-1 flex flex-wrap gap-2">
            <Badge variant="primary">{formatEnumValue(user.role)}</Badge>
            {user.department?.name && <Badge>{user.department.name}</Badge>}
            {profile.data?.program && <Badge variant="info">{profile.data.program}</Badge>}
          </div>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="h-5 w-5" /> Profile
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitProfile} className="space-y-5" noValidate>
            <div className="flex flex-wrap items-center gap-4">
              <Avatar url={avatar} name={form.name || user.name} size="h-20 w-20 text-3xl" />
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center rounded-md border border-[var(--border-color)] px-3 py-1.5 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]">
                  <ImagePlus className="mr-1 h-4 w-4" /> Upload photo
                  <input type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} />
                </label>
                <Button type="button" size="sm" variant="secondary" onClick={() => setCamera(true)}>
                  <Camera className="mr-1 h-4 w-4" /> Take photo
                </Button>
                {avatar && (
                  <Button type="button" size="sm" variant="ghost" onClick={() => setAvatar(null)}>
                    <Trash2 className="mr-1 h-4 w-4" /> Remove
                  </Button>
                )}
              </div>
              {errors.avatar && <p className="w-full text-sm text-red-500">{errors.avatar}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full name" maxLength={100} value={form.name} onChange={set('name')} error={errors.name} />
              <Input label="Phone" type="tel" placeholder="0300-1234567" maxLength={20} value={form.phone} onChange={set('phone')} error={errors.phone} />
              {isStudent && (
                <>
                  <div>
                    <Input label="Programme" list="programs" placeholder="BS Computer Science" maxLength={100} value={form.program} onChange={set('program')} error={errors.program} />
                    <datalist id="programs">
                      {PROGRAMS.map((p) => (
                        <option key={p} value={p} />
                      ))}
                    </datalist>
                  </div>
                  <Select
                    label="Semester"
                    value={form.semester}
                    onChange={set('semester')}
                    options={[{ value: '', label: 'Not set' }, ...Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: `Semester ${i + 1}` }))]}
                  />
                </>
              )}
            </div>
            <Textarea label="About you (optional)" rows={3} maxLength={500} value={form.bio} onChange={set('bio')} error={errors.bio} />

            <dl className="grid gap-3 rounded-lg bg-[var(--bg-secondary)] p-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">Email</dt>
                <dd className="break-all text-[var(--text-primary)]">{user.email}</dd>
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
            <p className="text-xs text-[var(--text-tertiary)]">Email and registration ID can only be changed by the admin office.</p>

            <div className="flex justify-end">
              <Button type="submit" loading={save.isPending}>
                <Save className="mr-2 h-4 w-4" /> Save profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" /> Change password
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

      <CameraCapture
        open={camera}
        onClose={() => setCamera(false)}
        title="Profile photo"
        onCapture={async (dataUrl) => {
          const blob = await (await fetch(dataUrl)).blob()
          setAvatar(await compressImage(blob, 320, 0.85))
        }}
      />
    </div>
  )
}

function Avatar({ url, name, size }: { url: string | null; name: string; size: string }) {
  return url ? (
    <img src={url} alt={`${name}'s photo`} className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <div className={`${size} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary font-bold text-white`}>
      {name.charAt(0).toUpperCase()}
    </div>
  )
}
