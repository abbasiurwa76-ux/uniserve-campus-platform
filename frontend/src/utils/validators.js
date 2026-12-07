// Each check returns an error message, or '' when the value is valid.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const REG_ID_RE = /^[A-Za-z0-9-]{4,20}$/
const NAME_RE = /^[A-Za-z][A-Za-z .'-]*$/

export const MAX_FILE_MB = 5
const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png']

export function checkText(value, label, min, max) {
  const v = (value || '').trim()
  if (!v) return `${label} is required.`
  if (v.length < min) return `${label} must be at least ${min} characters.`
  if (v.length > max) return `${label} must be ${max} characters or fewer.`
  return ''
}

export function checkName(value, label = 'Full name') {
  const error = checkText(value, label, 2, 50)
  if (error) return error
  if (!NAME_RE.test(value.trim())) {
    return `${label} can only contain letters, spaces, dots, hyphens and apostrophes.`
  }
  return ''
}

export function checkRegId(value) {
  const v = (value || '').trim()
  if (!v) return 'Registration ID is required.'
  if (!REG_ID_RE.test(v)) return 'Registration ID must be 4 to 20 letters, numbers or hyphens.'
  return ''
}

export function checkEmail(value) {
  const v = (value || '').trim()
  if (!v) return 'Email is required.'
  if (!EMAIL_RE.test(v)) return 'Enter a valid email address, for example name@university.edu.'
  return ''
}

export function checkPassword(value) {
  if (!value) return 'Password is required.'
  if (value.length < 8) return 'Password must be at least 8 characters.'
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return 'Password must include at least one letter and one number.'
  }
  return ''
}

export function checkConfirmPassword(password, confirm) {
  if (!confirm) return 'Please confirm your password.'
  if (password !== confirm) return 'Passwords do not match.'
  return ''
}

export function checkFile(file) {
  if (!file) return '' // attachment is optional
  if (!ALLOWED_FILE_TYPES.includes(file.type)) return 'Only PDF, JPG or PNG files are allowed.'
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `File must be ${MAX_FILE_MB} MB or smaller.`
  return ''
}

export function checkSelect(value, label) {
  return value ? '' : `Please select ${label}.`
}

export function checkPositiveInt(value, label, max) {
  const n = Number(value)
  if (value === '' || value === null || value === undefined) return `${label} is required.`
  if (!Number.isInteger(n) || n < 1) return `${label} must be a whole number of at least 1.`
  if (n > max) return `${label} cannot be more than ${max}.`
  return ''
}

export function checkBookingDate(date, today) {
  if (!date) return 'Date is required.'
  if (date < today) return 'The date cannot be in the past.'
  return ''
}

// start / end are 'HH:MM' strings, which compare correctly as text.
export function checkTimeRange(start, end, { open, close, maxMinutes }, isToday, nowTime) {
  if (!start) return { start: 'Start time is required.', end: '' }
  if (!end) return { start: '', end: 'End time is required.' }
  if (start < open || end > close) return { start: '', end: `Bookings are only allowed between ${open} and ${close}.` }
  if (end <= start) return { start: '', end: 'End time must be after the start time.' }
  const minutes = (Number(end.slice(0, 2)) * 60 + Number(end.slice(3))) - (Number(start.slice(0, 2)) * 60 + Number(start.slice(3)))
  if (minutes > maxMinutes) return { start: '', end: `A booking can last at most ${maxMinutes / 60} hours.` }
  if (isToday && start <= nowTime) return { start: 'This start time has already passed.', end: '' }
  return { start: '', end: '' }
}
