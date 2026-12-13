import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  CampusEvent,
  CreateEventData,
  EventFilters,
  EventRegistration,
  PaginatedResponse,
} from '@/types'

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

  register: async (id: string): Promise<EventRegistration> => {
    const response = await apiClient.post<EventRegistration>(
      API_ENDPOINTS.EVENTS.REGISTER(id)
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
}
