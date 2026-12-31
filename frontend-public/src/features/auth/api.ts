import { apiRequest } from '@/lib/api-client.ts'
import type {
  AuthResponse,
  AuthSession,
  LoginPayload,
  RegistrationPayload,
  RegistrationResponse,
} from '@/features/auth/types.ts'

export type UserProfileUpdatePayload = {
  firstname: string
  lastname: string
  email: string
  tel: string | null
}

export function register(payload: RegistrationPayload): Promise<RegistrationResponse> {
  const formData = new FormData()
  formData.append('firstname', payload.firstname)
  formData.append('lastname', payload.lastname)
  formData.append('email', payload.email.trim().toLowerCase())
  formData.append('password', payload.password)
  formData.append('tel', payload.tel.trim())
  if (payload.image) {
    formData.append('image', payload.image)
  }

  return apiRequest<RegistrationResponse>('/auth/register', {
    method: 'POST',
    body: formData,
  })
}

export function login(payload: LoginPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      remember_me: payload.rememberMe ?? false,
    }),
  })
}

export function getCurrentSession(): Promise<AuthSession> {
  return apiRequest<AuthSession>('/users/me')
}

export function updateCurrentUserProfile(
  payload: UserProfileUpdatePayload,
): Promise<AuthSession['user']> {
  return apiRequest<AuthSession['user']>('/users/me', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function uploadCurrentUserImage(
  idUser: string,
  image: File,
  replaceExisting: boolean,
): Promise<AuthSession['user']> {
  const formData = new FormData()
  formData.append('image', image)
  const path = replaceExisting
    ? `/users/${encodeURIComponent(idUser)}/image`
    : `/auth/${encodeURIComponent(idUser)}/image`

  return apiRequest<AuthSession['user']>(path, {
    method: replaceExisting ? 'PATCH' : 'POST',
    body: formData,
  })
}

export function removeCurrentUserImage(): Promise<AuthSession['user']> {
  return apiRequest<AuthSession['user']>('/users/me/image', {
    method: 'DELETE',
  })
}

export type PasswordChangePayload = {
  current_password: string
  new_password: string
  confirm_new_password: string
}

export function changeCurrentUserPassword(
  payload: PasswordChangePayload,
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/users/me/password', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function logout(): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/auth/logout', {
    method: 'POST',
  })
}

export type ForgotPasswordPayload = {
  email: string
}

export type ResetPasswordPayload = {
  token: string
  new_password: string
}

export function forgotPassword(
  payload: ForgotPasswordPayload,
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/auth/password/forgot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: payload.email.trim().toLowerCase() }),
  })
}

export function resetPassword(
  payload: ResetPasswordPayload,
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/auth/password/reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}