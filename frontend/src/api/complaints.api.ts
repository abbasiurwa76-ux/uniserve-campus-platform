import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  Complaint,
  CreateComplaintData,
  UpdateComplaintStatusData,
  ComplaintFeedbackData,
  ComplaintFilters,
  PaginatedResponse,
  ComplaintComment,
} from '@/types'

/**
 * Complaints API calls
 */

export const complaintsApi = {
  /**
   * Get paginated list of complaints with filters
   */
  getAll: async (filters?: ComplaintFilters): Promise<PaginatedResponse<Complaint>> => {
    const response = await apiClient.get<PaginatedResponse<Complaint>>(
      API_ENDPOINTS.COMPLAINTS.BASE,
      { params: filters }
    )
    return response.data
  },

  /**
   * Get single complaint by ID
   */
  getById: async (id: string): Promise<Complaint> => {
    const response = await apiClient.get<Complaint>(API_ENDPOINTS.COMPLAINTS.BY_ID(id))
    return response.data
  },

  /**
   * Create new complaint with optional file attachments
   */
  create: async (data: CreateComplaintData): Promise<Complaint> => {
    const formData = new FormData()
    formData.append('title', data.title)
    formData.append('description', data.description)
    
    if (data.departmentId) {
      formData.append('departmentId', data.departmentId)
    }
    if (data.priority) {
      formData.append('priority', data.priority)
    }
    if (data.location) {
      formData.append('location', data.location)
    }
    if (data.files) {
      data.files.forEach((file) => {
        formData.append('files', file)
      })
    }

    const response = await apiClient.post<Complaint>(
      API_ENDPOINTS.COMPLAINTS.BASE,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return response.data
  },

  /**
   * Update complaint status (officer/admin only)
   */
  updateStatus: async (
    id: string,
    data: UpdateComplaintStatusData
  ): Promise<Complaint> => {
    const response = await apiClient.patch<Complaint>(
      API_ENDPOINTS.COMPLAINTS.STATUS(id),
      data
    )
    return response.data
  },

  /**
   * Assign complaint to an officer
   */
  assign: async (id: string, officerId: string): Promise<Complaint> => {
    const response = await apiClient.post<Complaint>(
      API_ENDPOINTS.COMPLAINTS.ASSIGN(id),
      { officerId }
    )
    return response.data
  },

  /**
   * Get comments for a complaint
   */
  getComments: async (id: string): Promise<ComplaintComment[]> => {
    const response = await apiClient.get<ComplaintComment[]>(
      API_ENDPOINTS.COMPLAINTS.COMMENTS(id)
    )
    return response.data
  },

  /**
   * Add comment to complaint
   */
  addComment: async (
    id: string,
    text: string,
    isInternal: boolean = false
  ): Promise<ComplaintComment> => {
    const response = await apiClient.post<ComplaintComment>(
      API_ENDPOINTS.COMPLAINTS.COMMENTS(id),
      { text, isInternal }
    )
    return response.data
  },

  /**
   * Submit feedback and rating (student only, after resolution)
   */
  submitFeedback: async (
    id: string,
    data: ComplaintFeedbackData
  ): Promise<Complaint> => {
    const response = await apiClient.post<Complaint>(
      API_ENDPOINTS.COMPLAINTS.FEEDBACK(id),
      data
    )
    return response.data
  },

  /**
   * Reopen a closed complaint (student only, once)
   */
  reopen: async (id: string, reason: string): Promise<Complaint> => {
    const response = await apiClient.post<Complaint>(
      API_ENDPOINTS.COMPLAINTS.REOPEN(id),
      { reason }
    )
    return response.data
  },

  /**
   * Get overdue complaints (officer/admin only)
   */
  getOverdue: async (): Promise<Complaint[]> => {
    const response = await apiClient.get<Complaint[]>(
      API_ENDPOINTS.COMPLAINTS.OVERDUE
    )
    return response.data
  },
}
