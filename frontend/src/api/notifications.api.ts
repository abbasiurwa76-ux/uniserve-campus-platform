import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type { Notification, PaginatedResponse, PaginationParams } from '@/types'

export interface NotificationFilters extends PaginationParams {
  isRead?: boolean
}

export interface NotificationsResponse extends PaginatedResponse<Notification> {
  meta: PaginatedResponse<Notification>['meta'] & {
    unreadCount?: number
  }
}

export const notificationsApi = {
  getAll: async (filters?: NotificationFilters): Promise<NotificationsResponse> => {
    const response = await apiClient.get<NotificationsResponse>(
      API_ENDPOINTS.NOTIFICATIONS.BASE,
      { params: filters }
    )
    return response.data
  },

  markAsRead: async (id: string): Promise<Notification> => {
    const response = await apiClient.patch<Notification>(
      API_ENDPOINTS.NOTIFICATIONS.READ(id)
    )
    return response.data
  },

  markAllAsRead: async (): Promise<void> => {
    await apiClient.patch(API_ENDPOINTS.NOTIFICATIONS.READ_ALL)
  },
}
