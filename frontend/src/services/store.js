// All data rules live here as plain functions: (state, input) => [newState, result].
// No React in this file, so it is easy to test and easy to replace with API calls.
import { classifyComplaint, CONFIDENCE_THRESHOLD, TRANSITIONS } from './mockData'

const now = () => new Date().toISOString()
const nextId = (list) => Math.max(0, ...list.map((x) => x.id)) + 1
const fail = (state, error) => [state, { ok: false, error }]

function log(state, userId, action, entityType, entityId, details = '') {
  const entry = { id: nextId(state.audit), userId, action, entityType, entityId, details, createdAt: now() }
  return { ...state, audit: [entry, ...state.audit].slice(0, 200) }
}

function notify(state, userIds, type, message, link) {
  const ids = [...new Set(userIds)].filter(Boolean)
  let id = Math.max(0, ...state.notifications.map((n) => n.id))
  const created = ids.map((userId) => ({ id: ++id, userId, type, message, link, isRead: false, createdAt: now() }))
  return { ...state, notifications: [...created, ...state.notifications] }
}

const officersOf = (state, departmentId) =>
  state.users.filter((u) => u.role === 'officer' && u.departmentId === departmentId && u.isActive).map((u) => u.id)
const adminIds = (state) => state.users.filter((u) => u.role === 'admin' && u.isActive).map((u) => u.id)
const userName = (state, id) => state.users.find((u) => u.id === id)?.name || 'System'
const deptName = (state, id) => state.departments.find((d) => d.id === id)?.name || 'a department'
const hhmm = (dateTime) => dateTime.slice(11, 16)

// ---------- Accounts ----------
export function findUser(state, email, password) {
  const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
  if (!user || user.password !== password) return { ok: false, error: 'Incorrect email or password.' }
  if (!user.isActive) return { ok: false, error: 'This account has been deactivated. Contact the administrator.' }
  return { ok: true, user }
}

export function registerUser(state, data) {
  const email = data.email.trim().toLowerCase()
  if (state.users.some((u) => u.email.toLowerCase() === email)) {
    return fail(state, 'An account with this email already exists.')
  }
  if (state.users.some((u) => u.regId.toLowerCase() === data.regId.trim().toLowerCase())) {
    return fail(state, 'This registration ID is already registered.')
  }
  const user = {
    id: nextId(state.users),
    regId: data.regId.trim(),
    name: data.name.trim(),
    email,
    password: data.password, // mock only: the real API stores a bcrypt hash
    role: data.role,
    departmentId: data.role === 'officer' ? Number(data.departmentId) || null : null,
    isActive: true,
    createdAt: now(),
  }
  const next = log({ ...state, users: [...state.users, user] }, data.actorId ?? user.id, 'user.created', 'user', user.id, user.role)
  return [next, { ok: true, user }]
}

export function updateProfile(state, { userId, name, email }) {
  const lower = email.trim().toLowerCase()
  if (state.users.some((u) => u.id !== userId && u.email.toLowerCase() === lower)) {
    return fail(state, 'Another account already uses this email.')
  }
  const users = state.users.map((u) => (u.id === userId ? { ...u, name: name.trim(), email: lower } : u))
  return [log({ ...state, users }, userId, 'user.profile_updated', 'user', userId), { ok: true }]
}

export function changePassword(state, { userId, current, next: newPassword }) {
  const user = state.users.find((u) => u.id === userId)
  if (!user || user.password !== current) return fail(state, 'Current password is incorrect.')
  const users = state.users.map((u) => (u.id === userId ? { ...u, password: newPassword } : u))
  return [log({ ...state, users }, userId, 'user.password_changed', 'user', userId), { ok: true }]
}

export function updateUser(state, { id, patch, actorId }) {
  const users = state.users.map((u) =>
    u.id === id
      ? { ...u, ...patch, departmentId: (patch.role ?? u.role) === 'officer' ? (patch.departmentId ?? u.departmentId) : null }
      : u
  )
  return [log({ ...state, users }, actorId, 'user.updated', 'user', id, JSON.stringify(patch)), { ok: true }]
}

// ---------- Complaints ----------
export function submitComplaint(state, { userId, title, description, attachmentName }) {
  const { department, confidence, priority } = classifyComplaint(`${title} ${description}`)
  const dept = department ? state.departments.find((d) => d.name === department) : null
  const routed = Boolean(dept) && confidence >= CONFIDENCE_THRESHOLD
  const id = nextId(state.complaints)
  const createdAt = now()
  const complaint = {
    id, title: title.trim(), description: description.trim(), status: routed ? 'Assigned' : 'Submitted', priority,
    userId, predictedDepartmentId: dept ? dept.id : null, departmentId: routed ? dept.id : null,
    confidence, routedBy: routed ? 'ai' : null, assignedOfficerId: null, attachmentName: attachmentName || null,
    createdAt, resolvedAt: null, correctedByAdmin: false,
  }
  let next = { ...state, complaints: [complaint, ...state.complaints] }
  let hid = nextId(next.history)
  const entries = [{ id: hid++, complaintId: id, changedBy: userId, oldStatus: null, newStatus: 'Submitted', changedAt: createdAt }]
  if (routed) entries.push({ id: hid, complaintId: id, changedBy: null, oldStatus: 'Submitted', newStatus: 'Assigned', changedAt: createdAt })
  next = { ...next, history: [...next.history, ...entries] }
  next = routed
    ? notify(next, officersOf(next, dept.id), 'complaint', `New complaint #${id} for ${dept.name}: ${complaint.title}`, `/complaints/${id}`)
    : notify(next, adminIds(next), 'triage', `Complaint #${id} needs manual triage (low AI confidence).`, '/admin')
  next = log(next, userId, 'complaint.submitted', 'complaint', id, routed ? `AI routed to ${dept.name} (${Math.round(confidence * 100)}%)` : 'Sent to triage')
  return [next, { ok: true, complaint, routed, departmentName: dept ? dept.name : null }]
}

export function changeStatus(state, { complaintId, newStatus, userId }) {
  const c = state.complaints.find((x) => x.id === complaintId)
  if (!c) return fail(state, 'Complaint not found.')
  if (!TRANSITIONS[c.status].includes(newStatus)) return fail(state, `A complaint cannot move from ${c.status} to ${newStatus}.`)
  const at = now()
  const complaints = state.complaints.map((x) =>
    x.id === complaintId ? { ...x, status: newStatus, resolvedAt: newStatus === 'Resolved' ? at : newStatus === 'In Progress' ? null : x.resolvedAt } : x
  )
  let next = {
    ...state, complaints,
    history: [...state.history, { id: nextId(state.history), complaintId, changedBy: userId, oldStatus: c.status, newStatus, changedAt: at }],
  }
  const link = `/complaints/${complaintId}`
  if (userId !== c.userId) next = notify(next, [c.userId], 'complaint', `Your complaint #${complaintId} is now ${newStatus}.`, link)
  else if (c.assignedOfficerId) next = notify(next, [c.assignedOfficerId], 'complaint', `Complaint #${complaintId} was marked ${newStatus} by the submitter.`, link)
  next = log(next, userId, 'complaint.status_changed', 'complaint', complaintId, `${c.status} -> ${newStatus}`)
  return [next, { ok: true }]
}

export function acceptComplaint(state, { complaintId, officerId }) {
  const c = state.complaints.find((x) => x.id === complaintId)
  if (!c) return fail(state, 'Complaint not found.')
  if (c.status !== 'Assigned') return fail(state, 'Only newly assigned complaints can be accepted.')
  const complaints = state.complaints.map((x) => (x.id === complaintId ? { ...x, assignedOfficerId: officerId } : x))
  return changeStatus({ ...state, complaints }, { complaintId, newStatus: 'In Progress', userId: officerId })
}

export function setPriority(state, { complaintId, priority, userId }) {
  const complaints = state.complaints.map((x) => (x.id === complaintId ? { ...x, priority } : x))
  return [log({ ...state, complaints }, userId, 'complaint.priority_changed', 'complaint', complaintId, priority), { ok: true }]
}

// Admin triage: give a complaint a department (or move it to another one).
export function assignDepartment(state, { complaintId, departmentId, userId }) {
  const c = state.complaints.find((x) => x.id === complaintId)
  if (!c) return fail(state, 'Complaint not found.')
  if (c.status === 'Resolved' || c.status === 'Closed') return fail(state, 'Finished complaints cannot be reassigned.')
  if (c.departmentId === departmentId) return fail(state, 'The complaint is already in that department.')
  const wasAi = c.routedBy === 'ai'
  const newStatus = c.status === 'Submitted' || c.status === 'In Progress' ? 'Assigned' : c.status
  const at = now()
  const complaints = state.complaints.map((x) =>
    x.id === complaintId
      ? { ...x, departmentId, routedBy: 'admin', correctedByAdmin: x.correctedByAdmin || wasAi, assignedOfficerId: null, status: newStatus }
      : x
  )
  let next = { ...state, complaints }
  if (newStatus !== c.status) {
    next = { ...next, history: [...next.history, { id: nextId(next.history), complaintId, changedBy: userId, oldStatus: c.status, newStatus, changedAt: at }] }
  }
  next = notify(next, officersOf(next, departmentId), 'complaint', `Complaint #${complaintId} was assigned to ${deptName(next, departmentId)}: ${c.title}`, `/complaints/${complaintId}`)
  next = notify(next, [c.userId], 'complaint', `Your complaint #${complaintId} was assigned to the ${deptName(next, departmentId)} department.`, `/complaints/${complaintId}`)
  next = log(next, userId, 'complaint.reassigned', 'complaint', complaintId, `-> ${deptName(next, departmentId)}${wasAi ? ' (AI choice corrected)' : ''}`)
  return [next, { ok: true }]
}

export function addComment(state, { complaintId, userId, body }) {
  const c = state.complaints.find((x) => x.id === complaintId)
  if (!c) return fail(state, 'Complaint not found.')
  const comment = { id: nextId(state.comments), complaintId, userId, body: body.trim(), createdAt: now() }
  let next = { ...state, comments: [...state.comments, comment] }
  const link = `/complaints/${complaintId}`
  const targets = userId === c.userId ? (c.assignedOfficerId ? [c.assignedOfficerId] : officersOf(next, c.departmentId)) : [c.userId]
  next = notify(next, targets.filter((t) => t !== userId), 'comment', `${userName(state, userId)} commented on complaint #${complaintId}.`, link)
  return [next, { ok: true }]
}

// ---------- Bookings ----------
const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && bStart < aEnd
function findConflict(state, facilityId, startTime, endTime, ignoreId) {
  return state.bookings.find(
    (b) => b.id !== ignoreId && b.facilityId === facilityId && b.status === 'approved' && overlaps(b.startTime, b.endTime, startTime, endTime)
  )
}

export function createBooking(state, { facilityId, userId, date, start, end, purpose }) {
  const facility = state.facilities.find((f) => f.id === Number(facilityId))
  if (!facility || !facility.isActive) return fail(state, 'This facility is not available for booking.')
  const startTime = `${date}T${start}`
  const endTime = `${date}T${end}`
  if (endTime <= startTime) return fail(state, 'End time must be after start time.')
  const clash = findConflict(state, facility.id, startTime, endTime)
  if (clash) return fail(state, `${facility.name} is already booked from ${hhmm(clash.startTime)} to ${hhmm(clash.endTime)} on that day.`)
  const booking = { id: nextId(state.bookings), facilityId: facility.id, userId, startTime, endTime, purpose: purpose.trim(), status: 'pending', approvedBy: null, createdAt: now() }
  let next = { ...state, bookings: [booking, ...state.bookings] }
  next = notify(next, officersOf(next, facility.departmentId), 'booking', `New booking request for ${facility.name} from ${userName(state, userId)}.`, '/officer')
  next = log(next, userId, 'booking.requested', 'booking', booking.id, facility.name)
  return [next, { ok: true, booking }]
}

export function decideBooking(state, { bookingId, decision, userId }) {
  const b = state.bookings.find((x) => x.id === bookingId)
  if (!b) return fail(state, 'Booking not found.')
  if (b.status !== 'pending') return fail(state, 'This booking has already been decided.')
  const facility = state.facilities.find((f) => f.id === b.facilityId)
  if (decision === 'approved') {
    const clash = findConflict(state, b.facilityId, b.startTime, b.endTime, b.id)
    if (clash) return fail(state, `Cannot approve: it overlaps an approved booking (${hhmm(clash.startTime)} to ${hhmm(clash.endTime)}).`)
  }
  const bookings = state.bookings.map((x) => (x.id === bookingId ? { ...x, status: decision, approvedBy: userId } : x))
  let next = { ...state, bookings }
  next = notify(next, [b.userId], 'booking', `Your booking for ${facility.name} was ${decision}.`, '/bookings')
  next = log(next, userId, `booking.${decision}`, 'booking', bookingId, facility.name)
  return [next, { ok: true }]
}

export function cancelBooking(state, { bookingId, userId }) {
  const b = state.bookings.find((x) => x.id === bookingId)
  if (!b || b.userId !== userId) return fail(state, 'You can only cancel your own bookings.')
  if (b.status === 'cancelled' || b.status === 'rejected') return fail(state, 'This booking is already closed.')
  const bookings = state.bookings.map((x) => (x.id === bookingId ? { ...x, status: 'cancelled' } : x))
  return [log({ ...state, bookings }, userId, 'booking.cancelled', 'booking', bookingId), { ok: true }]
}

// ---------- Maintenance ----------
export function createMaintenance(state, { facilityId, requesterId, title, description, priority }) {
  const facility = state.facilities.find((f) => f.id === Number(facilityId))
  if (!facility) return fail(state, 'Please choose a facility.')
  const request = {
    id: nextId(state.maintenance), facilityId: facility.id, requesterId, assignedOfficerId: null,
    title: title.trim(), description: description.trim(), status: 'Reported', priority, createdAt: now(),
  }
  const maintenanceDept = state.departments.find((d) => d.name === 'Maintenance')
  let next = { ...state, maintenance: [request, ...state.maintenance] }
  next = notify(next, maintenanceDept ? officersOf(next, maintenanceDept.id) : [], 'maintenance', `New maintenance request: ${request.title} (${facility.name}).`, '/officer')
  next = log(next, requesterId, 'maintenance.reported', 'maintenance', request.id, facility.name)
  return [next, { ok: true, request }]
}

export function updateMaintenance(state, { id, status, userId }) {
  const m = state.maintenance.find((x) => x.id === id)
  if (!m) return fail(state, 'Request not found.')
  const maintenance = state.maintenance.map((x) =>
    x.id === id ? { ...x, status, assignedOfficerId: x.assignedOfficerId ?? userId } : x
  )
  let next = { ...state, maintenance }
  next = notify(next, [m.requesterId], 'maintenance', `Your maintenance request "${m.title}" is now ${status}.`, '/maintenance')
  next = log(next, userId, 'maintenance.updated', 'maintenance', id, status)
  return [next, { ok: true }]
}

// ---------- Announcements and notifications ----------
export function visibleAnnouncements(state, user) {
  return state.announcements.filter((a) => {
    if (user.role === 'admin') return true
    if (a.targetRole && a.targetRole !== user.role) return false
    if (a.targetDepartmentId && a.targetDepartmentId !== user.departmentId) return false
    return true
  })
}

export function createAnnouncement(state, { title, body, createdBy, targetRole, targetDepartmentId }) {
  const item = {
    id: nextId(state.announcements), title: title.trim(), body: body.trim(), createdBy,
    targetRole: targetRole || null, targetDepartmentId: targetDepartmentId || null, createdAt: now(),
  }
  let next = { ...state, announcements: [item, ...state.announcements] }
  const audience = state.users.filter(
    (u) => u.id !== createdBy && u.isActive && (!item.targetRole || u.role === item.targetRole) && (!item.targetDepartmentId || u.departmentId === item.targetDepartmentId)
  )
  next = notify(next, audience.map((u) => u.id), 'announcement', `Announcement: ${item.title}`, '/dashboard')
  next = log(next, createdBy, 'announcement.created', 'announcement', item.id, item.title)
  return [next, { ok: true }]
}

export function deleteAnnouncement(state, { id, userId }) {
  return [log({ ...state, announcements: state.announcements.filter((a) => a.id !== id) }, userId, 'announcement.deleted', 'announcement', id), { ok: true }]
}

export function markRead(state, { id }) {
  return [{ ...state, notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)) }, { ok: true }]
}

export function markAllRead(state, { userId }) {
  return [{ ...state, notifications: state.notifications.map((n) => (n.userId === userId ? { ...n, isRead: true } : n)) }, { ok: true }]
}

// ---------- Facilities ----------
export function addFacility(state, { name, type, capacity, location, departmentId, userId }) {
  if (state.facilities.some((f) => f.name.toLowerCase() === name.trim().toLowerCase())) return fail(state, 'A facility with this name already exists.')
  const facility = { id: nextId(state.facilities), name: name.trim(), type, capacity: Number(capacity), location: location.trim(), isActive: true, departmentId: Number(departmentId) }
  return [log({ ...state, facilities: [...state.facilities, facility] }, userId, 'facility.created', 'facility', facility.id, facility.name), { ok: true }]
}

export function toggleFacility(state, { id, userId }) {
  const facilities = state.facilities.map((f) => (f.id === id ? { ...f, isActive: !f.isActive } : f))
  return [log({ ...state, facilities }, userId, 'facility.toggled', 'facility', id), { ok: true }]
}
