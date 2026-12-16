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
  phone?: string | null
  program?: string | null
  semester?: number | null
  bio?: string | null
  role: UserRole
  registrationId?: string | null
  avatarUrl?: string
  departmentId?: string | null
  department?: Department | null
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
  registrationId?: string
}

// ==================== Department Types ====================

export interface Department {
  id: string
  name: string
  code?: string | null
  description?: string | null
  email?: string | null
  phone?: string | null
  isActive?: boolean
  officerCount?: number
  openComplaints?: number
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
  location?: string | null
  predictedDepartment?: string | null
  aiConfidence?: number | null
  attachments?: ComplaintAttachment[]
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

export interface ComplaintAttachment {
  id: string
  fileName: string
  fileType: string
  fileSize: number
  uploadedAt: string
}

export interface ComplaintComment {
  id: string
  complaintId: string
  userId: string
  user?: User
  content: string
  isInternal: boolean
  createdAt: string
}

export interface ComplaintStatusHistory {
  id: string
  complaintId: string
  oldStatus: ComplaintStatus
  newStatus: ComplaintStatus
  changedById: string
  changedBy?: User
  notes?: string | null
  changedAt: string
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

export interface DaySlots {
  date: string
  openHour: number
  closeHour: number
  maxHours: number
  facility: { id: string; name: string; capacity: number }
  busy: Array<{ startTime: string; endTime: string; status: BookingStatus }>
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
  | 'ride-post'
  | 'complaint'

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

export type DutyStatus = 'ASSIGNED' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED'

export interface OfficerDuty {
  id: string
  title: string
  details: string | null
  priority: Priority
  dueAt: string | null
  status: DutyStatus
  assignedToId: string
  assignedTo?: { id: string; name: string; email: string; department?: { id: string; name: string } | null }
  assignedById: string
  assignedBy?: { id: string; name: string; role: string }
  officerNote: string | null
  startedAt: string | null
  completedAt: string | null
  createdAt: string
}

export interface DutyOfficer {
  id: string
  name: string
  email: string
  department: { id: string; name: string } | null
  openDuties: number
}

export interface PaperComment {
  id: string
  content: string
  questionRef: string | null
  createdAt: string
  author: { id: string; name: string; role?: string }
  canDelete: boolean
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
  seatsTaken?: number
  seatsLeft?: number
  posterUrl?: string | null
  externalLink?: string | null
  moderationStatus?: ModerationStatus
  createdAt: string
  updatedAt: string
}

export interface RegisterEventData {
  attendeeName: string
  attendeePhone: string
  ticketQuantity: number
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
  posterUrl?: string
  externalLink?: string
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
  attendeeName?: string | null
  attendeePhone?: string | null
  ticketQuantity?: number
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

// ==================== Lost & Found ====================

export type LostFoundType = 'LOST' | 'FOUND'
export type LostFoundStatus = 'OPEN' | 'CLAIMED' | 'RETURNED' | 'CLOSED'
export type LostFoundCategory =
  | 'ELECTRONICS'
  | 'DOCUMENTS'
  | 'ID_CARD'
  | 'KEYS'
  | 'BAGS'
  | 'CLOTHING'
  | 'BOOKS'
  | 'ACCESSORIES'
  | 'OTHER'

export interface PersonRef {
  id?: string
  name: string
  email?: string
}

export interface LostFoundItem {
  id: string
  type: LostFoundType
  title: string
  description: string
  category: LostFoundCategory
  location: string
  occurredOn: string
  imageUrl?: string | null
  status: LostFoundStatus
  reportedById: string
  reportedBy: PersonRef | null
  claimedBy: PersonRef | null
  claimMessage: string | null
  claimedAt?: string | null
  resolvedBy?: PersonRef | null
  resolvedAt?: string | null
  createdAt: string
  permissions: {
    canClaim: boolean
    canResolve: boolean
    isReporter: boolean
    isModerator: boolean
  }
}

// ==================== Transport ====================

export type VehicleType = 'CAR' | 'VAN' | 'COASTER' | 'BUS'
export type TransportStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED'

export interface TransportRequest {
  id: string
  requesterId: string
  requester: { id: string; name: string; email: string; role: UserRole } | null
  vehicleType: VehicleType
  pickupLocation: string
  destination: string
  departureTime: string
  returnTime?: string | null
  passengers: number
  purpose: string
  status: TransportStatus
  vehicleNumber?: string | null
  driverName?: string | null
  driverPhone?: string | null
  officerNotes?: string | null
  handledBy?: PersonRef | null
  createdAt: string
}

// ==================== Dashboard ====================

export type Counts = Record<string, number>

export interface TrendPoint {
  date: string
  count: number
}

export interface PersonalStats {
  scope: 'personal'
  complaints: { byStatus: Counts; open: number; total: number }
  bookings: { byStatus: Counts; pending: number; total: number }
  transport: { byStatus: Counts; pending: number; total: number }
  lostFound: { active: number }
  notifications: { unread: number }
  events: { upcoming: number }
  recentComplaints: Array<{
    id: string
    title: string
    status: ComplaintStatus
    priority: Priority
    department: string | null
    updatedAt: string
  }>
}

export interface DepartmentStats {
  scope: 'department'
  department: { id: string; name: string; code: string | null } | null
  message?: string
  complaints?: {
    byStatus: Counts
    byPriority: Counts
    open: number
    total: number
    overdue: number
    assignedToMe: number
    unassigned: number
    avgResolutionHours: number | null
    avgRating: number | null
    ratingCount: number
    trend: TrendPoint[]
  }
  queues?: Record<string, number>
  notifications?: { unread: number }
  urgentQueue?: Array<{
    id: string
    title: string
    status: ComplaintStatus
    priority: Priority
    isOverdue: boolean
    submittedBy?: string
    assignedTo: string | null
    createdAt: string
  }>
}

export interface AdminStats {
  scope: 'admin'
  users: { byRole: Counts; total: number }
  complaints: {
    byStatus: Counts
    open: number
    total: number
    overdue: number
    unrouted: number
    byDepartment: Array<{
      department: string
      total: number
      open: number
      overdue: number
      avgRating: number | null
    }>
    trend: TrendPoint[]
  }
  ai: {
    classified: number
    autoRouted: number
    autoRouteRate: number | null
    avgConfidence: number | null
    agreementRate: number | null
  }
  queues: {
    bookingsPending: number
    maintenanceOpen: number
    transportPending: number
    lostFoundActive: number
  }
}

export type DashboardStats = PersonalStats | DepartmentStats | AdminStats

// ==================== Commute ====================

export interface BusStop {
  stop: string
  time: string
}

export interface BusRoute {
  id: string
  routeNumber: string
  name: string
  stops: BusStop[]
  returnDeparture: string
  operatingDays: string
  vehicleNumber: string | null
  seats: number
  farePerMonth: number
  contactPhone: string | null
  notes: string | null
  isActive: boolean
}

export type BusRouteInput = Omit<BusRoute, 'id' | 'isActive' | 'vehicleNumber' | 'contactPhone' | 'notes'> & {
  vehicleNumber?: string
  contactPhone?: string
  notes?: string
}

export type RidePostType = 'OFFER' | 'REQUEST'

export interface RidePost {
  id: string
  type: RidePostType
  fromArea: string
  toArea: string
  departureTime: string
  returnTime: string | null
  days: string
  seats: number
  contactPhone: string
  vehicle: string | null
  costPerMonth: number | null
  notes: string | null
  isActive: boolean
  createdAt: string
  postedBy: { id: string; name: string }
  isOwner: boolean
  moderationStatus?: string
  rejectionReason?: string | null
  aiReviewNote?: string | null
}

export interface RidePostInput {
  type: RidePostType
  fromArea: string
  toArea: string
  departureTime: string
  returnTime?: string
  days: string
  seats: number
  contactPhone: string
  vehicle?: string
  costPerMonth?: number
  notes?: string
}
