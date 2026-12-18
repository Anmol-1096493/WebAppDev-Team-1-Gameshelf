using GameShelf.Api.Models;

namespace GameShelf.Api.Repositories;

public interface IMemberRepository : IRepository<Member>
{
    Task<Member?> GetByUsernameAsync(string username, CancellationToken ct);
}
