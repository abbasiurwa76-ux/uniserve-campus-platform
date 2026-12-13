// Constants, the temporary keyword classifier and the demo seed data.
// The shape of the data follows the ERD (docs/database/erd.md), so swapping
// this layer for the NestJS API in Sprint 3 only changes services/.

export const STATUSES = ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed']
export const PRIORITIES = ['High', 'Medium', 'Low']
export const MAINTENANCE_STATUSES = ['Reported', 'In Progress', 'Completed']
export const CONFIDENCE_THRESHOLD = 0.6
export const BOOKING_RULES = { open: '08:00', close: '20:00', maxMinutes: 240 }

// Which status a complaint may move to next.
export const TRANSITIONS = {
  Submitted: [],
  Assigned: ['In Progress'],
  'In Progress': ['Resolved'],
  Resolved: ['Closed', 'In Progress'],
  Closed: [],
}

// One-click demo logins shown on the login page.
export const DEMO_ACCOUNTS = [
  { label: 'Student', email: 'student@uniserve.edu', password: 'Student@123', text: 'Submit complaints, book facilities, report issues' },
  { label: 'Faculty / Staff', email: 'staff@uniserve.edu', password: 'Staff@123', text: 'Same tools as students, for teaching staff' },
  { label: 'IT Officer', email: 'it@uniserve.edu', password: 'Officer@123', text: 'Resolve department complaints, approve bookings' },
  { label: 'Administrator', email: 'admin@uniserve.edu', password: 'Admin@123', text: 'Triage, users, facilities, analytics and reports' },
]

// ---------- Temporary keyword classifier (replaced by the Naive Bayes AI module) ----------
const KEYWORDS = {
  IT: ['wifi', 'wi-fi', 'internet', 'computer', 'pc', 'portal', 'network', 'printer', 'password', 'software', 'projector', 'login', 'server'],
  Hostel: ['hostel', 'mess', 'warden', 'laundry', 'dorm', 'roommate', 'room service'],
  Transport: ['bus', 'transport', 'route', 'driver', 'pickup', 'shuttle'],
  Maintenance: ['broken', 'leak', 'leaking', 'fan', 'light', 'door', 'toilet', 'repair', 'window', 'ac', 'plumbing', 'electric'],
  Academics: ['exam', 'grade', 'marks', 'class', 'teacher', 'course', 'attendance', 'result', 'timetable', 'syllabus'],
}
const HIGH_WORDS = ['urgent', 'emergency', 'leak', 'leaking', 'fire', 'danger', 'unsafe', 'flood', 'shock', 'no water', 'no electricity']
const LOW_WORDS = ['suggestion', 'minor', 'whenever', 'request']

export function classifyComplaint(text) {
  const lower = text.toLowerCase()
  const has = (w) => new RegExp(`(^|[^a-z])${w.replace(/[-]/g, '\\-')}([^a-z]|$)`).test(lower)
  const scores = Object.entries(KEYWORDS).map(([dept, words]) => [dept, words.filter(has).length])
  const total = scores.reduce((sum, [, n]) => sum + n, 0)
  const priority = HIGH_WORDS.some(has) ? 'High' : LOW_WORDS.some(has) ? 'Low' : 'Medium'
  if (total === 0) return { department: null, confidence: 0, priority }
  const [department, hits] = scores.sort((a, b) => b[1] - a[1])[0]
  return { department, confidence: Math.min(0.95, hits / total), priority }
}

// ---------- Demo seed data ----------
const pad = (n) => String(n).padStart(2, '0')
export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function buildSeed() {
  const ago = (days, hours = 0) => new Date(Date.now() - days * 864e5 - hours * 36e5).toISOString()
  const dayOffset = (n) => {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return toDateStr(d)
  }
  const created = ago(30)

  const departments = [
    { id: 1, name: 'IT', description: 'Network, portal, computers and labs' },
    { id: 2, name: 'Hostel', description: 'Hostel, mess and laundry' },
    { id: 3, name: 'Transport', description: 'Buses, routes and pickups' },
    { id: 4, name: 'Maintenance', description: 'Repairs, electrical and plumbing' },
    { id: 5, name: 'Academics', description: 'Classes, exams and results' },
  ]

  const u = (id, regId, name, email, password, role, departmentId = null) => ({
    id, regId, name, email, password, role, departmentId, isActive: true, createdAt: created,
  })
  const users = [
    u(1, 'ADM-001', 'Admin User', 'admin@uniserve.edu', 'Admin@123', 'admin'),
    u(2, 'OFF-IT1', 'IT Officer', 'it@uniserve.edu', 'Officer@123', 'officer', 1),
    u(3, 'OFF-HS1', 'Hostel Officer', 'hostel@uniserve.edu', 'Officer@123', 'officer', 2),
    u(4, 'OFF-TR1', 'Transport Officer', 'transport@uniserve.edu', 'Officer@123', 'officer', 3),
    u(5, 'OFF-MT1', 'Maintenance Officer', 'maintenance@uniserve.edu', 'Officer@123', 'officer', 4),
    u(6, 'OFF-AC1', 'Academics Officer', 'academics@uniserve.edu', 'Officer@123', 'officer', 5),
    u(7, '2022-1001', 'Demo Student', 'student@uniserve.edu', 'Student@123', 'student'),
    u(8, '2022-1002', 'Ayesha Khan', 'ayesha@uniserve.edu', 'Student@123', 'student'),
    u(9, 'FAC-2001', 'Dr. Ali Raza', 'staff@uniserve.edu', 'Staff@123', 'staff'),
  ]

  const facilities = [
    { id: 1, name: 'Seminar Hall', type: 'hall', capacity: 150, location: 'Block A', isActive: true, departmentId: 5 },
    { id: 2, name: 'Computer Lab 1', type: 'lab', capacity: 40, location: 'Block B, floor 1', isActive: true, departmentId: 1 },
    { id: 3, name: 'Computer Lab 2', type: 'lab', capacity: 40, location: 'Block B, floor 2', isActive: true, departmentId: 1 },
    { id: 4, name: 'Conference Room', type: 'room', capacity: 20, location: 'Admin block', isActive: true, departmentId: 5 },
    { id: 5, name: 'Sports Hall', type: 'hall', capacity: 200, location: 'Sports complex', isActive: true, departmentId: 4 },
    { id: 6, name: 'Library Discussion Room', type: 'room', capacity: 10, location: 'Library, floor 2', isActive: true, departmentId: 5 },
  ]

  // Complaints are described by their status steps: [status, daysAgo, changedByUserId (null = system)]
  const complaints = []
  const history = []
  let hid = 1
  const add = (c, steps) => {
    let prev = null
    steps.forEach(([status, d, by]) => {
      history.push({ id: hid++, complaintId: c.id, changedBy: by, oldStatus: prev, newStatus: status, changedAt: ago(d) })
      prev = status
    })
    const resolvedStep = steps.find((s) => s[0] === 'Resolved')
    complaints.push({
      attachmentName: null,
      correctedByAdmin: false,
      ...c,
      status: steps[steps.length - 1][0],
      createdAt: ago(steps[0][1]),
      resolvedAt: resolvedStep ? ago(resolvedStep[1]) : null,
    })
  }
  const base = (id, title, description, userId, priority, departmentId, predictedDepartmentId, confidence, routedBy, assignedOfficerId = null) => ({
    id, title, description, userId, priority, departmentId, predictedDepartmentId, confidence, routedBy, assignedOfficerId,
  })

  add(base(1, 'Wi-Fi down in library', 'The Wi-Fi has not worked on the second floor of the library since morning.', 7, 'Medium', 1, 1, 0.92, 'ai', 2),
    [['Submitted', 2, 7], ['Assigned', 2, null], ['In Progress', 1, 2]])
  add(base(2, 'Water leakage in hostel block B', 'Water is leaking from the ceiling of the corridor on the first floor.', 7, 'High', 2, 2, 0.81, 'ai'),
    [['Submitted', 3, 7], ['Assigned', 3, null]])
  add(base(3, 'Bus route 5 arrives late every day', 'The morning bus on route 5 has been arriving 20 minutes late all week.', 8, 'Medium', 3, 3, 0.88, 'ai', 4),
    [['Submitted', 6, 8], ['Assigned', 6, null], ['In Progress', 5, 4], ['Resolved', 4, 4], ['Closed', 3, 8]])
  add(base(4, 'Broken ceiling fan in Lab 3', 'The ceiling fan in Lab 3 is broken and makes a loud noise.', 9, 'Medium', 4, 4, 0.75, 'ai', 5),
    [['Submitted', 5, 9], ['Assigned', 5, null], ['In Progress', 4, 5], ['Resolved', 1, 5]])
  add(base(5, 'Exam marks not updated on portal', 'My mid-term exam marks are still not visible on the student portal.', 8, 'Medium', 5, 5, 0.67, 'ai'),
    [['Submitted', 4, 8], ['Assigned', 4, null]])
  add(base(6, 'Problem near the main gate', 'Something is wrong near the main gate and nobody has fixed it yet.', 8, 'Medium', null, null, 0, null),
    [['Submitted', 0, 8]])
  add(base(7, 'Printer in hostel office not working', 'The printer in the hostel office has stopped working again.', 7, 'Medium', null, 1, 0.5, null),
    [['Submitted', 0.3, 7]])
  add({ ...base(8, 'Water cooler leaking in department corridor', 'The water cooler near the staff room is leaking onto the floor.', 9, 'High', 4, 2, 0.6, 'admin', 5), correctedByAdmin: true },
    [['Submitted', 7, 9], ['Assigned', 7, 1], ['In Progress', 6, 5], ['Resolved', 5, 5], ['Closed', 4, 9]])
  complaints.sort((a, b) => b.id - a.id)

  const comments = [
    { id: 1, complaintId: 1, userId: 2, body: 'A technician has been sent to check the access points.', createdAt: ago(1) },
    { id: 2, complaintId: 3, userId: 4, body: 'Driver schedule corrected from Monday.', createdAt: ago(4) },
  ]

  const bookings = [
    { id: 1, facilityId: 1, userId: 9, startTime: `${dayOffset(1)}T10:00`, endTime: `${dayOffset(1)}T12:00`, purpose: 'Department seminar on research methods', status: 'pending', approvedBy: null, createdAt: ago(0.5) },
    { id: 2, facilityId: 2, userId: 7, startTime: `${dayOffset(1)}T14:00`, endTime: `${dayOffset(1)}T16:00`, purpose: 'Group project coding session', status: 'approved', approvedBy: 2, createdAt: ago(1) },
    { id: 3, facilityId: 1, userId: 8, startTime: `${dayOffset(3)}T09:00`, endTime: `${dayOffset(3)}T11:00`, purpose: 'Society orientation meeting', status: 'approved', approvedBy: 6, createdAt: ago(2) },
  ]

  const maintenance = [
    { id: 1, facilityId: 2, requesterId: 9, assignedOfficerId: null, title: 'Projector bulb is dim', description: 'The projector in Computer Lab 1 is very dim and hard to read.', status: 'Reported', priority: 'Medium', createdAt: ago(1) },
    { id: 2, facilityId: 5, requesterId: 7, assignedOfficerId: 5, title: 'Broken light near the court', description: 'Two floodlights are not working in the Sports Hall.', status: 'In Progress', priority: 'High', createdAt: ago(3) },
  ]

  const announcements = [
    { id: 1, title: 'Mid-term exam schedule released', body: 'The mid-term timetable is now available. Check your course page for room allocation.', createdBy: 6, targetRole: null, targetDepartmentId: null, createdAt: ago(1) },
    { id: 2, title: 'Transport route change from Monday', body: 'Route 5 will pick up students from the new stop near Gate 2.', createdBy: 4, targetRole: 'student', targetDepartmentId: null, createdAt: ago(2) },
    { id: 3, title: 'Library Wi-Fi maintenance on Friday', body: 'The library network will be offline from 2 pm to 4 pm for upgrades.', createdBy: 2, targetRole: null, targetDepartmentId: null, createdAt: ago(0.2) },
  ]

  const notifications = [
    { id: 1, userId: 7, type: 'complaint', message: 'Complaint #1 is now In Progress.', link: '/complaints/1', isRead: false, createdAt: ago(1) },
    { id: 2, userId: 1, type: 'triage', message: 'Complaint #6 needs manual triage (low AI confidence).', link: '/admin', isRead: false, createdAt: ago(0.1) },
    { id: 3, userId: 1, type: 'triage', message: 'Complaint #7 needs manual triage (low AI confidence).', link: '/admin', isRead: false, createdAt: ago(0.3) },
    { id: 4, userId: 2, type: 'booking', message: 'New booking request for Computer Lab 1 was approved by you.', link: '/officer', isRead: true, createdAt: ago(1) },
  ]

  const audit = [
    { id: 1, userId: 1, action: 'complaint.reassigned', entityType: 'complaint', entityId: 8, details: 'AI suggested Hostel, admin assigned Maintenance', createdAt: ago(7) },
    { id: 2, userId: 2, action: 'booking.approved', entityType: 'booking', entityId: 2, details: 'Computer Lab 1', createdAt: ago(1) },
  ]

  return { departments, users, facilities, complaints, comments, history, bookings, maintenance, announcements, notifications, audit }
}
