// In dit bestand staan de gegevens die de API gebruikt voor shelves en de games die erop staan.
using System.ComponentModel.DataAnnotations;

namespace GameShelf.Api.Dtos;

/// <summary>
/// Beschrijft een shelf en de belangrijkste gegevens ervan.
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
/// Bevat de gegevens om een nieuwe shelf aan te maken.
/// </summary>
public sealed record CreateShelfDto(
    [Required] string Name,
    string Description,
    bool IsPublic);

/// <summary>
/// Bevat de gegevens om een shelf aan te passen.
/// </summary>
public sealed record UpdateShelfDto(
    [Required] string Name,
    string Description,
    bool IsPublic);

/// <summary>
/// Bevat de gegevens om een game aan een shelf toe te voegen.
/// </summary>
public sealed record AddGameToShelfDto(
    Guid CollectionRecordId);

/// <summary>
/// Beschrijft een game die op een shelf staat.
/// </summary>
public sealed record ShelfGameDto(
    Guid CollectionRecordId,
    Guid GameId,
    string GameTitle,
    int PlayCount,
    int? Rating,
    string Note);
