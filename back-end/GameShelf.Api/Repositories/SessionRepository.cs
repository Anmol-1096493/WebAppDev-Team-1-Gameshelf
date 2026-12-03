using GameShelf.Api.Data;
using GameShelf.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GameShelf.Api.Repositories;

public sealed class SessionRepository(GameShelfDbContext context)
    : Repository<Session>(context), ISessionRepository
{
    // Haal deelnemers, meegenomen spellen en host samen op; de service maakt er DTO's van.
    protected override IQueryable<Session> Query => base.Query
        .Include(session => session.Host)
        .Include(session => session.Signups).ThenInclude(signup => signup.Member)
        .Include(session => session.Signups).ThenInclude(signup => signup.Game);
}
