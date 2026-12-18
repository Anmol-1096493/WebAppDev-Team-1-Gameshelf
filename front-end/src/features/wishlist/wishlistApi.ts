import { request } from '../../api'

// ts contract voor de JSON response van WishlistItemDto.
export interface WishlistItem {
  id: string
  ownerId: string
  memberName: string
  gameId: string
  gameTitle: string
  imageUrl: string | null
  priority: number
  note: string
  isFulfilled: boolean
}

// Velden die naar CreateWishlistItemDto of UpdateWishlistItemDto worden gestuurd.
export interface WishlistItemInput {
  gameId: string
  priority: number
  note: string
}

// Gebruikt de gedeelde request helper in api.ts voor HTTP en authenticatie.
export const wishlistApi = {
  getAll: () =>
    request<WishlistItem[]>('/api/wishlists'),

  // GET /mine: de backend bepaalt de eigenaar uit de authenticatie.
  getMine: () =>
    request<WishlistItem[]>('/api/wishlists/mine'),

  // GET met GUID voor de detailpagina en het tradeformulier.
  getById: (id: string) =>
    request<WishlistItem>(`/api/wishlists/${id}`),

  create: (input: WishlistItemInput) =>
    request<WishlistItem>('/api/wishlists', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  update: (id: string, input: WishlistItemInput) =>
    request<WishlistItem>(`/api/wishlists/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
}
