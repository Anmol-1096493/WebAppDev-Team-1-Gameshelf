using GameShelf.Api.Models;

namespace GameShelf.Api.Services;

public interface ITokenService
{
    string CreateToken(Member member);
}
