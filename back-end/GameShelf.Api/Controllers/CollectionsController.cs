// Dit bestand ontvangt API-verzoeken voor de persoonlijke spellencollectie. De controller geeft het werk door aan CollectionService.
using GameShelf.Api.Dtos;
using GameShelf.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace GameShelf.Api.Controllers;

/// <summary>
/// Handles requests for a member's game collection.
/// Service exceptions are translated to HTTP problem details by GlobalExceptionHandler.
/// </summary>
[ApiController]
[Route("api/collections")]
public sealed class CollectionsController(CollectionService service)
    : AuthenticatedController
{
    // Geef de collectie van het ingelogde lid terug.
    [HttpGet]
    public async Task<ActionResult<IEnumerable<CollectionRecordDto>>> GetMyCollection(
        [FromQuery] string? search,
        CancellationToken ct)
    {
        var records = await service.ListCollectionAsync(CurrentMemberId, ct, search);
        return Ok(records);
    }

    // Voeg een game toe aan de collectie van het ingelogde lid.
    [HttpPost]
    public async Task<ActionResult<CollectionRecordDto>> AddToCollection(
        CreateCollectionRecordDto request,
        CancellationToken ct)
    {
        var record = await service.AddToCollectionAsync(CurrentMemberId, request, ct);
        return StatusCode(StatusCodes.Status201Created, record);
    }

    // Pas een game in de collectie van het ingelogde lid aan.
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<CollectionRecordDto>> UpdateCollection(
        Guid id,
        UpdateCollectionRecordDto request,
        CancellationToken ct)
    {
        var record = await service.UpdateCollectionAsync(CurrentMemberId, id, request, ct);
        return Ok(record);
    }

    // Verwijder een game uit de collectie van het ingelogde lid.
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteCollection(Guid id, CancellationToken ct)
    {
        await service.DeleteCollectionAsync(CurrentMemberId, id, ct);
        return NoContent();
    }
}
