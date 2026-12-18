using GameShelf.Api.Dtos;
using GameShelf.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GameShelf.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(IAuthService auth) : AuthenticatedController
{
    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto, CancellationToken ct)
    {
        try
        {
            await auth.RegisterAsync(dto, ct);
            return NoContent();
        }
        catch (ConflictException ex) { return Conflict(new { error = ex.Message }); }
        catch (ValidationException ex) { return BadRequest(new { error = ex.Message }); }
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginDto dto, CancellationToken ct)
    {
        try { return Ok(await auth.LoginAsync(dto, ct)); }
        catch (UnauthorizedException ex) { return Unauthorized(new { error = ex.Message }); }
    }

    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me(CancellationToken ct)
    {
        try { return Ok(await auth.GetCurrentUserAsync(CurrentMemberId, ct)); }
        catch (UnauthorizedException ex) { return Unauthorized(new { error = ex.Message }); }
    }
}
