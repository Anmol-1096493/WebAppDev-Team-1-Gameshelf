import type { User } from '../types/User'
import { API_BASE, errorFromResponse, request } from './http'

export type LoginResult = { token: string; user: User }

export async function login(userName: string, password: string): Promise<LoginResult> {
  const response = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userName, password }),
  })
  if (!response.ok) throw await errorFromResponse(response)
  return response.json()
}

export async function register(name: string, userName: string, password: string): Promise<void> {
  const response = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, userName, password }),
  })
  if (!response.ok) throw await errorFromResponse(response)
}

export function me(): Promise<User> {
  return request<User>('/api/auth/me')
}
