using GameShelf.Api.Data;
using GameShelf.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameShelf.Api.Controllers;

[ApiController]
[Route("api/lending/loans")]
public sealed class LendingLoansController(GameShelfDbContext db) : AuthenticatedController
{
    private static readonly TimeZoneInfo ClubTimeZone = TimeZoneInfo.FindSystemTimeZoneById("Europe/Amsterdam");
    private static DateOnly Today => DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow, ClubTimeZone).DateTime);

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        var actor = await Actor(ct);
        if (actor is null) return Unauthorized();
        return Ok(await VisibleLoans(actor).OrderByDescending(loan => loan.StartedOn)
            .Select(ToView(actor, Today)).ToListAsync(ct));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Detail(Guid id, CancellationToken ct)
    {
        var actor = await Actor(ct);
        if (actor is null) return Unauthorized();
        var loan = await VisibleLoans(actor).Where(loan => loan.Id == id)
            .Select(ToView(actor, Today)).SingleOrDefaultAsync(ct);
        return loan is null ? NotFound(new { error = "Loan not found." }) : Ok(loan);
    }

    [HttpPost]
    public async Task<IActionResult> Start(StartLoanInput input, CancellationToken ct)
    {
        var actor = await Actor(ct);
        if (actor is null) return Unauthorized();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var request = await db.LoanRequests.Include(item => item.Box)
            .SingleOrDefaultAsync(item => item.Id == input.RequestId, ct);
        if (request is null) return NotFound(new { error = "Request not found." });
        if (request.Box.OwnerId != actor.Id) return Forbid();
        if (request.Status != LoanRequestStatus.Approved)
            return Conflict(new { error = "Approve the request before recording handover." });
        if (await db.Loans.AnyAsync(loan => loan.RequestId == request.Id ||
            (loan.BoxId == request.BoxId && loan.ReturnedOn == null), ct))
            return Conflict(new { error = "Handover is already recorded or this box is on loan." });

        var today = Today;
        var maximumDays = await MaximumDays(ct);
        if (!WithinPeriod(input.DueOn, today, maximumDays))
            return BadRequest(new { error = $"Choose a return date within {maximumDays} days of handover." });
        var loan = new Loan
        {
            Id = Guid.NewGuid(), RequestId = request.Id, BoxId = request.BoxId,
            BorrowerId = request.RequesterId, StartedOn = today, DueOn = input.DueOn,
        };
        db.Loans.Add(loan);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return CreatedAtAction(nameof(Detail), new { id = loan.Id }, new { loan.Id });
    }

    [HttpPost("{id:guid}/return")]
    public async Task<IActionResult> RecordReturn(Guid id, CancellationToken ct)
    {
        var actor = await Actor(ct);
        if (actor is null) return Unauthorized();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var loan = await FindLoan(id, ct);
        if (loan is null) return NotFound(new { error = "Loan not found." });
        if (loan.Box.OwnerId != actor.Id && !actor.IsCommittee) return Forbid();
        if (loan.ReturnedOn is not null) return Conflict(new { error = "This box was already returned." });
        loan.ReturnedOn = Today;
        loan.ReturnRecordedById = actor.Id;
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/extension")]
    public async Task<IActionResult> RecordExtension(Guid id, ExtendLoanInput input, CancellationToken ct)
    {
        var actor = await Actor(ct);
        if (actor is null) return Unauthorized();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var loan = await FindLoan(id, ct);
        if (loan is null) return NotFound(new { error = "Loan not found." });
        if (loan.Box.OwnerId != actor.Id) return Forbid();
        if (loan.ReturnedOn is not null || loan.IsExtended || Today > loan.DueOn)
            return Conflict(new { error = "Only active, on-time loans that have never been extended can be extended." });
        var maximumDays = await MaximumDays(ct);
        if (input.DueOn <= loan.DueOn || !WithinPeriod(input.DueOn, loan.StartedOn, maximumDays))
            return BadRequest(new { error = $"Choose a later return date within {maximumDays} days of the original handover." });
        loan.DueOn = input.DueOn;
        loan.IsExtended = true;
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return NoContent();
    }

    private Task<Member?> Actor(CancellationToken ct)
        => db.Members.AsNoTracking().SingleOrDefaultAsync(member => member.Id == CurrentMemberId, ct);

    private IQueryable<Loan> VisibleLoans(Member actor)
        => db.Loans.AsNoTracking().Where(loan => loan.BorrowerId == actor.Id ||
            loan.Box.OwnerId == actor.Id || (actor.IsCommittee && loan.ReturnedOn == null));

    private Task<Loan?> FindLoan(Guid id, CancellationToken ct)
        => db.Loans.Include(loan => loan.Box).SingleOrDefaultAsync(loan => loan.Id == id, ct);

    private Task<int> MaximumDays(CancellationToken ct)
        => db.ClubPolicies.Where(policy => policy.Id == 1).Select(policy => policy.MaximumLoanDays).SingleAsync(ct);

    private static bool WithinPeriod(DateOnly due, DateOnly start, int maximumDays)
        => due >= start && due.DayNumber - start.DayNumber <= maximumDays;

    private static System.Linq.Expressions.Expression<Func<Loan, LoanView>> ToView(Member actor, DateOnly today)
        => loan => new LoanView(
            loan.Id, loan.RequestId, loan.BoxId, loan.Box.Game.Title, loan.Box.Owner.Name,
            loan.Borrower.Name, loan.StartedOn, loan.DueOn, loan.ReturnedOn, loan.IsExtended,
            loan.ReturnRecordedById,
            loan.ReturnedOn != null ? "Returned" : loan.DueOn < today ? "Overdue" : "Active",
            loan.ReturnedOn == null && (loan.Box.OwnerId == actor.Id || actor.IsCommittee),
            loan.ReturnedOn == null && loan.Box.OwnerId == actor.Id && !loan.IsExtended && loan.DueOn >= today);
}

public sealed record StartLoanInput(Guid RequestId, DateOnly DueOn);
public sealed record ExtendLoanInput(DateOnly DueOn);
public sealed record LoanView(
    Guid Id, Guid RequestId, Guid BoxId, string Game, string Owner, string Borrower,
    DateOnly StartedOn, DateOnly DueOn, DateOnly? ReturnedOn, bool IsExtended,
    Guid? ReturnRecordedById, string Status, bool CanReturn, bool CanExtend);
