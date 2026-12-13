import FormField from '../components/FormField'
import StatusBadge, { PriorityBadge } from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useForm } from '../hooks/useForm'
import { PRIORITIES } from '../services/mockData'
import { fmtDateTime } from '../utils/format'
import { checkSelect, checkText } from '../utils/validators'

const validate = (v) => ({
  facilityId: checkSelect(v.facilityId, 'a facility'),
  title: checkText(v.title, 'Title', 5, 100),
  description: checkText(v.description, 'Description', 10, 500),
})

export default function Maintenance() {
  const { user } = useAuth()
  const { facilities, maintenance, facilityName, userName, createMaintenance } = useData()
  const { showToast } = useToast()
  const { values, getError, handleChange, handleBlur, handleSubmit, reset } = useForm(
    { facilityId: '', title: '', description: '', priority: 'Medium' },
    validate
  )

  const mine = maintenance.filter((m) => m.requesterId === user.id)

  const onValid = (v) => {
    const res = createMaintenance({ ...v, requesterId: user.id })
    showToast(res.ok ? 'Maintenance request sent.' : res.error, res.ok ? 'success' : 'error')
    if (res.ok) reset()
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>Maintenance requests</h1>
          <p>Report a problem with a campus facility. The maintenance team is notified straight away.</p>
        </div>
      </div>
      <div className="two-col">
        <section className="panel">
          <h2>Report an issue</h2>
          <form className="form" onSubmit={handleSubmit(onValid, () => showToast('Please fix the highlighted fields.', 'error'))} noValidate>
            <FormField as="select" label="Facility" name="facilityId" required value={values.facilityId} onChange={handleChange} onBlur={handleBlur} error={getError('facilityId')}>
              <option value="">Choose a facility</option>
              {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </FormField>
            <FormField label="Title" name="title" required placeholder="e.g. Projector is too dim" value={values.title} onChange={handleChange} onBlur={handleBlur} error={getError('title')} />
            <FormField as="textarea" rows="4" label="Description" name="description" required placeholder="What is wrong and where exactly?" value={values.description} onChange={handleChange} onBlur={handleBlur} error={getError('description')} />
            <FormField as="select" label="Priority" name="priority" value={values.priority} onChange={handleChange} onBlur={handleBlur}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </FormField>
            <button type="submit" className="btn">Send request</button>
          </form>
        </section>
        <section className="panel">
          <h2>My requests</h2>
          {mine.length === 0 ? <p className="hint">You have not reported any issues.</p> : (
            <ul className="item-list">
              {mine.map((m) => (
                <li key={m.id} className="item">
                  <div>
                    <strong>{m.title}</strong> <PriorityBadge priority={m.priority} />
                    <div className="hint">{facilityName(m.facilityId)} · {fmtDateTime(m.createdAt)}{m.assignedOfficerId ? ` · handled by ${userName(m.assignedOfficerId)}` : ''}</div>
                  </div>
                  <StatusBadge status={m.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
