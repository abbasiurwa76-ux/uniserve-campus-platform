import { apiClient } from './client'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  LoginCredentials,
  RegisterData,
  AuthResponse,
  User,
} from '@/types'

/**
 * Authentication API calls
 */

export const authApi = {
  /**
   * Login with email and password
   */
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>(
      API_ENDPOINTS.AUTH.LOGIN,
      credentials
    )
    return response.data
  },

  /**
   * Register a new user
   */
  register: async (data: RegisterData): Promise<AuthResponse> => {
    // Send only the fields the API accepts (it rejects unknown properties).
    const payload = {
      name: data.name.trim(),
      email: data.email.trim(),
      password: data.password,
      ...(data.registrationId?.trim() ? { registrationId: data.registrationId.trim() } : {}),
    }
    const response = await apiClient.post<AuthResponse>(
      API_ENDPOINTS.AUTH.REGISTER,
      payload
    )
    return response.data
  },

  /**
   * Sign in (or sign up) with the ID token Google Identity Services returned
   */
  google: async (credential: string): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>(API_ENDPOINTS.AUTH.GOOGLE, { credential })
    return response.data
  },

  /**
   * Refresh access token using refresh token
   */
  refresh: async (refreshToken: string): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>(
      API_ENDPOINTS.AUTH.REFRESH,
      { refreshToken }
    )
    return response.data
  },

  /**
   * Logout and invalidate refresh token
   */
  logout: async (): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT)
  },

  /**
   * Get current user profile
   */
  me: async (): Promise<User> => {
    const response = await apiClient.get<User>(API_ENDPOINTS.AUTH.ME)
    return response.data
  },
}
