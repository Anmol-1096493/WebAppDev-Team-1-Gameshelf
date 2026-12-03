using GameShelf.Api.Dtos;

namespace GameShelf.Api.Services;

/// <summary>De sessiebewerkingen die controllers kunnen aanroepen.</summary>
public interface ISessionService
{
    Task<IReadOnlyList<MemberDto>> ListMembersAsync(CancellationToken ct);
    Task<IReadOnlyList<GameDto>> ListGamesAsync(CancellationToken ct);
    Task<IReadOnlyList<SessionSummaryDto>> ListSessionsAsync(string? search, CancellationToken ct);
    Task<SessionDetailDto> GetSessionAsync(Guid id, Guid currentMemberId, CancellationToken ct);
    Task<SessionDetailDto> CreateSessionAsync(CreateSessionDto dto, Guid hostId, CancellationToken ct);
    Task<SessionDetailDto> UpdateSessionAsync(Guid id, UpdateSessionDto dto, Guid actorId, CancellationToken ct);
    Task<SessionDetailDto> CancelSessionAsync(Guid id, Guid actorId, CancellationToken ct);
    Task<SessionDetailDto> TransferHostAsync(Guid id, TransferHostDto dto, Guid actorId, CancellationToken ct);
    Task<SessionDetailDto> SignUpAsync(Guid sessionId, SignUpDto dto, Guid memberId, CancellationToken ct);
    Task<SessionDetailDto> CancelSignupAsync(Guid sessionId, Guid memberId, CancellationToken ct);
}
