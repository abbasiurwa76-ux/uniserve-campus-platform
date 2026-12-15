import { z } from 'zod'

/**
 * Validation schemas and helper functions using Zod
 */

// Email validation
export const emailSchema = z.string().email('Invalid email address')

// Mirrors the backend rules (backend/src/common/validation/validators.ts):
// 8-72 characters with an uppercase letter, a lowercase letter and a digit.
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')

export const nameSchema = z
  .string()
  .trim()
  .min(2, 'Name must be at least 2 characters')
  .max(100, 'Name must be at most 100 characters')
  .regex(/^[\p{L}][\p{L} .'-]{1,99}$/u, 'Name can only contain letters, spaces, dots, hyphens and apostrophes')

// Registration ID: 4-20 letters, digits or hyphens (optional)
export const registrationIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9-]{4,20}$/, 'Registration ID must be 4-20 letters, digits or hyphens')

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
  name: nameSchema,
  email: emailSchema.max(150, 'Email is too long'),
  password: passwordSchema,
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  registrationId: registrationIdSchema.optional().or(z.literal('')),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
})

export const complaintSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(200, 'Title too long'),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(5000, 'Description too long'),
  departmentId: z.string().uuid('Invalid department').optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  location: z.string().max(200, 'Location too long').optional(),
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
  content: z.string().trim().min(2, 'Comment must be at least 2 characters').max(2000, 'Comment too long'),
  isInternal: z.boolean().optional(),
})

export const feedbackSchema = z.object({
  studentFeedback: z.string().min(10, 'Feedback must be at least 10 characters').max(500, 'Feedback too long'),
  studentRating: z.number().min(1, 'Rating must be at least 1').max(5, 'Rating cannot exceed 5'),
})
