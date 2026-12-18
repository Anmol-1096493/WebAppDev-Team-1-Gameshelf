using GameShelf.Api.Repositories;
using GameShelf.Api.Dtos;
using GameShelf.Api.Models;

namespace GameShelf.Api.Services;

/// <summary>
/// Session and signup logic. Enforces the case's business rules: confirmed and
/// waiting seats, waiting-list ordering, capacity reshuffles, host transfer and
/// cancellation permissions. Database access goes through repositories.
/// </summary>
public sealed class SessionService : ISessionService
{
    private readonly ISessionRepository _sessions;
    private readonly IRepository<Member> _members;
    private readonly IRepository<Game> _games;
    private readonly IRepository<Signup> _signups;
    private readonly ILogger<SessionService> _logger;

    public SessionService(ISessionRepository sessions, IRepository<Member> members,
        IRepository<Game> games, IRepository<Signup> signups, ILogger<SessionService> logger)
    {
        _sessions = sessions;
        _members = members;
        _games = games;
        _signups = signups;
        _logger = logger;
    }

    // Gedeelde keuzelijsten voor sessies; ook deze gegevens lopen via repositories.
    public async Task<IReadOnlyList<MemberDto>> ListMembersAsync(CancellationToken ct)
        => (await _members.GetAllAsync(ct)).OrderBy(member => member.Name)
            .Select(member => new MemberDto(member.Id, member.Name, member.IsCommittee)).ToList();

    public async Task<IReadOnlyList<GameDto>> ListGamesAsync(CancellationToken ct)
        => (await _games.GetAllAsync(ct)).OrderBy(game => game.Title)
            .Select(game => new GameDto(game.Id, game.Title, game.MinPlayers, game.MaxPlayers,
                game.Publisher, game.ReleaseYear, game.Category, game.PlayingTimeMinutes,
                game.Language, game.Edition, game.ImageUrl)).ToList();

    public async Task<IReadOnlyList<SessionSummaryDto>> ListSessionsAsync(string? search, CancellationToken ct)
    {
        // De service kiest de bewerking; FindAsync voert de filtering in SQLite uit.
        var term = search?.Trim().ToLowerInvariant();
        var sessions = string.IsNullOrEmpty(term)
            ? await _sessions.GetAllAsync(ct)
            : await _sessions.FindAsync(session => session.Title.ToLower().Contains(term), ct);

        // SQLite ondersteunt het sorteren van DateTimeOffset niet; sorteer de resultaten lokaal.
        return sessions.OrderByDescending(session => session.StartAt)
            .Select(session => new SessionSummaryDto(
                session.Id, session.HostId, session.Host.Name, session.Title, session.StartAt,
                session.Place, session.Capacity, session.IsCancelled,
                session.Signups.Count(signup => signup.Status == SignupStatus.Confirmed),
                session.Signups.Count(signup => signup.Status == SignupStatus.Waiting)))
            .ToList();
    }

    public async Task<SessionDetailDto> GetSessionAsync(Guid id, Guid currentMemberId, CancellationToken ct)
    {
        var session = await RequireSessionAsync(id, ct);
        return ToDetail(session, currentMemberId);
    }

    public async Task<SessionDetailDto> CreateSessionAsync(CreateSessionDto dto, Guid hostId, CancellationToken ct)
    {
        // Controleert in de database of de host een bestaand lid is.
        var host = await _members.GetByIdAsync(hostId, ct)
            ?? throw new ForbiddenException("Only members can host a session.");
        if (string.IsNullOrWhiteSpace(dto.Title)) throw new ValidationException("A title is required.");
        if (string.IsNullOrWhiteSpace(dto.Place)) throw new ValidationException("A place is required.");
        if (dto.Capacity < 1) throw new ValidationException("Capacity must be at least one seat.");

        var session = new Session
        {
            Id = Guid.NewGuid(),
            HostId = hostId,
            Host = host,
            Title = dto.Title.Trim(),
            StartAt = dto.StartAt,
            Place = dto.Place.Trim(),
            Capacity = dto.Capacity,
        };
        _sessions.Add(session);
        // Schrijft de nieuwe sessie naar de database.
        await _sessions.SaveChangesAsync(ct);
        _logger.LogInformation("Session {SessionId} created by {HostId}", session.Id, hostId);
        return ToDetail(session, hostId);
    }

    public async Task<SessionDetailDto> UpdateSessionAsync(Guid id, UpdateSessionDto dto, Guid actorId, CancellationToken ct)
    {
        var session = await RequireSessionAsync(id, ct);
        AssertNotCancelled(session);
        if (session.HostId != actorId) throw new ForbiddenException("Only the host can change a session.");

        if (dto.Title is not null)
        {
            if (string.IsNullOrWhiteSpace(dto.Title)) throw new ValidationException("A title cannot be empty.");
            session.Title = dto.Title.Trim();
        }
        if (dto.StartAt is not null) session.StartAt = dto.StartAt.Value;
        if (dto.Place is not null)
        {
            if (string.IsNullOrWhiteSpace(dto.Place)) throw new ValidationException("A place cannot be empty.");
            session.Place = dto.Place.Trim();
        }
        if (dto.Capacity is not null)
        {
            if (dto.Capacity.Value < 1) throw new ValidationException("Capacity must be at least one seat.");
            session.Capacity = dto.Capacity.Value;
            ReconcileSeats(session);
        }

        // Slaat gewijzigde sessiegegevens en eventuele wijzigingen in de zitplaatsen op.
        await _sessions.SaveChangesAsync(ct);
        return ToDetail(session, actorId);
    }

    public async Task<SessionDetailDto> CancelSessionAsync(Guid id, Guid actorId, CancellationToken ct)
    {
        var session = await RequireSessionAsync(id, ct);
        // Haalt het uitvoerende lid op om diens commissierechten te controleren.
        var actor = await _members.GetByIdAsync(actorId, ct)
            ?? throw new ForbiddenException("Unknown member.");
        if (session.HostId != actorId && !actor.IsCommittee)
            throw new ForbiddenException("Only the host or the committee can cancel a session.");
        session.IsCancelled = true;
        // Slaat de annulering op; de sessie blijft in de database bestaan.
        await _sessions.SaveChangesAsync(ct);
        _logger.LogInformation("Session {SessionId} cancelled by {ActorId}", session.Id, actorId);
        return ToDetail(session, actorId);
    }

    public async Task<SessionDetailDto> TransferHostAsync(Guid id, TransferHostDto dto, Guid actorId, CancellationToken ct)
    {
        var session = await RequireSessionAsync(id, ct);
        AssertNotCancelled(session);
        if (session.HostId != actorId) throw new ForbiddenException("Only the host can hand over hosting.");
        if (dto.NewHostId == actorId) throw new ValidationException("The host is already hosting this session.");
        // Zoekt de nieuwe host in de al opgehaalde aanmeldingen, zonder nieuwe databasequery.
        var newHostSignup = session.Signups.FirstOrDefault(s => s.MemberId == dto.NewHostId);
        if (newHostSignup is null || newHostSignup.Status != SignupStatus.Confirmed)
            throw new ValidationException("Hosting can only be handed over to a member with a confirmed seat.");

        session.HostId = dto.NewHostId;
        session.Host = newHostSignup.Member;
        // Slaat de nieuwe host van de sessie op.
        await _sessions.SaveChangesAsync(ct);
        _logger.LogInformation("Session {SessionId} host transferred to {NewHostId}", session.Id, dto.NewHostId);
        return ToDetail(session, actorId);
    }

    // Aanmelden: controleer de aanvraag, kies een status en sla de inschrijving op.
    // memberId is door de controller uit de identiteit van het ingelogde lid gehaald.
    public async Task<SessionDetailDto> SignUpAsync(Guid sessionId, SignUpDto dto, Guid memberId, CancellationToken ct)
    {
        var session = await RequireSessionAsync(sessionId, ct);
        // Een geannuleerde sessie accepteert geen nieuwe deelnemers.
        AssertNotCancelled(session);
        // Controleert in de database of het aangemelde lid bestaat.
        var member = await _members.GetByIdAsync(memberId, ct)
            ?? throw new ForbiddenException("Only members can sign up.");
        // Controleert de al opgehaalde aanmeldingen op een dubbele inschrijving.
        if (session.Signups.Any(s => s.MemberId == memberId))
            throw new ConflictException("This member is already signed up for the session.");
        // Controleert in de database of het gekozen spel in de catalogus staat.
        Game? game = null;
        if (dto.GameId is Guid gameId)
            game = await _games.GetByIdAsync(gameId, ct)
                ?? throw new ValidationException("The brought game is not in the catalogue.");

        // Telt lokaal de bevestigde aanmeldingen om te bepalen of er een plek vrij is.
        var confirmedCount = session.Signups.Count(s => s.Status == SignupStatus.Confirmed);
        // Vrije plaats = Confirmed; volle tafel = Waiting. De frontend beslist dit niet zelf.
        var status = confirmedCount < session.Capacity ? SignupStatus.Confirmed : SignupStatus.Waiting;

        // De repository markeert dit object als een nieuwe rij voor Entity Framework.
        // CreatedAt bewaart de aanmeldtijd voor de volgorde op de wachtlijst.
        _signups.Add(new Signup
        {
            Id = Guid.NewGuid(),
            SessionId = session.Id,
            MemberId = memberId,
            Member = member,
            Status = status,
            CreatedAt = DateTimeOffset.UtcNow,
            GameId = dto.GameId,
            Game = game,
        });
        // SaveChangesAsync voert de INSERT uit in SQLite; Add alleen slaat nog niets op.
        await _sessions.SaveChangesAsync(ct);
        // Stuur de bijgewerkte gegevens terug zodat de frontend direct kan verversen.
        return ToDetail(session, memberId);
    }

    public async Task<SessionDetailDto> CancelSignupAsync(Guid sessionId, Guid memberId, CancellationToken ct)
    {
        var session = await RequireSessionAsync(sessionId, ct);
        // Zoekt de eigen aanmelding in de al opgehaalde deelnemerslijst.
        var signup = session.Signups.FirstOrDefault(s => s.MemberId == memberId)
            ?? throw new NotFoundException("This member is not signed up for the session.");

        session.Signups.Remove(signup);
        _signups.Delete(signup);
        // Alleen een bevestigde aanmelding maakt bij afmelden een zitplaats vrij.
        if (signup.Status == SignupStatus.Confirmed) PromoteEarliestWaiting(session);
        // Verwijdert de aanmelding uit de database en slaat een eventuele promotie op.
        await _sessions.SaveChangesAsync(ct);
        return ToDetail(session, memberId);
    }

    /// <summary>
    /// When the host lowers the capacity below the number of confirmed seats,
    /// the most recently confirmed signups return to the waiting list first.
    /// </summary>
    private static void ReconcileSeats(Session session)
    {
        // Selecteert lokaal bevestigde deelnemers, met de nieuwste aanmelding eerst.
        var confirmed = session.Signups
            .Where(s => s.Status == SignupStatus.Confirmed)
            .OrderByDescending(s => s.CreatedAt)
            .ToList();

        while (confirmed.Count > session.Capacity)
        {
            var demoted = confirmed[0];
            demoted.Status = SignupStatus.Waiting;
            confirmed.RemoveAt(0);
        }

        PromoteEarliestWaiting(session);
    }

    /// <summary>A freed seat goes to the earliest waiting signup.</summary>
    private static void PromoteEarliestWaiting(Session session)
    {
        while (true)
        {
            // Telt lokaal de bezette plekken; dit voert geen databasequery uit.
            var confirmedCount = session.Signups.Count(s => s.Status == SignupStatus.Confirmed);
            if (confirmedCount >= session.Capacity) return;

            // Zoekt lokaal de deelnemer die het langst op de wachtlijst staat.
            var next = session.Signups
                .Where(s => s.Status == SignupStatus.Waiting)
                .OrderBy(s => s.CreatedAt)
                .FirstOrDefault();
            if (next is null) return;
            // De statuswijziging wordt opgeslagen door SaveChangesAsync in de aanroepende methode.
            next.Status = SignupStatus.Confirmed;
        }
    }

    private async Task<Session> RequireSessionAsync(Guid id, CancellationToken ct)
    {
        return await _sessions.GetByIdAsync(id, ct)
            ?? throw new NotFoundException("Session not found.");
    }

    private static void AssertNotCancelled(Session session)
    {
        if (session.IsCancelled) throw new ConflictException("This session has been cancelled.");
    }

    private static SessionDetailDto ToDetail(Session s, Guid currentMemberId)
    {
        // Relaties zijn door de repository opgehaald; DTO-mapping doet geen databasequery.
        var hostName = s.Host.Name;
        // Bepaalt lokaal het aantal bevestigde deelnemers en de eigen aanmelding.
        var confirmedCount = s.Signups.Count(x => x.Status == SignupStatus.Confirmed);
        var own = s.Signups.FirstOrDefault(x => x.MemberId == currentMemberId);

        var signups = new List<SignupDto>();
        // Sorteert de al opgehaalde aanmeldingen op status en aanmeldtijd.
        foreach (var x in s.Signups.OrderBy(x => x.Status).ThenBy(x => x.CreatedAt))
        {
            // Gebruik het reeds opgehaalde lid, zonder een extra query per deelnemer.
            var memberName = x.Member.Name;
            GameDto? brought = null;
            if (x.GameId is not null && x.Game is not null)
                brought = new GameDto(x.Game.Id, x.Game.Title, x.Game.MinPlayers, x.Game.MaxPlayers);
            var fits = brought is null || brought.MinPlayers <= confirmedCount;
            signups.Add(new SignupDto(x.Id, x.MemberId, memberName, x.Status, x.CreatedAt, brought, fits));
        }

        return new SessionDetailDto(
            s.Id, s.HostId, hostName, s.Title, s.StartAt, s.Place, s.Capacity, s.IsCancelled,
            confirmedCount,
            own is not null, own?.Status,
            signups);
    }
}
