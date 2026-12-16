import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type { ModerationQueueItem, ModerationContentType } from '@/types'

export const moderationApi = {
  getQueue: async (status?: string): Promise<ModerationQueueItem[]> => {
    const response = await apiClient.get<ModerationQueueItem[]>(
      API_ENDPOINTS.MODERATION.QUEUE,
      { params: status ? { status } : undefined }
    )
    return Array.isArray(response.data) ? response.data : []
  },

  getSpam: async (): Promise<ModerationQueueItem[]> => {
    const response = await apiClient.get<ModerationQueueItem[]>(
      API_ENDPOINTS.MODERATION.SPAM
    )
    return Array.isArray(response.data) ? response.data : []
  },

  /** What the AI published on its own in the last 7 days. */
  getAutoApproved: async (): Promise<ModerationQueueItem[]> => {
    const response = await apiClient.get<ModerationQueueItem[]>(API_ENDPOINTS.MODERATION.AUTO_APPROVED)
    return Array.isArray(response.data) ? response.data : []
  },

  approve: async (type: ModerationContentType, id: string): Promise<unknown> => {
    const response = await apiClient.patch(
      API_ENDPOINTS.MODERATION.APPROVE(type, id)
    )
    return response.data
  },

  reject: async (
    type: ModerationContentType,
    id: string,
    reason: string
  ): Promise<unknown> => {
    const response = await apiClient.patch(
      API_ENDPOINTS.MODERATION.REJECT(type, id),
      { reason }
    )
    return response.data
  },
}
