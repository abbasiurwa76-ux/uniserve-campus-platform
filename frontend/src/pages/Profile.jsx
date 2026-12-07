import FormField from '../components/FormField'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useForm } from '../hooks/useForm'
import { ROLE_LABELS } from '../utils/roles'
import { checkConfirmPassword, checkEmail, checkName, checkPassword } from '../utils/validators'

const validateProfile = (v) => ({ name: checkName(v.name), email: checkEmail(v.email) })
const validatePassword = (v) => ({
  current: v.current ? '' : 'Enter your current password.',
  next: checkPassword(v.next),
  confirm: checkConfirmPassword(v.next, v.confirm),
})

export default function Profile() {
  const { user } = useAuth()
  const { updateProfile, changePassword, deptName } = useData()
  const { showToast } = useToast()
  const profile = useForm({ name: user.name, email: user.email }, validateProfile)
  const password = useForm({ current: '', next: '', confirm: '' }, validatePassword)

  const saveProfile = (v) => {
    const res = updateProfile({ userId: user.id, name: v.name, email: v.email })
    showToast(res.ok ? 'Profile updated.' : res.error, res.ok ? 'success' : 'error')
  }
  const savePassword = (v) => {
    const res = changePassword({ userId: user.id, current: v.current, next: v.next })
    showToast(res.ok ? 'Password changed.' : res.error, res.ok ? 'success' : 'error')
    if (res.ok) password.reset()
  }
  const invalid = () => showToast('Please fix the highlighted fields.', 'error')
  const f = (form, name) => ({ name, value: form.values[name], onChange: form.handleChange, onBlur: form.handleBlur, error: form.getError(name) })

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>My profile</h1>
          <p>{ROLE_LABELS[user.role]}{user.role === 'officer' ? ` · ${deptName(user.departmentId)} department` : ''} · ID {user.regId}</p>
        </div>
      </div>
      <div className="two-col">
        <section className="panel">
          <h2>Personal details</h2>
          <form className="form" onSubmit={profile.handleSubmit(saveProfile, invalid)} noValidate>
            <FormField label="Full name" required {...f(profile, 'name')} />
            <FormField label="Email" type="email" required {...f(profile, 'email')} />
            <FormField label="Registration ID" name="regId" value={user.regId} readOnly hint="Your registration ID cannot be changed." />
            <button type="submit" className="btn">Save changes</button>
          </form>
        </section>
        <section className="panel">
          <h2>Change password</h2>
          <form className="form" onSubmit={password.handleSubmit(savePassword, invalid)} noValidate>
            <FormField label="Current password" type="password" required {...f(password, 'current')} />
            <FormField label="New password" type="password" required hint="At least 8 characters, with a letter and a number." {...f(password, 'next')} />
            <FormField label="Confirm new password" type="password" required {...f(password, 'confirm')} />
            <button type="submit" className="btn">Update password</button>
          </form>
        </section>
      </div>
    </main>
  )
}
