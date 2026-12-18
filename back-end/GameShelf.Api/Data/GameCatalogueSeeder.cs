using GameShelf.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GameShelf.Api.Data;

/// <summary>Eenmalige aanvulling met echte spellen en lokaal opgeslagen foto's.</summary>
public static class GameCatalogueSeeder
{
    public static async Task SeedAsync(GameShelfDbContext db)
    {
        const string version = "real-games-v1";
        if (await db.Database.SqlQueryRaw<string>(
            "SELECT \"Key\" AS \"Value\" FROM \"__GameShelfSeedHistory\" WHERE \"Key\" = {0}", version).AnyAsync()) return;

        var definitions = new (int Number, string Title, string Publisher, int Year, string Category,
            int Min, int Max, int Minutes, string Language, string Edition, string Photo)[]
        {
            (1, "Catan", "Catan Studio", 2015, "Strategy", 3, 4, 90, "English", "5th edition", "catan.jpg"),
            (2, "Codenames", "Czech Games Edition", 2015, "Party", 4, 8, 15, "English", "Standard edition", "codenames.jpg"),
            (3, "Ticket to Ride", "Days of Wonder", 2004, "Family", 2, 5, 60, "English", "USA", "ticket-to-ride.jpg"),
            (4, "Dixit", "Libellud", 2008, "Party", 3, 6, 30, "English", "Original edition", "dixit.jpg"),
            (5, "Avalon", "Indie Boards & Cards", 2024, "Social deduction", 5, 10, 30, "English", "Big Box", "avalon.png"),
            (6, "Azul", "Next Move Games", 2017, "Abstract", 2, 4, 45, "English", "Standard edition", "azul.jpg"),
            (7, "Carcassonne", "Z-Man Games", 2014, "Family", 2, 5, 45, "English", "2nd edition", "carcassonne.jpg"),
            (8, "Splendor", "Space Cowboys", 2014, "Strategy", 2, 4, 30, "English", "Standard edition", "splendor.jpg"),
            (9, "Cascadia", "Flatout Games", 2021, "Family", 1, 4, 45, "English", "Standard edition", "cascadia.jpg"),
            (10, "Wingspan", "Stonemaier Games", 2019, "Strategy", 1, 5, 70, "English", "Standard edition", "wingspan.jpg"),
            (11, "Catan", "999 Games", 2015, "Strategy", 3, 4, 90, "Dutch", "Standard edition", "catan.jpg"),
            (12, "Pandemic", "Z-Man Games", 2013, "Cooperative", 2, 4, 45, "English", "2nd edition", "pandemic.jpg")
        };
        var games = await db.Games.ToListAsync();
        foreach (var item in definitions)
        {
            var id = Guid.Parse($"10000000-0000-0000-0000-{item.Number:000000000000}");
            var game = games.FirstOrDefault(g => g.Id == id);
            if (game is null)
            {
                // Hergebruik een eventueel handmatig ingevoerde identieke editie.
                game = games.FirstOrDefault(g => g.Title == item.Title && g.Publisher == item.Publisher
                    && g.ReleaseYear == item.Year && g.Language == item.Language && g.Edition == item.Edition);
                if (game is not null) continue;
                game = new Game { Id = id };
                db.Games.Add(game);
                games.Add(game);
            }
            // Alleen de bekende demo-spellen worden bijgewerkt; IDs en relaties blijven bestaan.
            game.Title = item.Title;
            game.Publisher = item.Publisher;
            game.ReleaseYear = item.Year;
            game.Category = item.Category;
            game.MinPlayers = item.Min;
            game.MaxPlayers = item.Max;
            game.PlayingTimeMinutes = item.Minutes;
            game.Language = item.Language;
            game.Edition = item.Edition;
            game.ImageUrl = $"/game-images/{item.Photo}";
        }
        await db.SaveChangesAsync();
        await db.Database.ExecuteSqlRawAsync(
            "INSERT INTO \"__GameShelfSeedHistory\" (\"Key\", \"AppliedAt\") VALUES ({0}, {1})",
            version, DateTimeOffset.UtcNow.ToString("O"));
    }
}
