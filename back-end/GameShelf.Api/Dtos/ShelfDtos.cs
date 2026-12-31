// In dit bestand staan de gegevens die de API gebruikt voor shelves en de games die erop staan.
using System.ComponentModel.DataAnnotations;

namespace GameShelf.Api.Dtos;

/// <summary>
/// Shows one shelf owned by a member.
/// </summary>
public sealed record ShelfDto(
    Guid Id,
    string Name,
    string Description,
    bool IsPublic,
    int GameCount,
    // Geeft aan of de ingelogde gebruiker deze shelf zelf heeft gemaakt.
    bool IsOwner);

/// <summary>
/// Contains the information needed to create a shelf.
/// </summary>
public sealed record CreateShelfDto(
    [Required] string Name,
    string Description,
    bool IsPublic);

/// <summary>
/// Contains the information needed to update a shelf.
/// </summary>
public sealed record UpdateShelfDto(
    [Required] string Name,
    string Description,
    bool IsPublic);

/// <summary>
/// Contains the information needed to add a game to a shelf.
/// </summary>
public sealed record AddGameToShelfDto(
    Guid CollectionRecordId);

/// <summary>
/// Shows one game that belongs to a shelf.
/// </summary>
public sealed record ShelfGameDto(
    Guid CollectionRecordId,
    Guid GameId,
    string GameTitle,
    int PlayCount,
    int? Rating,
    string Note);
