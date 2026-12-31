// In dit bestand staan de gegevens die de API gebruikt om collectiegegevens te ontvangen en terug te sturen.
using System.ComponentModel.DataAnnotations;
using GameShelf.Api.Models;

namespace GameShelf.Api.Dtos;

/// <summary>
/// Beschrijft één game uit de collectie van een lid.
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
/// Bevat de gegevens die nodig zijn om een game aan een collectie toe te voegen.
/// </summary>
public sealed record CreateCollectionRecordDto(
    Guid? GameId = null,
    string? PhotoDataUrl = null,
    CreateGameDto? NewGame = null,
    [EnumDataType(typeof(CollectionStatus))] CollectionStatus Status = CollectionStatus.NotPlayed,
    [Range(0, int.MaxValue)] int PlayCount = 0,
    [Range(1, 10)] int? Rating = null,
    string? Note = null);

/// <summary>
/// Bevat de gegevens om een bestaand collectie-item aan te passen.
/// </summary>
public sealed record UpdateCollectionRecordDto(
    [EnumDataType(typeof(CollectionStatus))] CollectionStatus Status,
    [Range(0, int.MaxValue)] int PlayCount,
    [Range(1, 10)] int? Rating,
    string Note,
    string? PhotoDataUrl = null,
    bool RemovePhoto = false);
