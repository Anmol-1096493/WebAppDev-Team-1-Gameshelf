
using GameShelf.Api.Models;
using GameShelf.Api.Repositories;
using GameShelf.Api.Dtos;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace GameShelf.Api.Services;

/// <summary>
/// Handles collection records for signed-in members.
/// </summary>
public sealed class CollectionService(
    IRepository<CollectionRecord> collectionRepository,
    IRepository<Game> gameRepository)
{
    // Keep the repositories so we can work with collection records and games.
    private readonly IRepository<CollectionRecord> _collectionRepository = collectionRepository;
    private readonly IRepository<Game> _gameRepository = gameRepository;

    // Get all collection records owned by one member.
    public async Task<IEnumerable<CollectionRecordDto>> ListCollectionAsync(
        Guid ownerId,
        CancellationToken ct,
        string? search = null)
    {
        IEnumerable<CollectionRecord> records;

        if (string.IsNullOrWhiteSpace(search))
        {
            records = await _collectionRepository.FindWithRelatedAsync(
                record => record.OwnerId == ownerId,
                ct);
        }
        else
        {
            // Filter by game title in the database, before loading the collection into memory.
            var searchTerm = search.Trim().ToLowerInvariant();
            records = await _collectionRepository.FindWithRelatedAsync(
                record => record.OwnerId == ownerId &&
                    record.Game.Title.ToLower().Contains(searchTerm),
                ct);
        }

        return records.Select(record => new CollectionRecordDto(
            record.Id,
            record.GameId,
            record.Game.Title,
            record.Game.Edition,
            record.Game.MinPlayers,
            record.Game.MaxPlayers,
            record.Game.PlayingTimeMinutes,
            record.Status,
            record.PlayCount,
            record.Rating,
            record.Note, record.PhotoDataUrl ?? record.Game.ImageUrl, record.PhotoDataUrl is not null));
    }

    // Add a game to a member's collection.
    public async Task<CollectionRecordDto> AddToCollectionAsync(
        Guid ownerId,
        CreateCollectionRecordDto request,
        CancellationToken ct)
    {
        if (request.GameId.HasValue == (request.NewGame is not null))
            throw new ValidationException("Select an existing game or enter a new game.");

        var photo = ValidatePhoto(request.PhotoDataUrl);
        var status = await ValidatePlayDetailsAsync(ownerId, null, request.Status,
            request.PlayCount, request.Rating, 0, ct);

        // The new edition and the collection record are saved in the same database operation.
        Game game;
        if (request.NewGame is not null)
        {
            game = BuildGame(request.NewGame);
            var title = game.Title.ToLowerInvariant();
            var publisher = game.Publisher.ToLowerInvariant();
            var language = game.Language.ToLowerInvariant();
            var edition = game.Edition.ToLowerInvariant();
            var existing = (await _gameRepository.FindAsync(g =>
                g.Title.ToLower() == title && g.Publisher.ToLower() == publisher &&
                g.ReleaseYear == game.ReleaseYear && g.Language.ToLower() == language &&
                g.Edition.ToLower() == edition, ct)).FirstOrDefault();

            if (existing is not null) game = existing;
            else _gameRepository.Add(game);
        }
        else
        {
            game = await _gameRepository.GetByIdAsync(request.GameId!.Value, ct)
                ?? throw new NotFoundException("Game not found.");
        }

        // Check if the member already owns this game.
        var existingRecords = await _collectionRepository.FindAsync(
            record => record.OwnerId == ownerId && record.GameId == game.Id,
            ct);

        if (existingRecords.Any())
        {
            throw new ConflictException("This game is already in your collection.");
        }

        // Create a new collection record.
        var record = new CollectionRecord
        {
            Id = Guid.NewGuid(),
            OwnerId = ownerId,
            GameId = game.Id,
            Status = status,
            PlayCount = request.PlayCount,
            Rating = request.Rating,
            Note = request.Note?.Trim() ?? string.Empty,
            PhotoDataUrl = photo
        };

        _collectionRepository.Add(record);
        try
        {
            await _collectionRepository.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (ex.InnerException is SqliteException { SqliteExtendedErrorCode: 2067 })
        {
            // A concurrent request may have added the same edition or collection record.
            throw new ConflictException("This game edition or collection record already exists. Please try again.");
        }

        // Return the new collection record.
        return new CollectionRecordDto(
            record.Id,
            record.GameId,
            game.Title,
            game.Edition,
            game.MinPlayers,
            game.MaxPlayers,
            game.PlayingTimeMinutes,
            record.Status,
            record.PlayCount,
            record.Rating,
            record.Note, record.PhotoDataUrl ?? game.ImageUrl, record.PhotoDataUrl is not null);
    }

    // Update the details of a game in a member's collection.
    public async Task<CollectionRecordDto> UpdateCollectionAsync(
        Guid ownerId,
        Guid recordId,
        UpdateCollectionRecordDto request,
        CancellationToken ct)
    {
        // Find the collection record.
        var records = await _collectionRepository.FindAsync(
            record => record.Id == recordId && record.OwnerId == ownerId,
            ct);

        var record = records.FirstOrDefault();

        if (record is null)
        {
            throw new NotFoundException("Collection record not found.");
        }

        if (request.RemovePhoto && request.PhotoDataUrl is not null)
            throw new ValidationException("Choose a new photo or remove the current photo.");
        var photo = ValidatePhoto(request.PhotoDataUrl);

        var newStatus = await ValidatePlayDetailsAsync(ownerId, recordId, request.Status,
            request.PlayCount, request.Rating, record.PlayCount, ct);

        // Update the collection record.
        record.Status = newStatus;

        record.PlayCount = request.PlayCount;
        record.Rating = request.Rating;
        record.Note = request.Note?.Trim() ?? string.Empty;
        if (request.RemovePhoto) record.PhotoDataUrl = null;
        else if (photo is not null) record.PhotoDataUrl = photo;

        _collectionRepository.Update(record);
        await _collectionRepository.SaveChangesAsync(ct);

        // Get the game title for the response.
        var game = await _gameRepository.GetByIdAsync(record.GameId, ct);
        var gameTitle = game?.Title ?? string.Empty;

        return new CollectionRecordDto(
            record.Id,
            record.GameId,
            gameTitle,
            game?.Edition ?? string.Empty,
            game?.MinPlayers ?? 0,
            game?.MaxPlayers ?? 0,
            game?.PlayingTimeMinutes ?? 0,
            record.Status,
            record.PlayCount,
            record.Rating,
            record.Note, record.PhotoDataUrl ?? game?.ImageUrl, record.PhotoDataUrl is not null);
    }

    // Remove a game from a member's collection.
    public async Task DeleteCollectionAsync(
        Guid ownerId,
        Guid recordId,
        CancellationToken ct)
    {
        // Find the collection record owned by this member.
        var records = await _collectionRepository.FindAsync(
            record => record.Id == recordId && record.OwnerId == ownerId,
            ct);

        var record = records.FirstOrDefault();

        // Stop if the collection record does not exist.
        if (record is null)
        {
            throw new NotFoundException("Collection record not found.");
        }

        // Remove the collection record from the database.
        _collectionRepository.Delete(record);
        await _collectionRepository.SaveChangesAsync(ct);
    }

    private static Game BuildGame(CreateGameDto input)
    {
        if (string.IsNullOrWhiteSpace(input.Title) || string.IsNullOrWhiteSpace(input.Publisher) ||
            string.IsNullOrWhiteSpace(input.Category) || string.IsNullOrWhiteSpace(input.Language) ||
            string.IsNullOrWhiteSpace(input.Edition))
            throw new ValidationException("Fill in all game details.");
        if (input.ReleaseYear is < 1 or > 9999 || input.PlayingTimeMinutes < 1)
            throw new ValidationException("Enter a valid release year and playing time.");
        if (input.MinPlayers < 1 || input.MaxPlayers < input.MinPlayers)
            throw new ValidationException("Maximum players must be at least the minimum players.");

        return new Game
        {
            Id = Guid.NewGuid(), Title = input.Title.Trim(), Publisher = input.Publisher.Trim(),
            ReleaseYear = input.ReleaseYear, Category = input.Category.Trim(),
            Language = input.Language.Trim(), Edition = input.Edition.Trim(),
            MinPlayers = input.MinPlayers, MaxPlayers = input.MaxPlayers,
            PlayingTimeMinutes = input.PlayingTimeMinutes
        };
    }

    // Both adding and editing use the same collection rules.
    private async Task<CollectionStatus> ValidatePlayDetailsAsync(Guid ownerId, Guid? recordId,
        CollectionStatus status, int playCount, int? rating, int previousPlayCount, CancellationToken ct)
    {
        // Check that the status is valid.
        if (!Enum.IsDefined(status))
        {
            throw new ValidationException("Invalid collection status.");
        }

        // Check that the play count is not negative.
        if (playCount < 0)
        {
            throw new ValidationException("Play count cannot be negative.");
        }

        // Check that the play count does not decrease.
        if (playCount < previousPlayCount)
        {
            throw new ValidationException("Play count cannot decrease.");
        }

        // Check that the rating is between 1 and 10.
        if (rating is not null &&
            (rating < 1 || rating > 10))
        {
            throw new ValidationException("Rating must be between 1 and 10.");
        }

        // A rating is only allowed for a game that has been played.
        if (rating is not null &&
            (status != CollectionStatus.Played || playCount == 0))
        {
            throw new ValidationException(
                "A rating is only allowed when the game has been played.");
        }

        // Decide which status the game should have.
        var newStatus = playCount > 0
            ? CollectionStatus.Played
            : status;

        // Check how many other games are already in progress.
        if (newStatus == CollectionStatus.InProgress)
        {
            var inProgressRecords = await _collectionRepository.FindAsync(
                existingRecord =>
                    existingRecord.OwnerId == ownerId &&
                    existingRecord.Id != recordId &&
                    existingRecord.Status == CollectionStatus.InProgress,
                ct);

            // A member can have a maximum of three games in progress.
            if (inProgressRecords.Count() >= 3)
            {
                throw new ValidationException(
                    "A member can have a maximum of three games in progress.");
            }
        }

        return newStatus;
    }

    // Store only bounded raster images, never arbitrary URLs or SVG/HTML uploads.
    private static string? ValidatePhoto(string? value)
    {
        if (value is null) return null;
        const int maxBytes = 2 * 1024 * 1024;
        if (value.Length > 4 * ((maxBytes + 2) / 3) + 32)
            throw new ValidationException("The photo must be at most 2 MB.");

        var separator = value.IndexOf(',');
        if (separator < 0) throw new ValidationException("Invalid photo.");
        var header = value[..separator];
        byte[] bytes;
        try { bytes = Convert.FromBase64String(value[(separator + 1)..]); }
        catch (FormatException) { throw new ValidationException("Invalid photo."); }
        if (bytes.Length > maxBytes) throw new ValidationException("The photo must be at most 2 MB.");

        bool valid = header switch
        {
            "data:image/jpeg;base64" => bytes.AsSpan().StartsWith(new byte[] { 0xFF, 0xD8, 0xFF }),
            "data:image/png;base64" => bytes.AsSpan().StartsWith(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }),
            "data:image/webp;base64" => bytes.Length >= 12 && bytes.AsSpan(0, 4).SequenceEqual("RIFF"u8) && bytes.AsSpan(8, 4).SequenceEqual("WEBP"u8),
            _ => false
        };
        if (!valid) throw new ValidationException("Choose a JPG, PNG or WebP photo.");
        return $"{header},{Convert.ToBase64String(bytes)}";
    }
}
