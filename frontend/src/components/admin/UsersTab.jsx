import { useState } from 'react'
import FormField from '../FormField'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { useForm } from '../../hooks/useForm'
import { ROLES, ROLE_LABELS } from '../../utils/roles'
import { checkEmail, checkName, checkPassword, checkRegId, checkSelect } from '../../utils/validators'

const validate = (v) => ({
  name: checkName(v.name),
  regId: checkRegId(v.regId),
  email: checkEmail(v.email),
  password: checkPassword(v.password),
  departmentId: v.role === 'officer' ? checkSelect(v.departmentId, 'a department') : '',
})

export default function UsersTab() {
  const { user: me } = useAuth()
  const { users, departments, deptName, registerUser, updateUser } = useData()
  const { showToast } = useToast()
  const [search, setSearch] = useState('')
  const { values, getError, handleChange, handleBlur, handleSubmit, reset } = useForm(
    { name: '', regId: '', email: '', password: '', role: ROLES.OFFICER, departmentId: '' },
    validate
  )

  const q = search.trim().toLowerCase()
  const list = users.filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))

  const patch = (u, p, message) => {
    updateUser({ id: u.id, patch: p, actorId: me.id })
    showToast(message)
  }

  const onValid = (v) => {
    const res = registerUser({ ...v, actorId: me.id })
    showToast(res.ok ? `${v.name.trim()} was added.` : res.error, res.ok ? 'success' : 'error')
    if (res.ok) reset()
  }

  const f = (name) => ({ name, value: values[name], onChange: handleChange, onBlur: handleBlur, error: getError(name) })

  return (
    <div>
      <div className="filters no-print">
        <input aria-label="Search users" placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Status</th></tr></thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id}>
                <td>{u.name}<div className="hint">{u.regId}</div></td>
                <td>{u.email}</td>
                <td>
                  <select aria-label={`Role of ${u.name}`} value={u.role} disabled={u.id === me.id} onChange={(e) => patch(u, { role: e.target.value }, `${u.name} is now ${ROLE_LABELS[e.target.value]}.`)}>
                    {Object.values(ROLES).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  </select>
                </td>
                <td>
                  {u.role === 'officer' ? (
                    <select aria-label={`Department of ${u.name}`} value={u.departmentId || ''} onChange={(e) => patch(u, { departmentId: Number(e.target.value) }, `${u.name} moved to ${deptName(Number(e.target.value))}.`)}>
                      <option value="" disabled>Choose</option>
                      {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  ) : '-'}
                </td>
                <td>
                  <button className="btn btn-secondary btn-sm" disabled={u.id === me.id} onClick={() => patch(u, { isActive: !u.isActive }, u.isActive ? `${u.name} was deactivated.` : `${u.name} was activated.`)}>
                    {u.isActive ? 'Active: deactivate' : 'Inactive: activate'}
                  </button>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="5" className="empty-row">No users found.</td></tr>}
          </tbody>
        </table>
      </div>

      <form className="form add-form" onSubmit={handleSubmit(onValid, () => showToast('Please fix the highlighted fields.', 'error'))} noValidate>
        <h3>Add a user</h3>
        <div className="field-row">
          <FormField label="Full name" required {...f('name')} />
          <FormField label="Registration ID" required {...f('regId')} />
        </div>
        <div className="field-row">
          <FormField label="Email" type="email" required {...f('email')} />
          <FormField label="Temporary password" type="password" required {...f('password')} />
        </div>
        <div className="field-row">
          <FormField as="select" label="Role" {...f('role')}>
            {Object.values(ROLES).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </FormField>
          {values.role === 'officer' && (
            <FormField as="select" label="Department" required {...f('departmentId')}>
              <option value="">Choose a department</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </FormField>
          )}
        </div>
        <div className="form-actions"><button type="submit" className="btn">Add user</button></div>
      </form>
    </div>
  )
}
