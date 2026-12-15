import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  CampusEvent,
  CreateEventData,
  EventFilters,
  EventRegistration,
  PaginatedResponse,
  PayEventData,
  RegisterEventData,
} from '@/types'

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.URL.revokeObjectURL(url)
}

export const eventsApi = {
  getAll: async (filters?: EventFilters): Promise<PaginatedResponse<CampusEvent>> => {
    const response = await apiClient.get<PaginatedResponse<CampusEvent>>(
      API_ENDPOINTS.EVENTS.BASE,
      { params: filters }
    )
    return response.data
  },

  getById: async (id: string): Promise<CampusEvent> => {
    const response = await apiClient.get<CampusEvent>(API_ENDPOINTS.EVENTS.BY_ID(id))
    return response.data
  },

  create: async (data: CreateEventData): Promise<CampusEvent> => {
    const response = await apiClient.post<CampusEvent>(API_ENDPOINTS.EVENTS.BASE, data)
    return response.data
  },

  register: async (id: string, data: RegisterEventData): Promise<EventRegistration> => {
    const response = await apiClient.post<EventRegistration>(
      API_ENDPOINTS.EVENTS.REGISTER(id),
      data
    )
    return response.data
  },

  cancelRegistration: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.EVENTS.REGISTER(id))
  },

  getMyRegistrations: async (): Promise<EventRegistration[]> => {
    const response = await apiClient.get<EventRegistration[]>(
      API_ENDPOINTS.EVENTS.MY_REGISTRATIONS
    )
    return response.data
  },

  cancel: async (id: string): Promise<CampusEvent> => {
    const response = await apiClient.patch<CampusEvent>(API_ENDPOINTS.EVENTS.CANCEL(id))
    return response.data
  },

  /** Submit Raast transaction reference after registering for a paid event. */
  pay: async (eventId: string, data: PayEventData): Promise<EventRegistration> => {
    const response = await apiClient.post<EventRegistration>(
      API_ENDPOINTS.EVENTS.PAY(eventId),
      data
    )
    return response.data
  },

  /** Demo helper — simulates a successful Raast payment. */
  simulatePayment: async (registrationId: string): Promise<EventRegistration> => {
    const response = await apiClient.post<EventRegistration>(
      API_ENDPOINTS.EVENTS.SIMULATE_PAY(registrationId)
    )
    return response.data
  },

  /** Download registration slip as PDF. */
  downloadSlip: async (registrationId: string): Promise<void> => {
    const response = await apiClient.get(API_ENDPOINTS.EVENTS.SLIP(registrationId), {
      responseType: 'blob',
    })
    const blob = new Blob([response.data], { type: 'application/pdf' })
    triggerBlobDownload(blob, `event-slip-${registrationId.slice(0, 8)}.pdf`)
  },

  getRegistrations: async (eventId: string): Promise<EventRegistration[]> => {
    const response = await apiClient.get<EventRegistration[]>(API_ENDPOINTS.EVENTS.REGISTRATIONS(eventId))
    return response.data
  },

  getPendingPayments: async (): Promise<EventRegistration[]> => {
    const response = await apiClient.get<EventRegistration[]>(
      API_ENDPOINTS.EVENTS.PENDING_PAYMENTS
    )
    return Array.isArray(response.data) ? response.data : []
  },

  approvePayment: async (registrationId: string): Promise<EventRegistration> => {
    const response = await apiClient.patch<EventRegistration>(
      API_ENDPOINTS.EVENTS.APPROVE_PAYMENT(registrationId)
    )
    return response.data
  },

  rejectPayment: async (
    registrationId: string,
    reason?: string
  ): Promise<EventRegistration> => {
    const response = await apiClient.patch<EventRegistration>(
      API_ENDPOINTS.EVENTS.REJECT_PAYMENT(registrationId),
      reason ? { reason } : undefined
    )
    return response.data
  },
}
