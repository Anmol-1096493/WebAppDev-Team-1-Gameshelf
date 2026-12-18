using GameShelf.Api.Models;

namespace GameShelf.Api.Dtos;

// Bepaalt welke wishlistgegevens de backend naar de frontend stuurt.
public sealed record WishlistItemDto(
    Guid Id,
    Guid OwnerId,
    string MemberName,
    Guid GameId,
    string GameTitle,
    WishPriority Priority,
    string Note,
    bool IsFulfilled,
    string? ImageUrl = null
);

// POST-body de frontend levert alleen de invulbare velden aan.
public sealed record CreateWishlistItemDto(
    Guid GameId,
    WishPriority Priority,
    string Note
);

public sealed record UpdateWishlistItemDto(
    Guid GameId,
    WishPriority Priority,
    string Note
);
