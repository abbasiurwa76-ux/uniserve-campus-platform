import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  TeacherReview,
  CreateTeacherReviewData,
  TeacherReviewFilters,
  TeacherRatingSummary,
  PaginatedResponse,
} from '@/types'

export const teacherReviewsApi = {
  getAll: async (
    filters?: TeacherReviewFilters
  ): Promise<PaginatedResponse<TeacherReview>> => {
    const response = await apiClient.get<PaginatedResponse<TeacherReview>>(
      API_ENDPOINTS.TEACHER_REVIEWS.BASE,
      { params: filters }
    )
    return response.data
  },

  getById: async (id: string): Promise<TeacherReview> => {
    const response = await apiClient.get<TeacherReview>(
      API_ENDPOINTS.TEACHER_REVIEWS.BY_ID(id)
    )
    return response.data
  },

  getSummary: async (): Promise<TeacherRatingSummary[]> => {
    const response = await apiClient.get<
      TeacherRatingSummary[] | { data: TeacherRatingSummary[] }
    >(API_ENDPOINTS.TEACHER_REVIEWS.SUMMARY)
    const payload = response.data
    if (Array.isArray(payload)) return payload
    if (payload && Array.isArray(payload.data)) return payload.data
    return []
  },

  create: async (data: CreateTeacherReviewData): Promise<TeacherReview> => {
    const response = await apiClient.post<TeacherReview>(
      API_ENDPOINTS.TEACHER_REVIEWS.BASE,
      data
    )
    return response.data
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.TEACHER_REVIEWS.BY_ID(id))
  },
}
