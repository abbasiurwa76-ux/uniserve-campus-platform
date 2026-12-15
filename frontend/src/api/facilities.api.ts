import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type { CreateFacilityData, Facility } from '@/types'

export const facilitiesApi = {
  getAll: async (availableOnly = false): Promise<Facility[]> => {
    const response = await apiClient.get<Facility[] | { data: Facility[] }>(
      API_ENDPOINTS.FACILITIES,
      { params: availableOnly ? { availableOnly: true } : undefined },
    )
    const payload = response.data
    return Array.isArray(payload) ? payload : payload.data ?? []
  },

  getById: async (id: string): Promise<Facility> => {
    const response = await apiClient.get<Facility | { data: Facility }>(
      `${API_ENDPOINTS.FACILITIES}/${id}`,
    )
    const payload = response.data
    return (payload as { data?: Facility }).data ?? (payload as Facility)
  },

  create: async (data: CreateFacilityData): Promise<Facility> => {
    const response = await apiClient.post<Facility>(API_ENDPOINTS.FACILITIES, data)
    return response.data
  },
}
