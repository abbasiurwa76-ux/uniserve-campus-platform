import { describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'
import { complaintSchema, nameSchema, passwordSchema, registerSchema, registrationIdSchema } from './validators'
import { getErrorMessage } from '@/api/client'

describe('passwordSchema (matches backend STRONG_PASSWORD_REGEX)', () => {
  it.each(['Password123', 'Abcdefg1', 'Uni$erve2026'])('accepts %s', (pw) => {
    expect(passwordSchema.safeParse(pw).success).toBe(true)
  })
  it.each(['password', 'PASSWORD1', 'Pass1', 'password123', 'A'.repeat(70) + 'a1b'])('rejects %s', (pw) => {
    expect(passwordSchema.safeParse(pw).success).toBe(false)
  })
})

describe('registerSchema', () => {
  const valid = { name: 'Muhammad Ali', email: 'ali@uniserve.edu', password: 'Password123', confirmPassword: 'Password123' }

  it('accepts a valid form with an empty registration ID', () => {
    expect(registerSchema.safeParse({ ...valid, registrationId: '' }).success).toBe(true)
  })
  it('rejects mismatched passwords on confirmPassword', () => {
    const r = registerSchema.safeParse({ ...valid, confirmPassword: 'Different1' })
    expect(r.success).toBe(false)
    expect(r.error?.issues[0].path).toEqual(['confirmPassword'])
  })
  it('rejects names with digits or markup', () => {
    expect(nameSchema.safeParse('<script>').success).toBe(false)
    expect(nameSchema.safeParse('User123').success).toBe(false)
    expect(nameSchema.safeParse("Zainab O'Neil-Tariq").success).toBe(true)
  })
  it('validates registration IDs', () => {
    expect(registrationIdSchema.safeParse('242751').success).toBe(true)
    expect(registrationIdSchema.safeParse('FAC-1001').success).toBe(true)
    expect(registrationIdSchema.safeParse('ab').success).toBe(false)
    expect(registrationIdSchema.safeParse('id with spaces').success).toBe(false)
  })
})

describe('complaintSchema (matches CreateComplaintDto)', () => {
  it('requires a 5+ char title and 20+ char description', () => {
    expect(complaintSchema.safeParse({ title: 'WiFi', description: 'x'.repeat(20) }).success).toBe(false)
    expect(complaintSchema.safeParse({ title: 'WiFi down', description: 'too short' }).success).toBe(false)
    expect(
      complaintSchema.safeParse({ title: 'WiFi down', description: 'The lab WiFi drops every few minutes.' }).success
    ).toBe(true)
  })
})

describe('getErrorMessage', () => {
  const axiosError = (status: number, data: unknown) =>
    new AxiosError('Request failed', 'ERR', undefined, undefined, {
      status,
      statusText: '',
      data,
      headers: {},
      config: { headers: new AxiosHeaders() },
    })

  it('joins validation message arrays', () => {
    expect(getErrorMessage(axiosError(400, { message: ['title too short', 'description too short'] }))).toBe(
      'title too short. description too short'
    )
  })
  it('explains rate limiting', () => {
    expect(getErrorMessage(axiosError(429, {}))).toMatch(/too many requests/i)
  })
  it('passes through API messages', () => {
    expect(getErrorMessage(axiosError(404, { message: 'Complaint not found' }))).toBe('Complaint not found')
  })
})

describe('formatEnumValue', () => {
  it('title-cases enum values and keeps acronyms', async () => {
    const { formatEnumValue } = await import('./format')
    expect(formatEnumValue('IN_PROGRESS')).toBe('In Progress')
    expect(formatEnumValue('ID_CARD')).toBe('ID Card')
  })
})
