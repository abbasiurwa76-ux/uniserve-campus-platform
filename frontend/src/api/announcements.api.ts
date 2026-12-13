import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type { Announcement, AnnouncementFilters, PaginatedResponse } from '@/types'

export const announcementsApi = {
  getAll: async (
    filters?: AnnouncementFilters
  ): Promise<PaginatedResponse<Announcement>> => {
    const response = await apiClient.get<PaginatedResponse<Announcement>>(
      API_ENDPOINTS.ANNOUNCEMENTS.BASE,
      { params: filters }
    )
    return response.data
  },

  getById: async (id: string): Promise<Announcement> => {
    const response = await apiClient.get<Announcement>(
      API_ENDPOINTS.ANNOUNCEMENTS.BY_ID(id)
    )
    return response.data
  },

  create: async (data: {
    title: string
    content: string
    targetRole?: string
    isActive?: boolean
  }): Promise<Announcement> => {
    const response = await apiClient.post<Announcement>(
      API_ENDPOINTS.ANNOUNCEMENTS.BASE,
      data
    )
    return response.data
  },
}
