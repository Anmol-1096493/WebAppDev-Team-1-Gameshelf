using System.Text;
using GameShelf.Api.Dtos;
using GameShelf.Api.Models;
using GameShelf.Api.Repositories;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace GameShelf.Api.Services;

public sealed class AuthService(IMemberRepository members, ITokenService tokens) : IAuthService
{
    public async Task RegisterAsync(RegisterDto dto, CancellationToken ct)
    {
        var username = dto.UserName.Trim().ToLowerInvariant();
        if (username.Length < 3 || string.IsNullOrWhiteSpace(dto.Name))
            throw new ValidationException("Enter a name and a username of at least 3 characters.");
        if (Encoding.UTF8.GetByteCount(dto.Password) > 72 || dto.Password.Contains('\0'))
            throw new ValidationException("Use a password of at most 72 UTF-8 bytes without null characters.");
        if (await members.GetByUsernameAsync(username, ct) is not null)
            throw new ConflictException("This username is already taken.");

        var member = new Member
        {
            Id = Guid.NewGuid(), Name = dto.Name.Trim(), UserName = username,
            PasswordHash = PasswordHasher.Hash(dto.Password)
        };
        members.Add(member);
        try
        {
            await members.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (ex.InnerException is SqliteException { SqliteExtendedErrorCode: 2067 })
        {
            throw new ConflictException("This username is already taken.");
        }
    }

    public async Task<AuthResponseDto> LoginAsync(LoginDto dto, CancellationToken ct)
    {
        var member = await members.GetByUsernameAsync(dto.UserName.Trim().ToLowerInvariant(), ct);
        if (member is null || !PasswordHasher.Verify(dto.Password, member.PasswordHash))
            throw new UnauthorizedException("Unknown username or wrong password.");

        // Older accounts keep their password. Replace the old hash once it has been verified.
        if (PasswordHasher.NeedsRehash(member.PasswordHash) && Encoding.UTF8.GetByteCount(dto.Password) <= 72 && !dto.Password.Contains('\0'))
        {
            member.PasswordHash = PasswordHasher.Hash(dto.Password);
            await members.SaveChangesAsync(ct);
        }
        return new AuthResponseDto(tokens.CreateToken(member), ToUserDto(member));
    }

    public async Task<UserDto> GetCurrentUserAsync(Guid memberId, CancellationToken ct)
    {
        var member = await members.GetByIdAsync(memberId, ct)
            ?? throw new UnauthorizedException("Not signed in.");
        return ToUserDto(member);
    }

    private static UserDto ToUserDto(Member member)
        => new(member.Id, member.Name, member.UserName,
            member.IsCommittee ? "committee" : "member", member.IsCommittee);
}
