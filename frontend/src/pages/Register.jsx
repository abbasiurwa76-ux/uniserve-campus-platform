import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import FormField from '../components/FormField'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useForm } from '../hooks/useForm'
import { checkConfirmPassword, checkEmail, checkName, checkPassword, checkRegId } from '../utils/validators'
import { homePathForRole, ROLES, ROLE_LABELS } from '../utils/roles'

const validate = (v) => ({
  name: checkName(v.name),
  regId: checkRegId(v.regId),
  email: checkEmail(v.email),
  password: checkPassword(v.password),
  confirmPassword: checkConfirmPassword(v.password, v.confirmPassword),
  role: v.role ? '' : 'Please select a role.',
})

export default function Register() {
  const { user } = useAuth()
  const { registerUser } = useData()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const { values, getError, handleChange, handleBlur, handleSubmit } = useForm(
    { name: '', regId: '', email: '', password: '', confirmPassword: '', role: ROLES.STUDENT },
    validate
  )

  if (user) return <Navigate to={homePathForRole(user.role)} replace />

  const onValid = (v) => {
    const result = registerUser(v)
    if (!result.ok) {
      setServerError(result.error)
      showToast(result.error, 'error')
      return
    }
    showToast('Account created successfully. You can now sign in.')
    navigate('/login')
  }
  const onInvalid = () => showToast('Please fix the highlighted fields.', 'error')

  const field = (name) => ({ name, value: values[name], onChange: handleChange, onBlur: handleBlur, error: getError(name) })

  return (
    <main className="card card-wide">
      <h1>Create your account</h1>
      <p className="card-subtitle">Fill in your details to start using UniServe. Officers and administrators are added by the admin.</p>
      {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}

      <form className="form" onSubmit={handleSubmit(onValid, onInvalid)} noValidate>
        <FormField label="Full name" required placeholder="e.g. Urwa Imran" {...field('name')} />
        <FormField label="Registration ID" required placeholder="e.g. 2022-1234" hint="4 to 20 letters, numbers or hyphens." {...field('regId')} />
        <FormField label="Email" type="email" required placeholder="name@university.edu" {...field('email')} />
        <FormField label="Password" type="password" required hint="At least 8 characters, with a letter and a number." {...field('password')} />
        <FormField label="Confirm password" type="password" required {...field('confirmPassword')} />
        <FormField as="select" label="I am a" required {...field('role')}>
          <option value={ROLES.STUDENT}>{ROLE_LABELS.student}</option>
          <option value={ROLES.STAFF}>{ROLE_LABELS.staff}</option>
        </FormField>
        <button type="submit" className="btn btn-block">Create account</button>
      </form>

      <p className="card-footer">Already have an account? <Link to="/login">Sign in</Link></p>
    </main>
  )
}
