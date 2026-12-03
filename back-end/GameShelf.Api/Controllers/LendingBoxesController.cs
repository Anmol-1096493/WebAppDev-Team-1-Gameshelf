using GameShelf.Api.Data;
using GameShelf.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameShelf.Api.Controllers;

[ApiController]
[Route("api/lending/boxes")]
public sealed class LendingBoxesController(GameShelfDbContext db) : AuthenticatedController
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<LendingBoxDto>>> List(CancellationToken ct)
        => Ok(await Boxes(db.LendingBoxes.OrderBy(box => box.Game.Title).ThenBy(box => box.Id)).ToListAsync(ct));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<LendingBoxDto>> Detail(Guid id, CancellationToken ct)
    {
        var box = await Boxes(db.LendingBoxes.Where(box => box.Id == id)).SingleOrDefaultAsync(ct);
        return box is null ? NotFound() : Ok(box);
    }

    private IQueryable<LendingBoxDto> Boxes(IQueryable<LendingBox> boxes)
        => boxes.AsNoTracking().Select(box => new LendingBoxDto(
            box.Id, box.Game.Id, box.Game.Title, box.Game.Edition, box.Game.Language,
            box.Game.ReleaseYear, box.Owner.Name,
            box.Condition == BoxCondition.AsNew ? "As new" :
            box.Condition == BoxCondition.Good ? "Good" :
            box.Condition == BoxCondition.Used ? "Used" : "Worn",
            box.ConditionDescription, box.Game.MinPlayers, box.Game.MaxPlayers,
            box.Game.PlayingTimeMinutes, box.Game.ImageUrl,
            !db.Loans.Any(loan => loan.BoxId == box.Id && loan.ReturnedOn == null)));
}

public sealed record LendingBoxDto(
    Guid Id, Guid GameId, string Game, string Edition, string Language, int ReleaseYear,
    string Owner, string Condition, string ConditionDescription, int MinPlayers,
    int MaxPlayers, int PlayingTimeMinutes, string? Cover, bool Available);
