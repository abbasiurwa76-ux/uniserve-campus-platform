import FormField from './FormField'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useForm } from '../hooks/useForm'
import { fmtDateTime } from '../utils/format'
import { checkText } from '../utils/validators'

const validate = (v) => ({
  title: checkText(v.title, 'Title', 5, 100),
  body: checkText(v.body, 'Message', 10, 500),
})

// Create and manage announcements. audiences = [{ value, label, role, departmentId }]
export default function AnnouncementsPanel({ audiences }) {
  const { user } = useAuth()
  const { announcements, userName, createAnnouncement, deleteAnnouncement } = useData()
  const { showToast } = useToast()
  const { values, getError, handleChange, handleBlur, handleSubmit, reset } = useForm(
    { title: '', body: '', audience: audiences[0].value },
    validate
  )

  const list = announcements.filter((a) => user.role === 'admin' || a.createdBy === user.id)

  const onValid = ({ title, body, audience }) => {
    const target = audiences.find((a) => a.value === audience)
    createAnnouncement({ title, body, createdBy: user.id, targetRole: target.role, targetDepartmentId: target.departmentId })
    showToast('Announcement published.')
    reset()
  }
  const onInvalid = () => showToast('Please fix the highlighted fields.', 'error')

  const audienceLabel = (a) => {
    const match = audiences.find((x) => (x.role || null) === a.targetRole && (x.departmentId || null) === a.targetDepartmentId)
    return match ? match.label : a.targetRole ? `All ${a.targetRole}s` : 'Everyone'
  }

  return (
    <div className="two-col">
      <form className="form" onSubmit={handleSubmit(onValid, onInvalid)} noValidate>
        <h3>New announcement</h3>
        <FormField label="Title" name="title" required value={values.title} onChange={handleChange} onBlur={handleBlur} error={getError('title')} />
        <FormField as="textarea" rows="3" label="Message" name="body" required value={values.body} onChange={handleChange} onBlur={handleBlur} error={getError('body')} />
        <FormField as="select" label="Send to" name="audience" value={values.audience} onChange={handleChange} onBlur={handleBlur}>
          {audiences.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
        </FormField>
        <div className="form-actions"><button type="submit" className="btn">Publish</button></div>
      </form>
      <div>
        <h3>{user.role === 'admin' ? 'All announcements' : 'Your announcements'}</h3>
        {list.length === 0 ? (
          <p className="hint">Nothing published yet.</p>
        ) : (
          <ul className="item-list">
            {list.map((a) => (
              <li key={a.id} className="item">
                <div>
                  <strong>{a.title}</strong>
                  <div>{a.body}</div>
                  <div className="hint">To: {audienceLabel(a)} · {userName(a.createdBy)} · {fmtDateTime(a.createdAt)}</div>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => { deleteAnnouncement({ id: a.id, userId: user.id }); showToast('Announcement deleted.') }}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
