using System.ComponentModel.DataAnnotations;

namespace GameShelf.Api.Dtos;

public sealed record RegisterDto(
    [Required, StringLength(100)] string Name,
    [Required, StringLength(30, MinimumLength = 3)] string UserName,
    [Required, StringLength(100, MinimumLength = 8)] string Password);

public sealed record LoginDto([Required] string UserName, [Required] string Password);

public sealed record UserDto(Guid Id, string Name, string UserName, string Role, bool IsCommittee);

public sealed record AuthResponseDto(string Token, UserDto User);
