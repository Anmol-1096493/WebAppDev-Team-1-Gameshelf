// Dit DTO bevat de gegevens voor een nieuwe game die een lid zelf aan de catalogus toevoegt.
using System.ComponentModel.DataAnnotations;

namespace GameShelf.Api.Dtos;

/// <summary>De gegevens van een nieuwe game-uitvoering in de gezamenlijke catalogus.</summary>
public sealed record CreateGameDto(
    [Required, StringLength(150)] string Title,
    [Required, StringLength(100)] string Publisher,
    [Range(1, 9999)] int ReleaseYear,
    [Required, StringLength(80)] string Category,
    [Range(1, int.MaxValue)] int MinPlayers,
    [Range(1, int.MaxValue)] int MaxPlayers,
    [Range(1, int.MaxValue)] int PlayingTimeMinutes,
    [Required, StringLength(50)] string Language,
    [Required, StringLength(100)] string Edition);
