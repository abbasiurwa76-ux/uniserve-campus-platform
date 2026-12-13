import { z } from 'zod'

/**
 * Validation schemas and helper functions using Zod
 */

// Email validation
export const emailSchema = z.string().email('Invalid email address')

// Password validation (minimum 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char)
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character')

// Registration ID validation (6 digits)
export const registrationIdSchema = z
  .string()
  .regex(/^\d{6}$/, 'Registration ID must be 6 digits')

// Phone number validation
export const phoneSchema = z
  .string()
  .regex(/^[\d\s\-\(\)]+$/, 'Invalid phone number format')
  .min(10, 'Phone number must be at least 10 digits')

// File upload validation
export function validateFileSize(file: File, maxSizeInBytes: number): boolean {
  return file.size <= maxSizeInBytes
}

export function validateFileType(file: File, allowedTypes: string[]): boolean {
  return allowedTypes.includes(file.type)
}

// Password strength checker
export type PasswordStrength = 'weak' | 'fair' | 'good' | 'strong'

export function checkPasswordStrength(password: string): PasswordStrength {
  let strength = 0
  
  if (password.length >= 8) strength++
  if (password.length >= 12) strength++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++
  if (/[0-9]/.test(password)) strength++
  if (/[^A-Za-z0-9]/.test(password)) strength++
  
  if (strength <= 2) return 'weak'
  if (strength === 3) return 'fair'
  if (strength === 4) return 'good'
  return 'strong'
}

export function getPasswordStrengthColor(strength: PasswordStrength): string {
  const colors = {
    weak: 'bg-red-500',
    fair: 'bg-orange-500',
    good: 'bg-yellow-500',
    strong: 'bg-green-500',
  }
  return colors[strength]
}

// Form validation schemas
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
  registrationId: registrationIdSchema,
  phone: phoneSchema.optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
})

export const complaintSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(100, 'Title too long'),
  description: z.string().min(20, 'Description must be at least 20 characters').max(1000, 'Description too long'),
  departmentId: z.string().uuid('Invalid department').optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  location: z.string().optional(),
})

export const bookingSchema = z.object({
  facilityId: z.string().uuid('Invalid facility'),
  startTime: z.string().datetime('Invalid start time'),
  endTime: z.string().datetime('Invalid end time'),
  purpose: z.string().min(10, 'Purpose must be at least 10 characters').max(200, 'Purpose too long'),
}).refine((data) => new Date(data.endTime) > new Date(data.startTime), {
  message: 'End time must be after start time',
  path: ['endTime'],
})

export const commentSchema = z.object({
  text: z.string().min(1, 'Comment cannot be empty').max(500, 'Comment too long'),
  isInternal: z.boolean().optional(),
})

export const feedbackSchema = z.object({
  studentFeedback: z.string().min(10, 'Feedback must be at least 10 characters').max(500, 'Feedback too long'),
  studentRating: z.number().min(1, 'Rating must be at least 1').max(5, 'Rating cannot exceed 5'),
})
