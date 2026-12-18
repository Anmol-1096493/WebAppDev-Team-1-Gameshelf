using GameShelf.Api.Data;
using GameShelf.Api.Models;

namespace GameShelf.Api.Repositories;

public sealed class MemberRepository(GameShelfDbContext context) : Repository<Member>(context), IMemberRepository
{
    public async Task<Member?> GetByUsernameAsync(string username, CancellationToken ct)
        => (await FindAsync(member => member.UserName == username, ct)).FirstOrDefault();
}
