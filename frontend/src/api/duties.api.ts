import { apiClient } from './client'
import type { DutyOfficer, DutyStatus, OfficerDuty } from '@/types'
import type { Priority } from '@/utils/constants'

export interface CreateDutyInput {
  assignedToId: string
  title: string
  details?: string
  priority?: Priority
  dueAt?: string
}

export const dutiesApi = {
  officers: async (): Promise<DutyOfficer[]> => (await apiClient.get<DutyOfficer[]>('/api/duties/officers')).data,
  list: async (status?: DutyStatus): Promise<OfficerDuty[]> =>
    (await apiClient.get<OfficerDuty[]>('/api/duties', { params: status ? { status } : undefined })).data,
  create: async (input: CreateDutyInput): Promise<OfficerDuty> => (await apiClient.post<OfficerDuty>('/api/duties', input)).data,
  updateStatus: async (id: string, status: 'IN_PROGRESS' | 'DONE', note?: string): Promise<OfficerDuty> =>
    (await apiClient.patch<OfficerDuty>(`/api/duties/${id}/status`, { status, note: note || undefined })).data,
  cancel: async (id: string): Promise<OfficerDuty> => (await apiClient.patch<OfficerDuty>(`/api/duties/${id}/cancel`)).data,
}
