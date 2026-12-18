using GameShelf.Api.Models;

namespace GameShelf.Api.Dtos;

// POST-body: de wishlist bepaalt het aangeboden spel, RequestedGameId is het spel in ruil.
public sealed record CreateTradeOfferDto(
    Guid WishlistItemId,
    Guid RequestedGameId
);

// Responsecontract voor tradingApi.ts; ExpiresAt is een berekende datum.
public sealed record TradeOfferDto(
    Guid Id,
    Guid WishlistItemId,
    Guid OfferedById,
    string OfferedByName,
    Guid WishlistOwnerId,
    string WishlistOwnerName,
    Guid OfferedGameId,
    string OfferedGameTitle,
    Guid RequestedGameId,
    string RequestedGameTitle,
    DateTimeOffset CreatedAt,
    TradeOfferStatus Status,
    DateTimeOffset ExpiresAt,
    string? OfferedGameImageUrl = null,
    string? RequestedGameImageUrl = null
);
