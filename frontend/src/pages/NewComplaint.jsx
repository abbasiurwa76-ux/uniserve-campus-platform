import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import FormField from '../components/FormField'
import { PriorityBadge } from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useForm } from '../hooks/useForm'
import { checkFile, checkText, MAX_FILE_MB } from '../utils/validators'

const validate = (v) => ({
  title: checkText(v.title, 'Title', 5, 100),
  description: checkText(v.description, 'Description', 20, 1000),
  attachment: checkFile(v.attachment),
})

export default function NewComplaint() {
  const { user } = useAuth()
  const { submitComplaint } = useData()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [result, setResult] = useState(null)
  const { values, getError, handleChange, handleBlur, handleSubmit } = useForm(
    { title: '', description: '', attachment: null },
    validate
  )

  const onValid = ({ title, description, attachment }) => {
    const res = submitComplaint({ userId: user.id, title, description, attachmentName: attachment ? attachment.name : null })
    showToast(`Complaint #${res.complaint.id} submitted successfully.`)
    setResult(res)
  }
  const onInvalid = () => showToast('Please fix the highlighted fields.', 'error')

  if (result) {
    const c = result.complaint
    return (
      <main className="card card-wide">
        <h1>Complaint #{c.id} submitted</h1>
        {result.routed ? (
          <div className="alert alert-success">
            Our system sent your complaint to the <strong>{result.departmentName}</strong> department
            ({Math.round(c.confidence * 100)}% match). An officer there will pick it up soon.
          </div>
        ) : (
          <div className="alert alert-info">
            We could not tell for sure which department should handle this, so an administrator will review it
            and assign it. You will get a notification when that happens.
          </div>
        )}
        <p>Priority: <PriorityBadge priority={c.priority} /></p>
        <div className="result-actions">
          <button className="btn" onClick={() => navigate(`/complaints/${c.id}`)}>Track this complaint</button>
          <Link className="btn btn-secondary" to="/dashboard">Back to dashboard</Link>
        </div>
      </main>
    )
  }

  return (
    <main className="card card-wide">
      <h1>Submit a complaint</h1>
      <p className="card-subtitle">Describe the problem. We will automatically send it to the right department.</p>
      <form className="form" onSubmit={handleSubmit(onValid, onInvalid)} noValidate>
        <FormField label="Title" name="title" required placeholder="e.g. Fan not working in Lab 3" value={values.title} onChange={handleChange} onBlur={handleBlur} error={getError('title')} hint="A short summary, 5 to 100 characters." />
        <FormField
          as="textarea" label="Description" name="description" rows="5" required
          placeholder="Tell us what happened, where, and since when."
          value={values.description} onChange={handleChange} onBlur={handleBlur} error={getError('description')}
          hint={`${values.description.trim().length}/1000 characters (minimum 20). Words like "urgent" or "leak" raise the priority.`}
        />
        <FormField type="file" label="Attachment (optional)" name="attachment" accept=".pdf,.jpg,.jpeg,.png" onChange={handleChange} onBlur={handleBlur} error={getError('attachment')} hint={`PDF, JPG or PNG, up to ${MAX_FILE_MB} MB. Only the file name is saved in demo mode.`} />
        <div className="form-actions">
          <button type="submit" className="btn">Submit complaint</button>
          <Link className="btn btn-secondary" to="/dashboard">Cancel</Link>
        </div>
      </form>
    </main>
  )
}
