/**
 * Application-wide constants and configuration values
 */

export const APP_NAME = import.meta.env.VITE_APP_NAME || 'UniServe'
export const APP_TAGLINE = import.meta.env.VITE_APP_TAGLINE || 'Smart University Campus Services'
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
export const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000'
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'

/** OAuth client ID for "Continue with Google"; the button is hidden when it is empty. */
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? ''

// User roles
export enum UserRole {
  STUDENT = 'STUDENT',
  FACULTY = 'FACULTY',
  DEPARTMENT_OFFICER = 'DEPARTMENT_OFFICER',
  ADMIN = 'ADMIN',
}

// Complaint statuses
export enum ComplaintStatus {
  SUBMITTED = 'SUBMITTED',
  ASSIGNED = 'ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
  REJECTED = 'REJECTED',
  REOPENED = 'REOPENED',
}

// Booking statuses
export enum BookingStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

// Priority levels
export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

// Content moderation
export enum ModerationStatus {
  PENDING = 'PENDING',
  AI_APPROVED = 'AI_APPROVED',
  SPAM = 'SPAM',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum VenueType {
  UNIVERSITY = 'UNIVERSITY',
  CITY = 'CITY',
}

// Status color mapping for badges
export const STATUS_COLORS: Record<string, string> = {
  SUBMITTED: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  ASSIGNED: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  IN_PROGRESS: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  RESOLVED: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  CLOSED: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
  REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  REOPENED: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  PENDING: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  APPROVED: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  CANCELLED: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
  AI_APPROVED: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  SPAM: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  REGISTERED: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  WAITLISTED: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  PAYMENT_PENDING: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  AWAITING_APPROVAL: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  NOT_REQUIRED: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
  PAID: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  FAILED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  REPORTED: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  COMPLETED: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  OPEN: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  CLAIMED: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  RETURNED: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
}

// Priority color mapping
export const PRIORITY_COLORS: Record<Priority, string> = {
  LOW: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
  MEDIUM: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  HIGH: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  URGENT: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

// Department list (from backend seed data — used by complaints / ops)
export const DEPARTMENTS = [
  'IT Department',
  'Maintenance',
  'Administration',
  'Transport',
  'Security',
]

// Academic departments (for teacher reviews and related academic flows)
export const ACADEMIC_DEPARTMENTS = [
  'Computer Science',
  'Software Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Business Administration',
  'Mathematics',
  'Physics',
  'English',
]

/** Departments selectable when submitting or filtering teacher reviews */
export const REVIEW_DEPARTMENTS = [
  ...DEPARTMENTS,
  ...ACADEMIC_DEPARTMENTS,
]

// Pagination defaults
export const DEFAULT_PAGE_SIZE = 10
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100]

// File upload constraints
export const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
export const ALLOWED_FILE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
]

// Demo user credentials (only shown when VITE_DEMO_MODE=true)
export const DEMO_CREDENTIALS = {
  admin: {
    email: 'admin@uniserve.edu',
    password: 'password123',
    role: 'Admin',
  },
  officer: {
    email: 'ali.khan@uniserve.edu',
    password: 'password123',
    role: 'Officer (IT)',
  },
  student: {
    email: 'muhammad.farooq@uniserve.edu',
    password: 'password123',
    role: 'Student',
  },
}

// API endpoint paths
export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/api/auth/register',
    LOGIN: '/api/auth/login',
    GOOGLE: '/api/auth/google',
    REFRESH: '/api/auth/refresh',
    LOGOUT: '/api/auth/logout',
    ME: '/api/auth/me',
  },
  COMPLAINTS: {
    BASE: '/api/complaints',
    BY_ID: (id: string) => `/api/complaints/${id}`,
    COMMENTS: (id: string) => `/api/complaints/${id}/comments`,
    STATUS: (id: string) => `/api/complaints/${id}/status`,
    ASSIGN: (id: string) => `/api/complaints/${id}/assign`,
    FEEDBACK: (id: string) => `/api/complaints/${id}/feedback`,
    REOPEN: (id: string) => `/api/complaints/${id}/reopen`,
    OVERDUE: '/api/complaints/overdue',
  },
  BOOKINGS: {
    BASE: '/api/bookings',
    BY_ID: (id: string) => `/api/bookings/${id}`,
    RECURRING: '/api/bookings/recurring',
    APPROVE: (id: string) => `/api/bookings/${id}/approve`,
    REJECT: (id: string) => `/api/bookings/${id}/reject`,
    RESCHEDULE: (id: string) => `/api/bookings/${id}/reschedule`,
    CALENDAR: '/api/bookings/calendar',
    AVAILABILITY: '/api/bookings/availability',
  },
  AI: {
    CLASSIFY: '/api/ai/classify',
    METRICS: '/api/ai/metrics',
    STATUS: '/api/ai/status',
  },
  PAST_PAPERS: {
    BASE: '/api/past-papers',
    BY_ID: (id: string) => `/api/past-papers/${id}`,
    DOWNLOAD: (id: string) => `/api/past-papers/${id}/download`,
  },
  TEACHER_REVIEWS: {
    BASE: '/api/teacher-reviews',
    BY_ID: (id: string) => `/api/teacher-reviews/${id}`,
    SUMMARY: '/api/teacher-reviews/summary',
  },
  EVENTS: {
    BASE: '/api/events',
    BY_ID: (id: string) => `/api/events/${id}`,
    MY_REGISTRATIONS: '/api/events/my-registrations',
    PENDING_PAYMENTS: '/api/events/registrations/pending-payments',
    REGISTER: (id: string) => `/api/events/${id}/register`,
    CANCEL: (id: string) => `/api/events/${id}/cancel`,
    REGISTRATIONS: (id: string) => `/api/events/${id}/registrations`,
    PAY: (id: string) => `/api/events/${id}/pay`,
    SIMULATE_PAY: (regId: string) =>
      `/api/events/registrations/${regId}/simulate-raast`,
    SLIP: (regId: string) => `/api/events/registrations/${regId}/slip`,
    APPROVE_PAYMENT: (regId: string) =>
      `/api/events/registrations/${regId}/approve-payment`,
    REJECT_PAYMENT: (regId: string) =>
      `/api/events/registrations/${regId}/reject-payment`,
  },
  MAINTENANCE: {
    BASE: '/api/maintenance',
    BY_ID: (id: string) => `/api/maintenance/${id}`,
    ASSIGN: (id: string) => `/api/maintenance/${id}/assign`,
    STATUS: (id: string) => `/api/maintenance/${id}/status`,
  },
  ANNOUNCEMENTS: {
    BASE: '/api/announcements',
    BY_ID: (id: string) => `/api/announcements/${id}`,
  },
  MODERATION: {
    QUEUE: '/api/moderation/queue',
    SPAM: '/api/moderation/spam',
    AUTO_APPROVED: '/api/moderation/auto-approved',
    APPROVE: (type: string, id: string) => `/api/moderation/${type}/${id}/approve`,
    REJECT: (type: string, id: string) => `/api/moderation/${type}/${id}/reject`,
  },
  NOTIFICATIONS: {
    BASE: '/api/notifications',
    READ: (id: string) => `/api/notifications/${id}/read`,
    READ_ALL: '/api/notifications/read-all',
  },
  USERS: '/api/users',
  DEPARTMENTS: '/api/departments',
  FACILITIES: '/api/facilities',
}

// Local storage keys
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  USER: 'user',
  THEME: 'theme',
}

// Date/time formats
export const DATE_FORMAT = 'MMM dd, yyyy'
export const TIME_FORMAT = 'h:mm a'
export const DATETIME_FORMAT = 'MMM dd, yyyy h:mm a'

// SLA response/resolution times (in hours)
export const SLA_TIMES = {
  URGENT: { response: 1, resolution: 24 },
  HIGH: { response: 4, resolution: 48 },
  MEDIUM: { response: 8, resolution: 72 },
  LOW: { response: 24, resolution: 120 },
}
