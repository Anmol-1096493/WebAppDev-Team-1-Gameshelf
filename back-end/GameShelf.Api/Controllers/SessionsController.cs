using GameShelf.Api.Dtos;
using GameShelf.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace GameShelf.Api.Controllers;

[ApiController]
[Route("api/sessions")]
public sealed class SessionsController(ISessionService service) : AuthenticatedController
{
    /// <summary>Lists sessions with seat counts and waiting-list totals.</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<SessionSummaryDto>>> GetAll([FromQuery] string? search, CancellationToken ct)
        => Ok(await service.ListSessionsAsync(search, ct));

    /// <summary>Gets one session, including signups and the current member's status.</summary>
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<SessionDetailDto>> Get(Guid id, CancellationToken ct)
        => Ok(await service.GetSessionAsync(id, CurrentMemberId, ct));

    /// <summary>Creates a session hosted by the signed-in member.</summary>
    [ProducesResponseType(typeof(SessionDetailDto), StatusCodes.Status201Created)]
    [HttpPost]
    public async Task<ActionResult<SessionDetailDto>> Create([FromBody] CreateSessionDto dto, CancellationToken ct)
    {
        var created = await service.CreateSessionAsync(dto, CurrentMemberId, ct);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    /// <summary>Changes session details; only the host may do this.</summary>
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<SessionDetailDto>> Update(Guid id, [FromBody] UpdateSessionDto dto, CancellationToken ct)
        => Ok(await service.UpdateSessionAsync(id, dto, CurrentMemberId, ct));

    /// <summary>Cancels a session; allowed for its host or a committee member.</summary>
    [HttpPost("{id:guid}/cancel")]
    public async Task<ActionResult<SessionDetailDto>> Cancel(Guid id, CancellationToken ct)
        => Ok(await service.CancelSessionAsync(id, CurrentMemberId, ct));

    /// <summary>Transfers hosting to a member with a confirmed seat.</summary>
    [HttpPost("{id:guid}/transfer-host")]
    public async Task<ActionResult<SessionDetailDto>> TransferHost(Guid id, [FromBody] TransferHostDto dto, CancellationToken ct)
        => Ok(await service.TransferHostAsync(id, dto, CurrentMemberId, ct));

    /// <summary>Signs up the current member, or puts them on the waiting list if full.</summary>
    [HttpPost("{id:guid}/signups")]
    public async Task<ActionResult<SessionDetailDto>> SignUp(Guid id, [FromBody] SignUpDto? dto, CancellationToken ct)
        => Ok(await service.SignUpAsync(id, dto ?? new SignUpDto(null), CurrentMemberId, ct));

    /// <summary>Removes the current member's signup and promotes the next waiting member.</summary>
    [HttpDelete("{id:guid}/signups")]
    public async Task<ActionResult<SessionDetailDto>> CancelSignup(Guid id, CancellationToken ct)
        => Ok(await service.CancelSignupAsync(id, CurrentMemberId, ct));
}
