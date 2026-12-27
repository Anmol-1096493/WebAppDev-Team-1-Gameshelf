using GameShelf.Api;
using GameShelf.Api.Data;
using GameShelf.Api.Repositories; 
using GameShelf.Api.Services;
using GameShelf.Api.Swagger;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi;


var initializeOnly = args.Contains("--initialize-database");
var builder = WebApplication.CreateBuilder(args.Where(arg => arg != "--initialize-database").ToArray());

builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "GameShelf API",
        Version = "v1",
        Description = "Authentication and game session endpoints for GameShelf."
    });
    options.IncludeXmlComments(Path.Combine(AppContext.BaseDirectory, "GameShelf.Api.xml"));
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        Description = "Enter the token returned by POST /api/auth/login."
    });
    options.OperationFilter<BearerSecurityOperationFilter>();
});

// Keep the database location stable for development and published builds.
var dbPath = Path.Combine(builder.Environment.ContentRootPath, "gameshelf.db");
var connectionString = builder.Configuration.GetConnectionString("GameShelf")
    ?? new Microsoft.Data.Sqlite.SqliteConnectionStringBuilder { DataSource = dbPath }.ToString();
builder.Services.AddDbContext<GameShelfDbContext>(o => o.UseSqlite(connectionString));

// Register the generic repository for database operations.
builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));

// Controllers vragen de service-interface; de service gebruikt repositories.
builder.Services.AddScoped<ISessionRepository, SessionRepository>();
builder.Services.AddScoped<ISessionService, SessionService>();

// Register the service that handles shelves.
builder.Services.AddScoped<ShelfService>();

// Register the service that handles collection records.
builder.Services.AddScoped<CollectionService>();

builder.Services.AddScoped<IMemberRepository, MemberRepository>();
builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();

// ASP.NET validates JWT signatures, expiration and the intended issuer/audience.
var jwtKey = builder.Configuration["Jwt:Key"];
if (!initializeOnly && (jwtKey is null || Encoding.UTF8.GetByteCount(jwtKey) < 32))
    throw new InvalidOperationException("Configure Jwt:Key with at least 32 bytes.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey ?? Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)))),
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"],
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };
    });
builder.Services.AddAuthorization();

// The React dev server runs on a different port; allow it.
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.WithOrigins("http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173")
              .AllowAnyHeader()
              .AllowAnyMethod());
});

var app = builder.Build();

// Catch exceptions from the entire request pipeline and return safe problem details.
app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

// Seed / create the SQLite database on startup.
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<GameShelfDbContext>();
    await DbInitializer.SeedAsync(db);
}

// Creates/upgrades a database without starting HTTP (also used to create demo exports).
if (initializeOnly) return;

// Lightweight health check for local development.
app.MapGet("/health", () => Results.Ok(new { status = "ok" }))
    .WithName("Health")
    .WithSummary("Checks whether the API is running.");

// Map authentication, session, member and game controllers.
app.MapControllers();

app.Run();
