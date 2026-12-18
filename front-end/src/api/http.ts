export const API_BASE = 'http://localhost:5080'
export const TOKEN_KEY = 'gameshelf.token'
export const USER_KEY = 'gameshelf.user'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function errorFromResponse(response: Response): Promise<ApiError> {
  let message = `Request failed (${response.status})`
  try {
    const body = await response.json()
    const validation = Object.values(body.errors ?? {}).flat().find(value => typeof value === 'string')
    message = body.error ?? validation ?? body.title ?? message
  } catch {
    // Some responses have no JSON body.
  }
  return new ApiError(response.status, message)
}

export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers)
  const isApi = new URL(url, window.location.origin).origin === API_BASE
  const token = isApi ? localStorage.getItem(TOKEN_KEY) : null
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(url, { ...options, headers })

  // A late response for a previous login must not log out the new user.
  if (isApi && response.status === 401 && token === localStorage.getItem(TOKEN_KEY)) {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    if (window.location.pathname !== '/login') window.location.replace('/login')
  }
  return response
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const response = await apiFetch(`${API_BASE}${path}`, { ...options, headers })
  if (!response.ok) throw await errorFromResponse(response)
  return response.status === 204 ? undefined as T : await response.json() as T
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}
