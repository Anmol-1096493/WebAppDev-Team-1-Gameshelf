export { API_BASE, ApiError, request } from './api/http'

export type Member = {
  id: string
  name: string
  isCommittee: boolean
}

export type Game = {
  id: string
  title: string
  minPlayers: number
  maxPlayers: number
  publisher: string
  releaseYear: number
  category: string
  playingTimeMinutes: number
  language: string
  edition: string
  imageUrl: string | null
}

export type CollectionRecord = {
  id: string
  gameId: string
  gameTitle: string
  edition: string
  minPlayers: number
  maxPlayers: number
  playingTimeMinutes: number
  status: 0 | 1 | 2
  playCount: number
  rating: number | null
  note: string
  imageUrl: string | null
  hasCustomPhoto: boolean
}
