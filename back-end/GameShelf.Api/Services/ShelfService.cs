// Dit bestand bevat de regels voor shelves, zoals eigenaarschap controleren en games toevoegen of verwijderen.
using GameShelf.Api.Data;
using GameShelf.Api.Dtos;
using Microsoft.EntityFrameworkCore;

namespace GameShelf.Api.Services;

/// <summary>
/// Handles shelves owned by signed-in members.
/// </summary>
public sealed class ShelfService(GameShelfDbContext db)
{
    // Keep the database context so we can access shelves and their games.
    private readonly GameShelfDbContext _db = db;

    // Haal alle eigen shelves op, plus openbare shelves van andere leden.
    public async Task<IEnumerable<ShelfDto>> ListShelvesAsync(
        Guid ownerId,
        CancellationToken ct)
    {
        var shelves = await _db.Shelves
            .Where(shelf => shelf.OwnerId == ownerId || shelf.IsPublic)
            .OrderBy(shelf => shelf.Name)
            .Select(shelf => new ShelfDto(
                shelf.Id,
                shelf.Name,
                shelf.Description,
                shelf.IsPublic,
                shelf.Games.Count,
                shelf.OwnerId == ownerId))
            .ToListAsync(ct);

        return shelves;
    }

    // Maak een nieuwe shelf aan en koppel die aan het ingelogde lid.
    public async Task<ShelfDto> CreateShelfAsync(
        Guid ownerId,
        CreateShelfDto request,
        CancellationToken ct)
    {
        // Check that the shelf has a name.
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            throw new ValidationException("A shelf name is required.");
        }

        // Create the new shelf.
        var shelf = new GameShelf.Api.Models.Shelf
        {
            Id = Guid.NewGuid(),
            OwnerId = ownerId,
            Name = request.Name.Trim(),
            Description = request.Description?.Trim() ?? string.Empty,
            IsPublic = request.IsPublic
        };

        // Save the new shelf in the database.
        _db.Shelves.Add(shelf);
        await _db.SaveChangesAsync(ct);

        // Return the new shelf.
        return new ShelfDto(
            shelf.Id,
            shelf.Name,
            shelf.Description,
            shelf.IsPublic,
            0,
            true);
    }

    // Pas een bestaande shelf aan. Alleen de eigenaar mag dit doen.
    public async Task<ShelfDto> UpdateShelfAsync(
        Guid ownerId,
        Guid shelfId,
        UpdateShelfDto request,
        CancellationToken ct)
    {
        var shelf = await GetRequiredOwnedShelfAsync(
            ownerId, shelfId, "You cannot update this shelf.", ct);

        // Check that the shelf has a name.
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            throw new ValidationException("A shelf name is required.");
        }

        // Update the shelf details.
        shelf.Name = request.Name.Trim();
        shelf.Description = request.Description?.Trim() ?? string.Empty;
        shelf.IsPublic = request.IsPublic;

        // Save the changes in the database.
        await _db.SaveChangesAsync(ct);

        // Return the updated shelf.
        return new ShelfDto(
            shelf.Id,
            shelf.Name,
            shelf.Description,
            shelf.IsPublic,
            await _db.ShelfGames.CountAsync(
                game => game.ShelfId == shelf.Id, ct),
            true);
    }

    // Verwijder een shelf. Alleen de eigenaar mag dit doen.
    public async Task DeleteShelfAsync(
        Guid ownerId,
        Guid shelfId,
        CancellationToken ct)
    {
        var shelf = await GetRequiredOwnedShelfAsync(
            ownerId, shelfId, "You cannot delete this shelf.", ct);

        // Delete the shelf from the database.
        _db.Shelves.Remove(shelf);
        await _db.SaveChangesAsync(ct);
    }

    // Voeg een game uit de eigen collectie toe aan een eigen shelf.
    public async Task AddGameToShelfAsync(
        Guid ownerId,
        Guid shelfId,
        AddGameToShelfDto request,
        CancellationToken ct)
    {
        var shelf = await GetRequiredOwnedShelfAsync(
            ownerId, shelfId, "You cannot update this shelf.", ct);

        // Find the game in the member's collection.
        var collectionRecord = await _db.CollectionRecords
            .FirstOrDefaultAsync(
                record => record.Id == request.CollectionRecordId
                    && record.OwnerId == ownerId,
                ct);

        // Check that the game belongs to the member.
        if (collectionRecord is null)
        {
            throw new NotFoundException(
                "Game not found in your collection.");
        }

        // Check that the game is not already on this shelf.
        var alreadyAdded = await _db.ShelfGames
            .AnyAsync(
                game => game.ShelfId == shelfId
                    && game.CollectionRecordId == request.CollectionRecordId,
                ct);

        if (alreadyAdded)
        {
            throw new ConflictException(
                "This game is already on the shelf.");
        }

        // Create the link between the shelf and the collection record.
        _db.ShelfGames.Add(new GameShelf.Api.Models.ShelfGame
        {
            ShelfId = shelfId,
            CollectionRecordId = request.CollectionRecordId
        });

        // Save the changes in the database.
        await _db.SaveChangesAsync(ct);
    }

    // Verwijder alleen de koppeling tussen de game en deze shelf.
    public async Task RemoveGameFromShelfAsync(
        Guid ownerId,
        Guid shelfId,
        Guid collectionRecordId,
        CancellationToken ct)
    {
        var shelf = await GetRequiredOwnedShelfAsync(
            ownerId, shelfId, "You cannot update this shelf.", ct);

        // Find the game on this shelf.
        var shelfGame = await _db.ShelfGames
            .FirstOrDefaultAsync(
                game => game.ShelfId == shelfId
                    && game.CollectionRecordId == collectionRecordId,
                ct);

        // Check that the game is on this shelf.
        if (shelfGame is null)
        {
            throw new NotFoundException("Game not found on this shelf.");
        }

        // Remove the link between the shelf and the game.
        _db.ShelfGames.Remove(shelfGame);
        await _db.SaveChangesAsync(ct);
    }

    // Zoek een shelf op. Geef een foutmelding als deze niet bestaat.
    // Zoek de shelf op en geef een foutmelding als deze niet bestaat.
    private async Task<GameShelf.Api.Models.Shelf> GetRequiredShelfAsync(
        Guid shelfId,
        CancellationToken ct)
    {
        return await _db.Shelves.FirstOrDefaultAsync(s => s.Id == shelfId, ct)
            ?? throw new NotFoundException("Shelf not found.");
    }

    // Controleer of de shelf bestaat en van het ingelogde lid is.
    private async Task<GameShelf.Api.Models.Shelf> GetRequiredOwnedShelfAsync(
        Guid ownerId,
        Guid shelfId,
        string forbiddenMessage,
        CancellationToken ct)
    {
        var shelf = await GetRequiredShelfAsync(shelfId, ct);

        if (shelf.OwnerId != ownerId)
        {
            throw new ForbiddenException(forbiddenMessage);
        }

        return shelf;
    }

    // Haal de games van een shelf op. Persoonlijke speelgegevens zijn alleen zichtbaar voor de eigenaar.
    // Haal de games op en verberg persoonlijke speelgegevens voor andere leden.
    public async Task<IEnumerable<ShelfGameDto>> ListShelfGamesAsync(
        Guid ownerId,
        Guid shelfId,
        CancellationToken ct)
    {
        var shelf = await GetRequiredShelfAsync(shelfId, ct);

        // Only the owner or another member can view a public shelf.
        if (shelf.OwnerId != ownerId && !shelf.IsPublic)
        {
            throw new ForbiddenException("You cannot view this shelf.");
        }

        // Get all games from this shelf.
        var games = await _db.ShelfGames
            .Where(game => game.ShelfId == shelfId)
            .Select(game => new ShelfGameDto(
                game.CollectionRecordId,
                game.CollectionRecord.GameId,
                game.CollectionRecord.Game.Title,
                shelf.OwnerId == ownerId ? game.CollectionRecord.PlayCount : 0,
                shelf.OwnerId == ownerId ? game.CollectionRecord.Rating : null,
                shelf.OwnerId == ownerId ? game.CollectionRecord.Note : string.Empty))
            .ToListAsync(ct);

        return games;
    }
}
