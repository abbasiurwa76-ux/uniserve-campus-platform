import FormField from '../components/FormField'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useForm } from '../hooks/useForm'
import { BOOKING_RULES } from '../services/mockData'
import { fmtDate, fmtTime, nowHHMM, todayStr } from '../utils/format'
import { checkBookingDate, checkSelect, checkText, checkTimeRange } from '../utils/validators'

const validate = (v) => {
  const range = checkTimeRange(v.start, v.end, BOOKING_RULES, v.date === todayStr(), nowHHMM())
  return {
    facilityId: checkSelect(v.facilityId, 'a facility'),
    date: checkBookingDate(v.date, todayStr()),
    start: range.start,
    end: range.end,
    purpose: checkText(v.purpose, 'Purpose', 5, 200),
  }
}

export default function Bookings() {
  const { user } = useAuth()
  const { facilities, bookings, facilityName, createBooking, cancelBooking } = useData()
  const { showToast } = useToast()
  const { values, getError, handleChange, handleBlur, handleSubmit, reset } = useForm(
    { facilityId: '', date: '', start: '', end: '', purpose: '' },
    validate
  )

  const active = facilities.filter((f) => f.isActive)
  const facility = facilities.find((f) => f.id === Number(values.facilityId))
  const taken = values.facilityId && values.date
    ? bookings.filter((b) => b.facilityId === Number(values.facilityId) && b.status === 'approved' && b.startTime.slice(0, 10) === values.date).sort((a, b) => a.startTime.localeCompare(b.startTime))
    : []
  const clash = values.start && values.end ? taken.find((b) => b.startTime.slice(11) < values.end && values.start < b.endTime.slice(11)) : null
  const mine = bookings.filter((b) => b.userId === user.id).sort((a, b) => b.startTime.localeCompare(a.startTime))

  const onValid = (v) => {
    const res = createBooking({ facilityId: v.facilityId, userId: user.id, date: v.date, start: v.start, end: v.end, purpose: v.purpose })
    if (!res.ok) {
      showToast(res.error, 'error')
      return
    }
    showToast('Booking request sent. You will be notified when it is decided.')
    reset()
  }

  const cancel = (b) => {
    const res = cancelBooking({ bookingId: b.id, userId: user.id })
    showToast(res.ok ? 'Booking cancelled.' : res.error, res.ok ? 'success' : 'error')
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>Facility bookings</h1>
          <p>Reserve a hall, lab or room. Open hours are {BOOKING_RULES.open} to {BOOKING_RULES.close}, up to {BOOKING_RULES.maxMinutes / 60} hours.</p>
        </div>
      </div>

      <div className="two-col">
        <section className="panel">
          <h2>New booking</h2>
          <form className="form" onSubmit={handleSubmit(onValid, () => showToast('Please fix the highlighted fields.', 'error'))} noValidate>
            <FormField as="select" label="Facility" name="facilityId" required value={values.facilityId} onChange={handleChange} onBlur={handleBlur} error={getError('facilityId')}>
              <option value="">Choose a facility</option>
              {active.map((f) => <option key={f.id} value={f.id}>{f.name} (up to {f.capacity} people)</option>)}
            </FormField>
            <FormField type="date" label="Date" name="date" required min={todayStr()} value={values.date} onChange={handleChange} onBlur={handleBlur} error={getError('date')} />
            <div className="field-row">
              <FormField type="time" label="Start" name="start" required value={values.start} onChange={handleChange} onBlur={handleBlur} error={getError('start')} />
              <FormField type="time" label="End" name="end" required value={values.end} onChange={handleChange} onBlur={handleBlur} error={getError('end')} />
            </div>
            <FormField label="Purpose" name="purpose" required placeholder="e.g. Group project meeting" value={values.purpose} onChange={handleChange} onBlur={handleBlur} error={getError('purpose')} />

            {facility && values.date && (
              <div className={`alert ${clash ? 'alert-error' : 'alert-info'}`} role={clash ? 'alert' : undefined}>
                {clash
                  ? `Clash: ${facility.name} is already booked ${fmtTime(clash.startTime)} to ${fmtTime(clash.endTime)}. Pick another time.`
                  : taken.length === 0
                    ? `${facility.name} is free all day on ${fmtDate(values.date)}.`
                    : `Already booked on ${fmtDate(values.date)}: ${taken.map((b) => `${fmtTime(b.startTime)} to ${fmtTime(b.endTime)}`).join(', ')}.`}
              </div>
            )}
            <button type="submit" className="btn" disabled={Boolean(clash)}>Request booking</button>
          </form>
        </section>

        <section className="panel">
          <h2>My bookings</h2>
          {mine.length === 0 ? <p className="hint">You have no bookings yet.</p> : (
            <ul className="item-list">
              {mine.map((b) => (
                <li key={b.id} className="item">
                  <div>
                    <strong>{facilityName(b.facilityId)}</strong>
                    <div>{fmtDate(b.startTime)}, {fmtTime(b.startTime)} to {fmtTime(b.endTime)}</div>
                    <div className="hint">{b.purpose}</div>
                  </div>
                  <div className="row-actions">
                    <StatusBadge status={b.status} />
                    {(b.status === 'pending' || b.status === 'approved') && <button className="btn btn-secondary btn-sm" onClick={() => cancel(b)}>Cancel</button>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
