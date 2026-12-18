using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using GameShelf.Api.Models;
using Microsoft.IdentityModel.Tokens;

namespace GameShelf.Api.Services;

public sealed class TokenService(IConfiguration configuration) : ITokenService
{
    public string CreateToken(Member member)
    {
        var key = configuration["Jwt:Key"]
            ?? throw new InvalidOperationException("Missing configuration value Jwt:Key");
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, member.Id.ToString()),
            new(JwtRegisteredClaimNames.UniqueName, member.UserName),
            new("role", member.IsCommittee ? "committee" : "member")
        };
        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)), SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: configuration["Jwt:Issuer"],
            audience: configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(configuration.GetValue<int>("Jwt:ExpiryMinutes")),
            signingCredentials: credentials);
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
