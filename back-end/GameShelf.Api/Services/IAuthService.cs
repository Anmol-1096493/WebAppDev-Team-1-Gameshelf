using GameShelf.Api.Dtos;

namespace GameShelf.Api.Services;

public interface IAuthService
{
    Task RegisterAsync(RegisterDto dto, CancellationToken ct);
    Task<AuthResponseDto> LoginAsync(LoginDto dto, CancellationToken ct);
    Task<UserDto> GetCurrentUserAsync(Guid memberId, CancellationToken ct);
}
