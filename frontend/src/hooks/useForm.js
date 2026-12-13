import { useState } from 'react'

// Small form helper: keeps values, shows an error only after the user has
// left a field (blur) or tried to submit, and focuses the first invalid field.
export function useForm(initialValues, validate) {
  const [initial] = useState(initialValues)
  const [values, setValues] = useState(initial)
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)

  const errors = validate(values)
  const getError = (name) => (touched[name] || submitted ? errors[name] || '' : '')

  const handleChange = (e) => {
    const { name, value, type, files } = e.target
    setValues((v) => ({ ...v, [name]: type === 'file' ? files[0] || null : value }))
    // A chosen file is checked straight away, other fields when the user leaves them.
    if (type === 'file') setTouched((t) => ({ ...t, [name]: true }))
  }

  const handleBlur = (e) => {
    const { name } = e.target
    setTouched((t) => ({ ...t, [name]: true }))
  }

  const handleSubmit = (onValid, onInvalid) => (e) => {
    e.preventDefault()
    const form = e.currentTarget
    setSubmitted(true)
    if (Object.values(errors).some(Boolean)) {
      setTimeout(() => form.querySelector('[aria-invalid="true"]')?.focus(), 0)
      if (onInvalid) onInvalid(errors)
      return
    }
    onValid(values)
  }

  const reset = () => {
    setValues(initial)
    setTouched({})
    setSubmitted(false)
  }

  return { values, getError, handleChange, handleBlur, handleSubmit, reset }
}
