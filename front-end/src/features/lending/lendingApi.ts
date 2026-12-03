import { request } from '../../api'

export type BoxCondition = 'As new' | 'Good' | 'Used' | 'Worn'

type LendingBoxDto = {
  id: string
  gameId: string
  game: string
  edition: string
  language: string
  releaseYear: number
  owner: string
  condition: BoxCondition
  conditionDescription: string
  minPlayers: number
  maxPlayers: number
  playingTimeMinutes: number
  cover: string | null
  available: boolean
}

function toBox(box: LendingBoxDto) {
  const playerCount = box.minPlayers === box.maxPlayers
    ? String(box.minPlayers)
    : `${box.minPlayers}–${box.maxPlayers}`

  return {
    ...box,
    edition: `${box.edition} · ${box.language} · ${box.releaseYear}`,
    players: `${playerCount} players`,
    playingTime: `${box.playingTimeMinutes} min`,
  }
}

export type LendingBox = ReturnType<typeof toBox>

const endpoint = '/api/lending/boxes'

export async function listBoxes(signal: AbortSignal) {
  return (await request<LendingBoxDto[]>(endpoint, { signal })).map(toBox)
}

export async function getBox(id: string, signal: AbortSignal) {
  return toBox(await request<LendingBoxDto>(`${endpoint}/${encodeURIComponent(id)}`, { signal }))
}
