
using GameShelf.Api.Models;

namespace GameShelf.Api.Dtos;

/// <summary>
/// Shows one game from a member's collection.
/// </summary>
public sealed record CollectionRecordDto(
    Guid Id,
    Guid GameId,
    string GameTitle,
    string Edition,
    int MinPlayers,
    int MaxPlayers,
    int PlayingTimeMinutes,
    CollectionStatus Status,
    int PlayCount,
    int? Rating,
    string Note,
    string? ImageUrl = null,
    bool HasCustomPhoto = false);

/// <summary>
/// Contains the information needed to add a game to a collection.
/// </summary>
public sealed record CreateCollectionRecordDto(
    Guid? GameId = null,
    string? PhotoDataUrl = null,
    CreateGameDto? NewGame = null,
    CollectionStatus Status = CollectionStatus.NotPlayed,
    int PlayCount = 0,
    int? Rating = null,
    string? Note = null);


/// <summary>
/// Contains the information used to update a collection record.
/// </summary>
public sealed record UpdateCollectionRecordDto(
    CollectionStatus Status,
    int PlayCount,
    int? Rating,
    string Note,
    string? PhotoDataUrl = null,
    bool RemovePhoto = false);
