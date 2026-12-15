import { apiClient } from './client'
import type {
  AdminStats,
  Complaint,
  ComplaintComment,
  DashboardStats,
  Department,
  DepartmentStats,
  LostFoundCategory,
  LostFoundItem,
  LostFoundStatus,
  LostFoundType,
  PaginatedResponse,
  PersonalStats,
  TransportRequest,
  TransportStatus,
  User,
  VehicleType,
  BusRoute,
  BusRouteInput,
  RidePost,
  RidePostInput,
  RidePostType,
} from '@/types'
import type { UserRole } from '@/utils/constants'

/** Removes empty filter values so they are not sent as `?status=`. */
const clean = <T extends object>(params?: T) =>
  params
    ? Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
      )
    : undefined

// ---------------------------------------------------------------- dashboard

export const dashboardApi = {
  getStats: async () => (await apiClient.get<DashboardStats>('/api/dashboard/stats')).data,
}

export const isPersonalStats = (s?: DashboardStats): s is PersonalStats => s?.scope === 'personal'
export const isDepartmentStats = (s?: DashboardStats): s is DepartmentStats =>
  s?.scope === 'department'
export const isAdminStats = (s?: DashboardStats): s is AdminStats => s?.scope === 'admin'

// ---------------------------------------------------------------- lost & found

export interface LostFoundFilters {
  page?: number
  limit?: number
  type?: LostFoundType | ''
  category?: LostFoundCategory | ''
  status?: LostFoundStatus | ''
  mine?: boolean
  search?: string
}

export interface CreateLostFoundData {
  type: LostFoundType
  title: string
  description: string
  category: LostFoundCategory
  location: string
  occurredOn: string
  imageUrl?: string
}

export const lostFoundApi = {
  getAll: async (filters?: LostFoundFilters) =>
    (
      await apiClient.get<PaginatedResponse<LostFoundItem>>('/api/lost-found', {
        params: clean({ ...filters, mine: filters?.mine ? 'true' : undefined }),
      })
    ).data,
  getById: async (id: string) => (await apiClient.get<LostFoundItem>(`/api/lost-found/${id}`)).data,
  create: async (data: CreateLostFoundData) =>
    (await apiClient.post<LostFoundItem>('/api/lost-found', data)).data,
  claim: async (id: string, message: string) =>
    (await apiClient.post<LostFoundItem>(`/api/lost-found/${id}/claim`, { message })).data,
  resolveClaim: async (id: string, decision: 'APPROVE' | 'REJECT') =>
    (await apiClient.patch<LostFoundItem>(`/api/lost-found/${id}/claim`, { decision })).data,
  close: async (id: string) =>
    (await apiClient.patch<LostFoundItem>(`/api/lost-found/${id}/close`)).data,
}

// ---------------------------------------------------------------- transport

export interface TransportFilters {
  page?: number
  limit?: number
  status?: TransportStatus | ''
  when?: 'upcoming' | 'past' | ''
}

export interface CreateTransportData {
  vehicleType: VehicleType
  pickupLocation: string
  destination: string
  departureTime: string
  returnTime?: string
  passengers: number
  purpose: string
}

export interface ApproveTransportData {
  vehicleNumber: string
  driverName: string
  driverPhone: string
  notes?: string
}

type TransportPage = PaginatedResponse<TransportRequest> & {
  meta: PaginatedResponse<TransportRequest>['meta'] & { isManager: boolean }
}

export const transportApi = {
  getAll: async (filters?: TransportFilters) =>
    (await apiClient.get<TransportPage>('/api/transport', { params: clean(filters) })).data,
  create: async (data: CreateTransportData) =>
    (await apiClient.post<TransportRequest>('/api/transport', data)).data,
  approve: async (id: string, data: ApproveTransportData) =>
    (await apiClient.patch<TransportRequest>(`/api/transport/${id}/approve`, data)).data,
  reject: async (id: string, reason: string) =>
    (await apiClient.patch<TransportRequest>(`/api/transport/${id}/reject`, { reason })).data,
  complete: async (id: string) =>
    (await apiClient.patch<TransportRequest>(`/api/transport/${id}/complete`)).data,
  cancel: async (id: string) =>
    (await apiClient.patch<TransportRequest>(`/api/transport/${id}/cancel`)).data,
}

// ---------------------------------------------------------------- users & profile

export interface UserFilters {
  page?: number
  limit?: number
  search?: string
  role?: UserRole | ''
  departmentId?: string
  isActive?: 'true' | 'false' | ''
}

export interface CreateUserData {
  name: string
  email: string
  password: string
  role: UserRole
  departmentId?: string
  registrationId?: string
}

export interface UpdateUserData {
  name?: string
  role?: UserRole
  departmentId?: string | null
  isActive?: boolean
}

type UsersPage = PaginatedResponse<User> & {
  meta: PaginatedResponse<User>['meta'] & { roleCounts?: Record<string, number> }
}

export interface ProfileUpdate {
  name?: string
  phone?: string
  program?: string
  semester?: number | null
  bio?: string
  avatarUrl?: string
}

export const usersApi = {
  getAll: async (filters?: UserFilters) =>
    (await apiClient.get<UsersPage>('/api/users', { params: clean(filters) })).data,
  create: async (data: CreateUserData) => (await apiClient.post<User>('/api/users', data)).data,
  update: async (id: string, data: UpdateUserData) =>
    (await apiClient.patch<User>(`/api/users/${id}`, data)).data,
  /** Active officers (officers only see their own department). */
  getStaff: async (departmentId?: string) =>
    (await apiClient.get<User[]>('/api/users/staff', { params: clean({ departmentId }) })).data,
  getProfile: async () => (await apiClient.get<User>('/api/users/me')).data,
  updateProfile: async (data: ProfileUpdate) =>
    (await apiClient.patch<User>('/api/users/me', data)).data,
  changePassword: async (data: { currentPassword: string; newPassword: string }) =>
    (await apiClient.patch<{ message: string }>('/api/users/me/password', data)).data,
}

// ---------------------------------------------------------------- departments

export interface DepartmentData {
  name: string
  code?: string
  description?: string
  email?: string
  phone?: string
  isActive?: boolean
}

export const departmentsApi = {
  getAll: async () => (await apiClient.get<Department[]>('/api/departments')).data,
  create: async (data: DepartmentData) =>
    (await apiClient.post<Department>('/api/departments', data)).data,
  update: async (id: string, data: Partial<DepartmentData>) =>
    (await apiClient.patch<Department>(`/api/departments/${id}`, data)).data,
}

// ---------------------------------------------------------------- complaint workflow (v2)

export interface ComplaintQuery {
  page?: number
  limit?: number
  status?: string
  priority?: string
  departmentId?: string
  unrouted?: boolean
  search?: string
  sortBy?: 'createdAt' | 'updatedAt' | 'priority' | 'status'
  sortOrder?: 'ASC' | 'DESC'
}

export const complaintWorkflowApi = {
  list: async (query?: ComplaintQuery) =>
    (
      await apiClient.get<PaginatedResponse<Complaint>>('/api/complaints', {
        params: clean({ ...query, unrouted: query?.unrouted ? 'true' : undefined }),
      })
    ).data,
  get: async (id: string) => (await apiClient.get<Complaint>(`/api/complaints/${id}`)).data,
  updateStatus: async (id: string, status: string, notes?: string) =>
    (await apiClient.patch<Complaint>(`/api/complaints/${id}/status`, clean({ status, notes }))).data,
  assign: async (id: string, officerId: string, notes?: string) =>
    (await apiClient.post<Complaint>(`/api/complaints/${id}/assign`, clean({ officerId, notes })))
      .data,
  route: async (id: string, departmentId: string, notes?: string) =>
    (await apiClient.patch<Complaint>(`/api/complaints/${id}/route`, clean({ departmentId, notes })))
      .data,
  addComment: async (id: string, content: string, isInternal = false) =>
    (
      await apiClient.post<ComplaintComment>(
        `/api/complaints/${id}/comments`,
        isInternal ? { content, isInternal } : { content }
      )
    ).data,
  feedback: async (id: string, rating: number, feedback?: string) =>
    (await apiClient.post<Complaint>(`/api/complaints/${id}/feedback`, clean({ rating, feedback })))
      .data,
  reopen: async (id: string, reason: string) =>
    (await apiClient.post<Complaint>(`/api/complaints/${id}/reopen`, { reason })).data,
  downloadAttachment: async (id: string, attachmentId: string, fileName: string) => {
    const res = await apiClient.get(`/api/complaints/${id}/attachments/${attachmentId}`, {
      responseType: 'blob',
    })
    const url = URL.createObjectURL(res.data as Blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  },
}

// ---------------------------------------------------------------- password reset

export const passwordApi = {
  requestReset: async (email: string) =>
    (await apiClient.post<{ message: string }>('/api/auth/password-reset/request', { email })).data,
  confirmReset: async (token: string, newPassword: string) =>
    (
      await apiClient.post<{ message: string }>('/api/auth/password-reset/confirm', {
        token,
        newPassword,
      })
    ).data,
}

export const notificationCountApi = {
  unread: async () =>
    (await apiClient.get<{ unreadCount: number }>('/api/notifications/unread-count')).data.unreadCount,
}

// ---------------------------------------------------------------- commute

export const commuteApi = {
  busRoutes: async (): Promise<{ data: BusRoute[]; meta: { isManager: boolean } }> =>
    (await apiClient.get('/api/commute/bus-routes')).data,
  createRoute: async (data: BusRouteInput): Promise<BusRoute> => (await apiClient.post('/api/commute/bus-routes', data)).data,
  updateRoute: async (id: string, data: Partial<BusRouteInput> & { isActive?: boolean }): Promise<BusRoute> =>
    (await apiClient.patch(`/api/commute/bus-routes/${id}`, data)).data,
  rides: async (params: { type?: RidePostType; area?: string; mine?: boolean }): Promise<RidePost[]> =>
    (await apiClient.get('/api/commute/rides', { params })).data,
  createRide: async (data: RidePostInput): Promise<RidePost> => (await apiClient.post('/api/commute/rides', data)).data,
  closeRide: async (id: string) => (await apiClient.patch(`/api/commute/rides/${id}/close`)).data,
  pendingRides: async (): Promise<RidePost[]> => (await apiClient.get('/api/commute/rides/pending')).data,
  reviewRide: async (id: string, decision: 'APPROVE' | 'REJECT', reason?: string) =>
    (await apiClient.patch(`/api/commute/rides/${id}/review`, { decision, reason })).data,
}
