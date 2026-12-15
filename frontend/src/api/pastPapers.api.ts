import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  PastPaper,
  CreatePastPaperData,
  PastPaperFilters,
  PaginatedResponse,
  PaperComment,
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

  download: async (id: string, inline = false): Promise<{ blob: Blob; filename: string }> => {
    const response = await apiClient.get(API_ENDPOINTS.PAST_PAPERS.DOWNLOAD(id), {
      responseType: 'blob',
      params: inline ? { inline: 'true' } : undefined,
    })
    const disposition = response.headers['content-disposition'] as string | undefined
    const match = disposition?.match(/filename="?([^"]+)"?/i)
    const filename = match?.[1] || `past-paper-${id}.pdf`
    return { blob: response.data as Blob, filename }
  },

  getComments: async (id: string): Promise<PaperComment[]> => {
    const response = await apiClient.get<PaperComment[]>(`${API_ENDPOINTS.PAST_PAPERS.BY_ID(id)}/comments`)
    return response.data
  },

  addComment: async (id: string, data: { content: string; questionRef?: string }): Promise<PaperComment> => {
    const response = await apiClient.post<PaperComment>(`${API_ENDPOINTS.PAST_PAPERS.BY_ID(id)}/comments`, data)
    return response.data
  },

  deleteComment: async (id: string, commentId: string): Promise<void> => {
    await apiClient.delete(`${API_ENDPOINTS.PAST_PAPERS.BY_ID(id)}/comments/${commentId}`)
  },
}
