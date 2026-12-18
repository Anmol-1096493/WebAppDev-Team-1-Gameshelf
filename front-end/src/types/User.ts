import type { Member } from '../api'

export type User = Member & {
  userName: string
  role: 'member' | 'committee'
}
