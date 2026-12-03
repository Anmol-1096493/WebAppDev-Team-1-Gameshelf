import { ApiError, request } from '../../api'

export type CatalogueEdition = { id: string; title: string; edition: string; language: string }
export type LoanRequest = {
  id: string
  boxId: string
  game: string
  owner: string
  requester: string
  status: 0 | 1 | 2
  incoming: boolean
}

export const lendingRequests = {
  catalogue: (signal: AbortSignal) => request<CatalogueEdition[]>('/api/lending/catalogue', { signal }),
  list: (signal: AbortSignal) => request<LoanRequest[]>('/api/lending/requests', { signal }),
  offer: (gameId: string, condition: number, conditionDescription: string) =>
    post<{ id: string }>('/api/lending/boxes', { gameId, condition, conditionDescription }),
  apply: (boxId: string) => post<{ id: string }>(`/api/lending/boxes/${boxId}/requests`),
  decide: (id: string, approve: boolean) => post<void>(`/api/lending/requests/${id}/decision`, { approve }),
}

function post<T>(path: string, body?: object) {
  return request<T>(path, { method: 'POST', body: JSON.stringify(body) })
}

export function lendingError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Sign in again to continue.'
    if (error.status === 403) return 'Only the owner of the box can decide this request.'
    return error.message
  }
  return 'Could not reach the Lending service. Please try again.'
}
