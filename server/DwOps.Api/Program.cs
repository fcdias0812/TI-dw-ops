using System.Threading.RateLimiting;
using DwOps.Api;
using DwOps.Api.Auth;
using DwOps.Api.Data;
using DwOps.Api.Endpoints;
using DwOps.Api.Store;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
// senha do banco fica fora do Git: segredos do usuário (desenvolvimento) ou variável de ambiente
// ConnectionStrings__Default (servidor da empresa)
builder.Configuration.AddUserSecrets<Program>(optional: true);

// testes automatizados usam outro banco (ConnectionStrings:Test), que eles apagam e recriam
var connectionName = builder.Environment.IsEnvironment("Testing") ? "Test" : "Default";
var connection = builder.Configuration.GetConnectionString(connectionName)
    ?? throw new InvalidOperationException($"Falta a conexão do banco (ConnectionStrings:{connectionName}).");
builder.Services.AddDbContext<AppDb>(o => o.UseNpgsql(connection));
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<SessionUser>();
builder.Services.AddScoped<StoreService>();

builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.Cookie.Name = "dwops.auth";
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Strict;
        o.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        o.ExpireTimeSpan = TimeSpan.FromHours(12);
        o.SlidingExpiration = true;
        // API: sem redirecionar para página de login, só o código
        o.Events.OnRedirectToLogin = ctx => { ctx.Response.StatusCode = StatusCodes.Status401Unauthorized; return Task.CompletedTask; };
        o.Events.OnRedirectToAccessDenied = ctx => { ctx.Response.StatusCode = StatusCodes.Status403Forbidden; return Task.CompletedTask; };
    });
builder.Services.AddAuthorization();

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy(AuthEndpoints.LoginLimit, ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "?",
        _ => new FixedWindowRateLimiterOptions
        {
            // tentativas de entrada por minuto, por endereço (padrão 10)
            PermitLimit = ctx.RequestServices.GetRequiredService<IConfiguration>().GetValue("Security:LoginPerMinute", 10),
            Window = TimeSpan.FromMinutes(1),
        }));
});

// arquivos até 50 MB: o limite vale tanto rodando direto (Kestrel) quanto dentro do IIS no servidor da
// empresa (no IIS também há o limite do próprio IIS, no web.config)
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = FileEndpoints.MaxBytes + 1024 * 1024);
builder.Services.Configure<IISServerOptions>(o => o.MaxRequestBodySize = FileEndpoints.MaxBytes + 1024 * 1024);

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    await db.Database.MigrateAsync();
    await Seed.RunAsync(db, app.Configuration["Seed:InitialPassword"] ?? throw new InvalidOperationException("Falta Seed:InitialPassword."));
}

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

var api = app.MapGroup("/api");
api.MapAuthPublic();

// daqui para baixo, só conectado (e com o usuário ainda ativo)
var secured = api.MapGroup("").AddEndpointFilter(async (ctx, next) =>
{
    var session = ctx.HttpContext.RequestServices.GetRequiredService<SessionUser>();
    if (await session.GetAsync() is null)
    {
        await ctx.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Results.Json(new { error = "unauthorized" }, statusCode: StatusCodes.Status401Unauthorized);
    }
    return await next(ctx);
});
secured.MapAuthPrivate();
secured.MapStore();
secured.MapFiles();

api.MapFallback(() => Results.NotFound());

// produção: o servidor também entrega as telas (o "npm run build" copiado para wwwroot)
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapFallbackToFile("index.html");

app.Run();

public partial class Program;
