import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import FormField from '../components/FormField'
import StatusBadge, { PriorityBadge } from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useForm } from '../hooks/useForm'
import { PRIORITIES, STATUSES } from '../services/mockData'
import { fmtDateTime } from '../utils/format'
import { homePathForRole } from '../utils/roles'
import { checkText } from '../utils/validators'

const validate = (v) => ({ comment: checkText(v.comment, 'Comment', 2, 500) })

export default function ComplaintDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { complaints, comments, history, departments, userName, deptName, acceptComplaint, changeStatus, setPriority, assignDepartment, addComment } = useData()
  const { showToast } = useToast()
  const [newDept, setNewDept] = useState('')
  const { values, getError, handleChange, handleBlur, handleSubmit, reset } = useForm({ comment: '' }, validate)

  const backPath = homePathForRole(user.role)
  const c = complaints.find((x) => x.id === Number(id))
  const isOwner = c && c.userId === user.id
  const isDeptOfficer = c && user.role === 'officer' && c.departmentId === user.departmentId
  const allowed = c && (isOwner || isDeptOfficer || user.role === 'admin')

  if (!allowed) {
    return (
      <main className="card">
        <h1>{c ? 'No access' : 'Complaint not found'}</h1>
        <p className="card-subtitle">{c ? 'You can only open complaints that you submitted or that belong to your department.' : 'This complaint does not exist.'}</p>
        <Link className="btn" to={backPath}>Back to dashboard</Link>
      </main>
    )
  }

  const step = STATUSES.indexOf(c.status)
  const finished = c.status === 'Resolved' || c.status === 'Closed'
  const thread = comments.filter((x) => x.complaintId === c.id)
  const events = history.filter((h) => h.complaintId === c.id)

  const report = (res, okMessage) => showToast(res.ok ? okMessage : res.error, res.ok ? 'success' : 'error')
  const move = (newStatus, okMessage) => report(changeStatus({ complaintId: c.id, newStatus, userId: user.id }), okMessage)

  const onValid = ({ comment }) => {
    report(addComment({ complaintId: c.id, userId: user.id, body: comment }), 'Comment added.')
    reset()
  }

  const routing = c.routedBy === 'ai' ? `Automatic (${Math.round(c.confidence * 100)}% confidence)` : c.routedBy === 'admin' ? 'Assigned by admin' : 'Waiting for admin review'

  return (
    <main className="page">
      <Link className="back-link" to={backPath}>&larr; Back to dashboard</Link>

      <section className="panel">
        <div className="panel-head">
          <h1>Complaint #{c.id}</h1>
          <div className="row-actions"><PriorityBadge priority={c.priority} /><StatusBadge status={c.status} /></div>
        </div>
        <h2>{c.title}</h2>
        <p>{c.description}</p>
        {c.attachmentName && <p className="hint">Attachment: {c.attachmentName}</p>}

        <dl className="meta">
          <div><dt>Department</dt><dd>{deptName(c.departmentId)}</dd></div>
          <div><dt>Routing</dt><dd>{routing}</dd></div>
          <div><dt>Handled by</dt><dd>{c.assignedOfficerId ? userName(c.assignedOfficerId) : 'Not accepted yet'}</dd></div>
          <div><dt>Submitted by</dt><dd>{userName(c.userId)}</dd></div>
          <div><dt>Submitted</dt><dd>{fmtDateTime(c.createdAt)}</dd></div>
          {c.resolvedAt && <div><dt>Resolved</dt><dd>{fmtDateTime(c.resolvedAt)}</dd></div>}
        </dl>

        <h3>Progress</h3>
        <ol className="stepper">
          {STATUSES.map((s, i) => <li key={s} className={i < step ? 'done' : i === step ? 'current' : ''}>{s}</li>)}
        </ol>
      </section>

      {(isDeptOfficer || isOwner || user.role === 'admin') && (
        <section className="panel">
          <h3>Actions</h3>
          <div className="action-row">
            {isDeptOfficer && c.status === 'Assigned' && (
              <button className="btn" onClick={() => report(acceptComplaint({ complaintId: c.id, officerId: user.id }), 'Complaint accepted. Work has started.')}>Accept and start work</button>
            )}
            {isDeptOfficer && c.status === 'In Progress' && (
              <button className="btn" onClick={() => move('Resolved', 'Marked as resolved.')}>Mark as resolved</button>
            )}
            {isOwner && c.status === 'Resolved' && (
              <>
                <button className="btn" onClick={() => move('Closed', 'Thank you! The complaint is closed.')}>Confirm fixed and close</button>
                <button className="btn btn-secondary" onClick={() => move('In Progress', 'Complaint reopened.')}>Not fixed, reopen</button>
              </>
            )}
            {(isDeptOfficer || user.role === 'admin') && !finished && (
              <label className="inline-field">Priority
                <select value={c.priority} onChange={(e) => report(setPriority({ complaintId: c.id, priority: e.target.value, userId: user.id }), `Priority set to ${e.target.value}.`)}>
                  {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
            )}
            {user.role === 'admin' && !finished && (
              <span className="inline-field">
                <select aria-label="Department" value={newDept} onChange={(e) => setNewDept(e.target.value)}>
                  <option value="">{c.departmentId ? 'Move to department...' : 'Assign to department...'}</option>
                  {departments.filter((d) => d.id !== c.departmentId).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={!newDept}
                  onClick={() => { report(assignDepartment({ complaintId: c.id, departmentId: Number(newDept), userId: user.id }), 'Department updated.'); setNewDept('') }}
                >
                  Apply
                </button>
              </span>
            )}
            {isOwner && !finished && <p className="hint">Your complaint is being handled. You will be notified of every update.</p>}
            {finished && !isOwner && c.status === 'Resolved' && <p className="hint">Waiting for the submitter to confirm the fix.</p>}
            {c.status === 'Closed' && <p className="hint">This complaint is closed.</p>}
          </div>
        </section>
      )}

      <section className="panel">
        <h3>Status history</h3>
        <ul className="timeline">
          {events.map((h) => (
            <li key={h.id}><strong>{h.newStatus}</strong><span className="hint"> by {userName(h.changedBy)}, {fmtDateTime(h.changedAt)}</span></li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h3>Comments</h3>
        <ul className="comments">
          {thread.map((x) => <li key={x.id}><strong>{userName(x.userId)}:</strong> {x.body}<div className="hint">{fmtDateTime(x.createdAt)}</div></li>)}
          {thread.length === 0 && <li className="hint">No comments yet.</li>}
        </ul>
        <form className="comment-form" onSubmit={handleSubmit(onValid, () => showToast('Please write a valid comment.', 'error'))} noValidate>
          <FormField as="textarea" label="Add a comment" name="comment" rows="3" required placeholder="Write your comment here" value={values.comment} onChange={handleChange} onBlur={handleBlur} error={getError('comment')} />
          <div className="form-actions"><button type="submit" className="btn">Post comment</button></div>
        </form>
      </section>
    </main>
  )
}
