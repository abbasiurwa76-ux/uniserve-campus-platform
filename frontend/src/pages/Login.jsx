import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import FormField from '../components/FormField'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useForm } from '../hooks/useForm'
import { DEMO_ACCOUNTS } from '../services/mockData'
import { checkEmail } from '../utils/validators'
import { homePathForRole } from '../utils/roles'

const validate = (v) => ({
  email: checkEmail(v.email),
  password: v.password ? '' : 'Password is required.',
})

export default function Login() {
  const { user, login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const { values, getError, handleChange, handleBlur, handleSubmit } = useForm({ email: '', password: '' }, validate)

  if (user) return <Navigate to={homePathForRole(user.role)} replace />

  const signIn = (email, password) => {
    const result = login(email, password)
    if (!result.ok) {
      setServerError(result.error)
      showToast(result.error, 'error')
      return
    }
    showToast(`Welcome back, ${result.user.name}!`)
    navigate(homePathForRole(result.user.role))
  }

  return (
    <main className="login-page">
      <section className="card card-wide">
        <h1>Sign in to UniServe</h1>
        <p className="card-subtitle">Submit complaints, book facilities and follow campus updates.</p>

        {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}

        <form
          className="form"
          onSubmit={handleSubmit(({ email, password }) => signIn(email, password), () => showToast('Please fix the highlighted fields.', 'error'))}
          noValidate
        >
          <FormField label="Email" name="email" type="email" required placeholder="name@university.edu" value={values.email} onChange={handleChange} onBlur={handleBlur} error={getError('email')} />
          <FormField label="Password" name="password" type="password" required value={values.password} onChange={handleChange} onBlur={handleBlur} error={getError('password')} />
          <button type="submit" className="btn btn-block">Sign in</button>
        </form>
        <p className="card-footer">New here? <Link to="/register">Create an account</Link></p>
      </section>

      <section className="card card-wide demo-card">
        <h2>Try a demo account</h2>
        <p className="card-subtitle">One click signs you in. Each role has different tools.</p>
        <div className="demo-grid">
          {DEMO_ACCOUNTS.map((a) => (
            <button key={a.email} className="demo-btn" onClick={() => signIn(a.email, a.password)}>
              <strong>{a.label}</strong>
              <span>{a.text}</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}
