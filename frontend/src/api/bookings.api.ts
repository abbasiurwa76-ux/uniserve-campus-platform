import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  Booking,
  CreateBookingData,
  CreateRecurringBookingData,
  BookingFilters,
  PaginatedResponse,
  AvailabilityQuery,
  AvailabilityResult,
  CalendarEvent,
  DaySlots,
} from '@/types'

/**
 * Bookings API calls
 */

export const bookingsApi = {
  /**
   * Get paginated list of bookings with filters
   */
  getAll: async (filters?: BookingFilters): Promise<PaginatedResponse<Booking>> => {
    const response = await apiClient.get<PaginatedResponse<Booking>>(
      API_ENDPOINTS.BOOKINGS.BASE,
      { params: filters }
    )
    return response.data
  },

  /**
   * Get single booking by ID
   */
  getById: async (id: string): Promise<Booking> => {
    const response = await apiClient.get<Booking>(API_ENDPOINTS.BOOKINGS.BY_ID(id))
    return response.data
  },

  /**
   * Create new booking
   */
  create: async (data: CreateBookingData): Promise<Booking> => {
    const response = await apiClient.post<Booking>(
      API_ENDPOINTS.BOOKINGS.BASE,
      data
    )
    return response.data
  },

  /**
   * Create recurring booking (weekly)
   */
  createRecurring: async (data: CreateRecurringBookingData): Promise<Booking[]> => {
    const response = await apiClient.post<Booking[]>(
      API_ENDPOINTS.BOOKINGS.RECURRING,
      data
    )
    return response.data
  },

  /**
   * Approve booking (officer/admin only)
   */
  approve: async (id: string): Promise<Booking> => {
    const response = await apiClient.patch<Booking>(
      API_ENDPOINTS.BOOKINGS.APPROVE(id)
    )
    return response.data
  },

  /**
   * Reject booking (officer/admin only)
   */
  reject: async (id: string, reason: string): Promise<Booking> => {
    const response = await apiClient.patch<Booking>(
      API_ENDPOINTS.BOOKINGS.REJECT(id),
      { rejectionReason: reason }
    )
    return response.data
  },

  /**
   * Cancel booking
   */
  cancel: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.BOOKINGS.BY_ID(id))
  },

  /**
   * Reschedule booking
   */
  reschedule: async (
    id: string,
    startTime: string,
    endTime: string
  ): Promise<Booking> => {
    const response = await apiClient.patch<Booking>(
      API_ENDPOINTS.BOOKINGS.RESCHEDULE(id),
      { startTime, endTime }
    )
    return response.data
  },

  /**
   * Get calendar events (FullCalendar format)
   */
  getCalendar: async (start: string, end: string): Promise<CalendarEvent[]> => {
    const response = await apiClient.get<CalendarEvent[]>(
      API_ENDPOINTS.BOOKINGS.CALENDAR,
      { params: { start, end } }
    )
    return response.data
  },

  /**
   * Busy ranges for one facility on one day (times only)
   */
  getDaySlots: async (facilityId: string, date: string): Promise<DaySlots> => {
    const response = await apiClient.get<DaySlots>(`${API_ENDPOINTS.BOOKINGS.BASE}/day-slots`, {
      params: { facilityId, date },
    })
    return response.data
  },

  /**
   * Check availability for a time slot
   */
  checkAvailability: async (query: AvailabilityQuery): Promise<AvailabilityResult> => {
    const response = await apiClient.get<AvailabilityResult>(
      API_ENDPOINTS.BOOKINGS.AVAILABILITY,
      { params: query }
    )
    return response.data
  },
}
