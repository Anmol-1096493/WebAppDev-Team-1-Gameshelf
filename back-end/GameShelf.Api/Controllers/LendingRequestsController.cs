using GameShelf.Api.Data;
using GameShelf.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameShelf.Api.Controllers;

[ApiController]
[Route("api/lending")]
public sealed class LendingRequestsController(GameShelfDbContext db) : AuthenticatedController
{
    [HttpGet("catalogue")]
    public async Task<IActionResult> Catalogue(CancellationToken ct)
        => Ok(await db.Games.OrderBy(game => game.Title)
            .Select(game => new { game.Id, game.Title, game.Edition, game.Language }).ToListAsync(ct));

    [HttpPost("boxes")]
    public async Task<IActionResult> Offer(OfferBoxInput input, CancellationToken ct)
    {
        var description = input.ConditionDescription?.Trim();
        if (input.Condition is not { } condition || !Enum.IsDefined(condition)
            || string.IsNullOrEmpty(description) || description.Length > 1000)
            return BadRequest(new { error = "Choose a valid condition and describe the box in 1–1000 characters." });
        if (!await db.Games.AnyAsync(game => game.Id == input.GameId, ct))
            return BadRequest(new { error = "Select an existing catalogue edition." });

        var box = new LendingBox
        {
            Id = Guid.NewGuid(), OwnerId = CurrentMemberId, GameId = input.GameId,
            Condition = condition, ConditionDescription = description,
        };
        db.LendingBoxes.Add(box);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(LendingBoxesController.Detail), "LendingBoxes", new { id = box.Id }, new { box.Id });
    }

    [HttpGet("requests")]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        var memberId = CurrentMemberId;
        var requests = await db.LoanRequests.AsNoTracking()
            .Where(item => item.RequesterId == memberId || item.Box.OwnerId == memberId)
            .Select(item => new
            {
                item.Id, item.BoxId, Game = item.Box.Game.Title, Owner = item.Box.Owner.Name,
                Requester = item.Requester.Name, item.Status, item.CreatedAt,
                Incoming = item.Box.OwnerId == memberId,
            }).ToListAsync(ct);
        return Ok(requests.OrderByDescending(item => item.CreatedAt));
    }

    [HttpPost("boxes/{boxId:guid}/requests")]
    public async Task<IActionResult> Apply(Guid boxId, CancellationToken ct)
    {
        // SQLite's non-deferred transaction serializes writers before state is read.
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var box = await db.LendingBoxes.FindAsync([boxId], ct);
        if (box is null) return NotFound(new { error = "This box no longer exists." });
        if (box.OwnerId == CurrentMemberId)
            return BadRequest(new { error = "Choose a box offered by another member." });
        if (await IsOnLoan(boxId, ct) || await AwaitsHandover(boxId, ct))
            return Conflict(new { error = "This box is on loan or awaiting handover." });
        if (await db.LoanRequests.AnyAsync(item => item.BoxId == boxId &&
            item.RequesterId == CurrentMemberId && item.Status == LoanRequestStatus.Pending, ct))
            return Conflict(new { error = "You already have a pending request for this box." });

        var request = new LoanRequest
        {
            Id = Guid.NewGuid(), BoxId = boxId, RequesterId = CurrentMemberId,
            Status = LoanRequestStatus.Pending, CreatedAt = DateTimeOffset.UtcNow,
        };
        db.LoanRequests.Add(request);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return StatusCode(201, new { request.Id });
    }

    [HttpPost("requests/{id:guid}/decision")]
    public async Task<IActionResult> Decide(Guid id, DecisionInput input, CancellationToken ct)
    {
        if (input.Approve is not { } approve)
            return BadRequest(new { error = "Choose approve or reject." });

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var item = await db.LoanRequests.Include(request => request.Box).SingleOrDefaultAsync(request => request.Id == id, ct);
        if (item is null) return NotFound(new { error = "This request no longer exists." });
        if (item.Box.OwnerId != CurrentMemberId) return Forbid();
        if (item.Status != LoanRequestStatus.Pending)
            return Conflict(new { error = "This request has already been decided. Refresh the list." });
        if (approve && (await IsOnLoan(item.BoxId, ct) || await AwaitsHandover(item.BoxId, ct)))
            return Conflict(new { error = "This box is on loan or awaiting handover." });

        item.Status = approve ? LoanRequestStatus.Approved : LoanRequestStatus.Rejected;
        if (approve)
        {
            await db.LoanRequests.Where(other => other.BoxId == item.BoxId && other.Id != id &&
                other.Status == LoanRequestStatus.Pending)
                .ExecuteUpdateAsync(setters => setters.SetProperty(other => other.Status, LoanRequestStatus.Rejected), ct);
        }
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return NoContent();
    }

    private Task<bool> IsOnLoan(Guid boxId, CancellationToken ct)
        => db.Loans.AnyAsync(loan => loan.BoxId == boxId && loan.ReturnedOn == null, ct);

    private Task<bool> AwaitsHandover(Guid boxId, CancellationToken ct)
        => db.LoanRequests.AnyAsync(request => request.BoxId == boxId && request.Status == LoanRequestStatus.Approved &&
            !db.Loans.Any(loan => loan.RequestId == request.Id), ct);
}

public sealed record OfferBoxInput(Guid GameId, BoxCondition? Condition, string? ConditionDescription);
public sealed record DecisionInput(bool? Approve);
