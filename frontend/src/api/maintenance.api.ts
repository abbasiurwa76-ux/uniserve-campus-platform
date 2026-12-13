import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  MaintenanceRequest,
  CreateMaintenanceData,
  MaintenanceFilters,
  PaginatedResponse,
} from '@/types'

export const maintenanceApi = {
  getAll: async (
    filters?: MaintenanceFilters
  ): Promise<PaginatedResponse<MaintenanceRequest>> => {
    const response = await apiClient.get<PaginatedResponse<MaintenanceRequest>>(
      API_ENDPOINTS.MAINTENANCE.BASE,
      { params: filters }
    )
    return response.data
  },

  getById: async (id: string): Promise<MaintenanceRequest> => {
    const response = await apiClient.get<MaintenanceRequest>(
      API_ENDPOINTS.MAINTENANCE.BY_ID(id)
    )
    return response.data
  },

  create: async (data: CreateMaintenanceData): Promise<MaintenanceRequest> => {
    const response = await apiClient.post<MaintenanceRequest>(
      API_ENDPOINTS.MAINTENANCE.BASE,
      data
    )
    return response.data
  },

  assign: async (id: string, assignedToId: string): Promise<MaintenanceRequest> => {
    const response = await apiClient.patch<MaintenanceRequest>(
      API_ENDPOINTS.MAINTENANCE.ASSIGN(id),
      { assignedToId }
    )
    return response.data
  },

  updateStatus: async (id: string, status: string): Promise<MaintenanceRequest> => {
    const response = await apiClient.patch<MaintenanceRequest>(
      API_ENDPOINTS.MAINTENANCE.STATUS(id),
      { status }
    )
    return response.data
  },
}
