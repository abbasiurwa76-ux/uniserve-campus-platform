import FormField from '../FormField'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { useForm } from '../../hooks/useForm'
import { checkPositiveInt, checkSelect, checkText } from '../../utils/validators'

const validate = (v) => ({
  name: checkText(v.name, 'Name', 3, 60),
  capacity: checkPositiveInt(v.capacity, 'Capacity', 1000),
  location: checkText(v.location, 'Location', 3, 80),
  departmentId: checkSelect(v.departmentId, 'a department'),
})

export default function FacilitiesTab() {
  const { user } = useAuth()
  const { facilities, departments, deptName, addFacility, toggleFacility } = useData()
  const { showToast } = useToast()
  const { values, getError, handleChange, handleBlur, handleSubmit, reset } = useForm(
    { name: '', type: 'room', capacity: '', location: '', departmentId: '' },
    validate
  )

  const onValid = (v) => {
    const res = addFacility({ ...v, userId: user.id })
    showToast(res.ok ? 'Facility added.' : res.error, res.ok ? 'success' : 'error')
    if (res.ok) reset()
  }
  const f = (name) => ({ name, value: values[name], onChange: handleChange, onBlur: handleBlur, error: getError(name) })

  return (
    <div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Type</th><th>Capacity</th><th>Location</th><th>Managed by</th><th>Status</th></tr></thead>
          <tbody>
            {facilities.map((fa) => (
              <tr key={fa.id}>
                <td>{fa.name}</td><td>{fa.type}</td><td>{fa.capacity}</td><td>{fa.location}</td><td>{deptName(fa.departmentId)}</td>
                <td>
                  <button className="btn btn-secondary btn-sm" onClick={() => { toggleFacility({ id: fa.id, userId: user.id }); showToast(fa.isActive ? `${fa.name} disabled for booking.` : `${fa.name} enabled for booking.`) }}>
                    {fa.isActive ? 'Active: disable' : 'Disabled: enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className="form add-form" onSubmit={handleSubmit(onValid, () => showToast('Please fix the highlighted fields.', 'error'))} noValidate>
        <h3>Add a facility</h3>
        <div className="field-row">
          <FormField label="Name" required {...f('name')} />
          <FormField as="select" label="Type" {...f('type')}>
            <option value="room">Room</option><option value="lab">Lab</option><option value="hall">Hall</option>
          </FormField>
        </div>
        <div className="field-row">
          <FormField label="Capacity" type="number" min="1" required {...f('capacity')} />
          <FormField label="Location" required {...f('location')} />
        </div>
        <FormField as="select" label="Managed by department" required {...f('departmentId')}>
          <option value="">Choose a department</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </FormField>
        <div className="form-actions"><button type="submit" className="btn">Add facility</button></div>
      </form>
    </div>
  )
}
