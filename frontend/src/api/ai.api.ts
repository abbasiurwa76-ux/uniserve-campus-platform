import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  AIClassificationRequest,
  ClassificationResult,
  AIMetrics,
  AIStatus,
} from '@/types'

/**
 * AI classification API calls
 */

export const aiApi = {
  /**
   * Classify complaint text and get suggested department
   * Public endpoint - no auth required
   */
  classify: async (data: AIClassificationRequest): Promise<ClassificationResult> => {
    const response = await apiClient.post<ClassificationResult>(
      API_ENDPOINTS.AI.CLASSIFY,
      data
    )
    return response.data
  },

  /**
   * Get AI model accuracy metrics (admin only)
   */
  getMetrics: async (): Promise<AIMetrics> => {
    const response = await apiClient.get<AIMetrics>(API_ENDPOINTS.AI.METRICS)
    return response.data
  },

  /**
   * Check if AI model is loaded and ready
   */
  getStatus: async (): Promise<AIStatus> => {
    const response = await apiClient.get<AIStatus>(API_ENDPOINTS.AI.STATUS)
    return response.data
  },
}
