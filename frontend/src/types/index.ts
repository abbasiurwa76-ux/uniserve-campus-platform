/**
 * TypeScript type definitions for the entire application
 * Matching backend entity structures
 */

import {
  UserRole,
  ComplaintStatus,
  BookingStatus,
  Priority,
  ModerationStatus,
  VenueType,
} from '@/utils/constants'

// ==================== User Types ====================

export interface User {
  id: string
  email: string
  name: string
  role: UserRole
  registrationId: string
  phone?: string
  avatarUrl?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthResponse extends AuthTokens {
  user: User
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData {
  name: string
  email: string
  password: string
  confirmPassword: string
  registrationId: string
  phone?: string
}

// ==================== Department Types ====================

export interface Department {
  id: string
  name: string
  description?: string
  headOfficerId?: string
  contactEmail?: string
  createdAt: string
  updatedAt: string
}

// ==================== Facility Types ====================

export interface Facility {
  id: string
  name: string
  type: string
  capacity: number
  location?: string
  building?: string
  roomNumber?: string
  description?: string
  amenities?: string[] | string
  isAvailable: boolean
  managedByDepartmentId?: string
  department?: Department
  createdAt: string
  updatedAt: string
}

export interface CreateFacilityData {
  name: string
  type: string
  building?: string
  roomNumber?: string
  capacity?: number
  description?: string
  amenities?: string
  isAvailable?: boolean
}

// ==================== Complaint Types ====================

export interface Complaint {
  id: string
  title: string
  description: string
  status: ComplaintStatus
  priority: Priority
  submittedById: string
  submittedBy?: User
  departmentId?: string
  department?: Department
  assignedToId?: string
  assignedTo?: User
  location?: string
  attachments?: string[]
  dueDate?: string
  isOverdue: boolean
  studentFeedback?: string
  studentRating?: number
  reopenCount: number
  createdAt: string
  updatedAt: string
  resolvedAt?: string
  closedAt?: string
  comments?: ComplaintComment[]
  statusHistory?: ComplaintStatusHistory[]
}

export interface ComplaintComment {
  id: string
  complaintId: string
  userId: string
  user?: User
  text: string
  isInternal: boolean
  createdAt: string
  updatedAt: string
}

export interface ComplaintStatusHistory {
  id: string
  complaintId: string
  status: ComplaintStatus
  changedById: string
  changedBy?: User
  comment?: string
  createdAt: string
}

export interface CreateComplaintData {
  title: string
  description: string
  departmentId?: string
  priority?: Priority
  location?: string
  files?: File[]
}

export interface UpdateComplaintStatusData {
  status: ComplaintStatus
  comment?: string
}

export interface ComplaintFeedbackData {
  studentFeedback: string
  studentRating: number
}

export interface ClassificationResult {
  department: string
  confidence: number
  priority: Priority
  suggestedDepartmentId?: string
}

// ==================== Booking Types ====================

export interface Booking {
  id: string
  facilityId: string
  facility?: Facility
  userId: string
  user?: User
  startTime: string
  endTime: string
  purpose: string
  status: BookingStatus
  isRecurring: boolean
  parentBookingId?: string
  recurrencePattern?: string
  approvedById?: string
  approvedBy?: User
  rejectionReason?: string
  createdAt: string
  updatedAt: string
}

export interface CreateBookingData {
  facilityId: string
  startTime: string
  endTime: string
  purpose: string
}

export interface CreateRecurringBookingData extends CreateBookingData {
  recurrencePattern: 'WEEKLY'
  occurrences: number
}

export interface BookingApprovalData {
  status: 'APPROVED' | 'REJECTED'
  rejectionReason?: string
}

export interface AvailabilityQuery {
  facilityId: string
  startTime: string
  endTime: string
}

export interface AvailabilityResult {
  available: boolean
  conflicts: Booking[]
}

// ==================== AI Types ====================

export interface AIClassificationRequest {
  title: string
  description: string
}

export interface AIMetrics {
  accuracy: number
  totalPredictions: number
  perClassAccuracy: Record<string, number>
  lastUpdated: string
}

export interface AIStatus {
  modelLoaded: boolean
  vocabularySize: number
  supportedDepartments: string[]
}

// ==================== Pagination ====================

export interface PaginationParams {
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'ASC' | 'DESC'
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

// ==================== Filter Types ====================

export interface ComplaintFilters extends PaginationParams {
  status?: ComplaintStatus
  priority?: Priority
  departmentId?: string
  assignedToId?: string
  submittedById?: string
  isOverdue?: boolean
  search?: string
}

export interface BookingFilters extends PaginationParams {
  status?: BookingStatus
  facilityId?: string
  userId?: string
  startDate?: string
  endDate?: string
}

// ==================== API Response Types ====================

export interface ApiError {
  message: string
  statusCode: number
  error?: string
  details?: any
}

export interface ApiSuccess<T = any> {
  success: true
  data: T
  message?: string
}

// ==================== Form State ====================

export interface FormError {
  field: string
  message: string
}

export interface FormState<T> {
  data: T
  errors: FormError[]
  isSubmitting: boolean
  isValid: boolean
}

// ==================== Notification ====================

export interface Notification {
  id: string
  userId: string
  title: string
  message: string
  type: string
  isRead: boolean
  relatedEntityType?: string
  relatedEntityId?: string
  createdAt: string
}

// ==================== Past Papers ====================

export interface PastPaper {
  id: string
  title: string
  courseCode: string
  courseName: string
  semester: string
  year: number
  fileUrl?: string | null
  description?: string
  departmentId?: string
  uploadedById: string
  uploadedBy?: User
  moderationStatus?: ModerationStatus
  aiSpamScore?: number | null
  aiReviewNote?: string | null
  createdAt: string
  updatedAt?: string
}

export type ModerationContentType =
  | 'past-paper'
  | 'teacher-review'
  | 'maintenance'
  | 'event'

export interface ModerationQueueItem {
  type: ModerationContentType
  id: string
  title: string
  summary: string
  submittedBy: { id: string; name: string; email: string } | null
  createdAt: string
  moderationStatus: ModerationStatus
  aiSpamScore: number | null
  aiReviewNote: string | null
}

export interface CreatePastPaperData {
  title: string
  courseCode: string
  courseName: string
  semester: string
  year: number
  fileUrl: string
  departmentId?: string
  description?: string
}

export interface PastPaperFilters extends PaginationParams {
  courseCode?: string
  semester?: string
  year?: number
  search?: string
}

// ==================== Teacher Reviews ====================

export interface TeacherReview {
  id: string
  teacherName: string
  department: string
  courseCode?: string
  rating: number
  comment: string
  isAnonymous: boolean
  studentId?: string
  student?: User
  moderationStatus?: ModerationStatus
  aiSpamScore?: number | null
  aiReviewNote?: string | null
  createdAt: string
  updatedAt?: string
}

export interface CreateTeacherReviewData {
  teacherName: string
  department: string
  courseCode?: string
  rating: number
  comment: string
  isAnonymous?: boolean
}

export interface TeacherReviewFilters extends PaginationParams {
  teacherName?: string
  department?: string
  courseCode?: string
  minRating?: number
}

export interface TeacherRatingSummary {
  teacherName: string
  department: string
  averageRating: number
  reviewCount: number
}

// ==================== Campus Events ====================

export type PaymentStatus = 'NOT_REQUIRED' | 'PENDING' | 'PAID' | 'FAILED'

export type EventRegistrationStatus =
  | 'REGISTERED'
  | 'WAITLISTED'
  | 'CANCELLED'
  | 'PAYMENT_PENDING'
  | 'AWAITING_APPROVAL'

export interface CampusEvent {
  id: string
  title: string
  description: string
  location: string
  city?: string
  venueType?: VenueType | string
  startTime: string
  endTime: string
  capacity: number
  status: string
  isPaid?: boolean
  feeAmount?: number | string
  raastMerchantId?: string | null
  createdById: string
  createdBy?: User
  registrationCount?: number
  moderationStatus?: ModerationStatus
  createdAt: string
  updatedAt: string
}

export interface CreateEventData {
  title: string
  description: string
  location: string
  city?: string
  venueType?: VenueType | string
  startTime: string
  endTime: string
  capacity: number
  status?: string
  isPaid?: boolean
  feeAmount?: number
  raastMerchantId?: string
}

export interface EventFilters extends PaginationParams {
  status?: string
  search?: string
  city?: string
  venueType?: string
}

export interface EventRegistration {
  id: string
  eventId: string
  userId: string
  status: EventRegistrationStatus | string
  paymentStatus?: PaymentStatus | string
  raastReference?: string | null
  paidAt?: string | null
  amountPaid?: number | string | null
  approvedById?: string | null
  approvedAt?: string | null
  barcode?: string | null
  event?: CampusEvent
  user?: User
  createdAt: string
}

export interface PayEventData {
  raastReference: string
}

// ==================== Maintenance ====================

export interface MaintenanceRequest {
  id: string
  title: string
  description: string
  facilityId: string
  facility?: Facility
  priority: Priority
  status: string
  requesterId: string
  requester?: User
  assignedToId?: string
  assignedTo?: User
  completedAt?: string
  createdAt: string
  updatedAt: string
}

export interface CreateMaintenanceData {
  title: string
  description: string
  facilityId: string
  priority?: Priority
}

export interface MaintenanceFilters extends PaginationParams {
  status?: string
  priority?: Priority
  facilityId?: string
  assignedToId?: string
}

// ==================== Announcements ====================

export interface Announcement {
  id: string
  title: string
  content: string
  targetRole?: string
  targetDepartmentId?: string
  isActive: boolean
  createdById: string
  createdBy?: User
  createdAt: string
  updatedAt: string
}

export interface AnnouncementFilters extends PaginationParams {
  targetRole?: string
  targetDepartmentId?: string
  isActive?: boolean
}

// ==================== Dashboard Stats ====================

export interface DashboardStats {
  totalComplaints: number
  activeComplaints: number
  resolvedComplaints: number
  overdueComplaints: number
  totalBookings: number
  pendingBookings: number
  complaintsByStatus: Record<ComplaintStatus, number>
  complaintsByPriority: Record<Priority, number>
  complaintsByDepartment: Record<string, number>
  recentComplaints: Complaint[]
  recentBookings: Booking[]
}

// ==================== Calendar Event ====================

export interface CalendarEvent {
  id: string
  title: string
  start: string
  end: string
  resourceId?: string
  extendedProps?: {
    booking?: Booking
    status?: BookingStatus
  }
}

// ==================== Theme ====================

export type Theme = 'light' | 'dark' | 'system'
