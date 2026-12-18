import { request } from '../../api'

//  nmrs komen overeen met TradeOfferStatus in WishlistModels.cs.
export const TradeOfferStatus = {
  Open: 0,
  Accepted: 1,
  Rejected: 2,
  Cancelled: 3,
} as const

export type TradeOfferStatus =
  (typeof TradeOfferStatus)[keyof typeof TradeOfferStatus]

//  gegevens die de backend terugstuurt.
export interface TradeOffer {
  id: string
  wishlistItemId: string

  offeredById: string
  offeredByName: string

  wishlistOwnerId: string
  wishlistOwnerName: string

  offeredGameId: string
  offeredGameTitle: string
  offeredGameImageUrl: string | null

  requestedGameId: string
  requestedGameTitle: string
  requestedGameImageUrl: string | null

  // Berekende vervaldatum uit TradeOfferDto; gebruikt door TradeOffersPage.
  expiresAt: string
  createdAt: string
  status: TradeOfferStatus
}

// De gegevens die nodig zijn om een aanbieding te maken.
export interface CreateTradeOfferInput {
  wishlistItemId: string
  requestedGameId: string
}

// Alle API-aanroepen voor Trading.
export const tradingApi = {
  // Maak een nieuwe trade offer aan.
  create: (input: CreateTradeOfferInput) =>
    request<TradeOffer>('/api/trade-offers', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  // GET sent: alleen aanbiedingen van de ingelogde verzender.
  getSent: () =>
    request<TradeOffer[]>('/api/trade-offers/sent'),

  // GET received: aanbiedingen op de wishlist van de ingelogde eigenaar.
  getReceived: () =>
    request<TradeOffer[]>('/api/trade-offers/received'),

  // Accepteer een ontvangen aanbieding.
  accept: (id: string) =>
    request<TradeOffer>(`/api/trade-offers/${id}/accept`, {
      method: 'POST',
    }),

  // Wijs een ontvangen aanbieding af.
  reject: (id: string) =>
    request<TradeOffer>(`/api/trade-offers/${id}/reject`, {
      method: 'POST',
    }),

  // POST cancel: de backend controleert of de gebruiker de verzender is.
  cancel: (id: string) =>
    request<TradeOffer>(`/api/trade-offers/${id}/cancel`, {
      method: 'POST',
    }),
}
