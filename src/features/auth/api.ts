import { api } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

type Schemas = components['schemas']

export type RegisterBody = Schemas['RegisterRequest']
export type VerifyEmailBody = Schemas['VerifyEmailRequest']
export type LoginBody = Schemas['LoginRequest']
export type SignInData = Schemas['SignInData']

export async function register(body: RegisterBody): Promise<void> {
  await api.post('/auth/register', { body })
}

export async function verifyEmail(body: VerifyEmailBody): Promise<SignInData> {
  const result = await api.post<SignInData>('/auth/verify-email', { body })
  return result.data
}

export async function login(body: LoginBody): Promise<SignInData> {
  const result = await api.post<SignInData>('/auth/login', { body })
  return result.data
}

export async function exchangeLoginCode(code: string): Promise<SignInData> {
  const result = await api.post<SignInData>('/auth/token/exchange', { body: { code } })
  return result.data
}

export async function resendCode(email: string): Promise<void> {
  await api.post('/auth/resend-otp', { body: { email } })
}
