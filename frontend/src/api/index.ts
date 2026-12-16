/**
 * Central export point for all API services
 */

export { apiClient, getErrorMessage } from './client'
export { authApi } from './auth.api'
export { complaintsApi } from './complaints.api'
export { bookingsApi } from './bookings.api'
export { aiApi } from './ai.api'
export { pastPapersApi } from './pastPapers.api'
export { teacherReviewsApi } from './teacherReviews.api'
export { eventsApi } from './events.api'
export { maintenanceApi } from './maintenance.api'
export { announcementsApi } from './announcements.api'
export { notificationsApi } from './notifications.api'
export { facilitiesApi } from './facilities.api'
export { moderationApi } from './moderation.api'
export { dutiesApi } from './duties.api'
export type { CreateDutyInput } from './duties.api'
export {
  dashboardApi,
  lostFoundApi,
  transportApi,
  commuteApi,
  usersApi,
  departmentsApi,
  complaintWorkflowApi,
  passwordApi,
  notificationCountApi,
  isAdminStats,
  isDepartmentStats,
  isPersonalStats,
} from './campus.api'
