// Dit bestand ontvangt API-verzoeken voor shelves, zoals bekijken, aanmaken, aanpassen en verwijderen.
using GameShelf.Api.Dtos;
using GameShelf.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace GameShelf.Api.Controllers;

/// <summary>
/// Handles requests for shelves owned by signed-in members.
/// Service exceptions are translated to HTTP problem details by GlobalExceptionHandler.
/// </summary>
[ApiController]
[Route("api/shelves")]
public sealed class ShelvesController(ShelfService service) : AuthenticatedController
{
    private readonly ShelfService _service = service;

    /// <summary>Haalt de eigen shelves en openbare shelves van andere leden op.</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ShelfDto>>> GetAll(CancellationToken ct)
    {
        var shelves = await _service.ListShelvesAsync(CurrentMemberId, ct);
        return Ok(shelves);
    }

    /// <summary>Maakt een nieuwe shelf voor het ingelogde lid.</summary>
    [HttpPost]
    public async Task<ActionResult<ShelfDto>> Create(CreateShelfDto request, CancellationToken ct)
    {
        var shelf = await _service.CreateShelfAsync(CurrentMemberId, request, ct);
        return CreatedAtAction(nameof(GetAll), new { id = shelf.Id }, shelf);
    }

    /// <summary>Past een shelf aan die van het ingelogde lid is.</summary>
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ShelfDto>> Update(Guid id, UpdateShelfDto request, CancellationToken ct)
    {
        var shelf = await _service.UpdateShelfAsync(CurrentMemberId, id, request, ct);
        return Ok(shelf);
    }

    /// <summary>Verwijdert een shelf die van het ingelogde lid is.</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await _service.DeleteShelfAsync(CurrentMemberId, id, ct);
        return NoContent();
    }

    /// <summary>Zet een game uit de eigen collectie op een shelf.</summary>
    [HttpPost("{id:guid}/games")]
    public async Task<IActionResult> AddGame(Guid id, AddGameToShelfDto request, CancellationToken ct)
    {
        await _service.AddGameToShelfAsync(CurrentMemberId, id, request, ct);
        return NoContent();
    }

    /// <summary>Haalt een game van een eigen shelf af.</summary>
    [HttpDelete("{id:guid}/games/{collectionRecordId:guid}")]
    public async Task<IActionResult> RemoveGame(Guid id, Guid collectionRecordId, CancellationToken ct)
    {
        await _service.RemoveGameFromShelfAsync(CurrentMemberId, id, collectionRecordId, ct);
        return NoContent();
    }

    /// <summary>Haalt de games op een shelf op. Een openbare shelf mag ook door anderen bekeken worden.</summary>
    [HttpGet("{id:guid}/games")]
    public async Task<ActionResult<IEnumerable<ShelfGameDto>>> GetGames(Guid id, CancellationToken ct)
    {
        var games = await _service.ListShelfGamesAsync(CurrentMemberId, id, ct);
        return Ok(games);
    }
}
