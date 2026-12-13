import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  PastPaper,
  CreatePastPaperData,
  PastPaperFilters,
  PaginatedResponse,
} from '@/types'

export const pastPapersApi = {
  getAll: async (filters?: PastPaperFilters): Promise<PaginatedResponse<PastPaper>> => {
    const response = await apiClient.get<PaginatedResponse<PastPaper>>(
      API_ENDPOINTS.PAST_PAPERS.BASE,
      { params: filters }
    )
    return response.data
  },

  getById: async (id: string): Promise<PastPaper> => {
    const response = await apiClient.get<PastPaper>(API_ENDPOINTS.PAST_PAPERS.BY_ID(id))
    return response.data
  },

  create: async (data: CreatePastPaperData): Promise<PastPaper> => {
    const response = await apiClient.post<PastPaper>(API_ENDPOINTS.PAST_PAPERS.BASE, data)
    return response.data
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.PAST_PAPERS.BY_ID(id))
  },
}
