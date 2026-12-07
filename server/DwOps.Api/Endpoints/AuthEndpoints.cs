using System.Security.Claims;
using DwOps.Api.Auth;
using DwOps.Api.Data;
using DwOps.Api.Store;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DwOps.Api.Endpoints;

public sealed record LoginBody(string Login, string Password);

public sealed record PasswordBody(string Password);

/// <summary>Entrar, sair, quem está conectado e definir a senha de um usuário.</summary>
public static class AuthEndpoints
{
    /// <summary>Política do limite de tentativas de entrada (por endereço).</summary>
    public const string LoginLimit = "login";

    public const int MinPassword = 4;
    public const int MaxPassword = 200;

    private static readonly PasswordHasher<Credential> Hasher = new();

    public static string Hash(string password) => Hasher.HashPassword(new Credential(), password);

    public static void MapAuthPublic(this RouteGroupBuilder api)
    {
        api.MapPost("/auth/login", async (LoginBody body, HttpContext http, AppDb db, StoreService store) =>
        {
            var login = StoreService.Normalize(body.Login ?? "");
            var cred = await db.Credentials.AsNoTracking().FirstOrDefaultAsync(c => c.LoginNormalized == login);
            if (cred?.PasswordHash is null || string.IsNullOrEmpty(body.Password))
                return Results.Json(new { error = "invalid" }, statusCode: StatusCodes.Status401Unauthorized);
            var check = Hasher.VerifyHashedPassword(cred, cred.PasswordHash, body.Password);
            if (check == PasswordVerificationResult.Failed)
                return Results.Json(new { error = "invalid" }, statusCode: StatusCodes.Status401Unauthorized);

            var user = await SessionUser.LoadActiveAsync(db, cred.UserId);
            // senha certa, mas desativado: avisa (como a tela já fazia)
            if (user is null) return Results.Json(new { error = "inactive" }, statusCode: StatusCodes.Status403Forbidden);

            if (check == PasswordVerificationResult.SuccessRehashNeeded)
            {
                var tracked = await db.Credentials.FirstAsync(c => c.UserId == cred.UserId);
                tracked.PasswordHash = Hash(body.Password);
                await db.SaveChangesAsync();
            }

            var identity = new ClaimsIdentity([new Claim(SessionUser.UserIdClaim, user.Id)], CookieAuthenticationDefaults.AuthenticationScheme);
            await http.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(identity));
            await store.AuditAsync(user, "sessao", "login");
            return Results.Ok(new { userId = user.Id });
        }).RequireRateLimiting(LoginLimit);

        api.MapPost("/auth/logout", async (HttpContext http, SessionUser session, StoreService store) =>
        {
            var user = await session.GetAsync();
            if (user is not null) await store.AuditAsync(user, "sessao", "logout");
            await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Results.Ok();
        });

        api.MapGet("/health", () => Results.Ok(new { ok = true }));
    }

    public static void MapAuthPrivate(this RouteGroupBuilder api)
    {
        api.MapGet("/auth/me", async (SessionUser session) => Results.Ok(new { userId = (await session.GetAsync())!.Id }));

        // senha nova (cadastro ou "Redefinir senha"): quem pode editar Usuários
        api.MapPost("/users/{id}/password", async (string id, PasswordBody body, AppDb db, SessionUser session) =>
        {
            if (!await session.CanEditAsync("usuarios")) return Results.Json(new { error = "forbidden" }, statusCode: StatusCodes.Status403Forbidden);
            if (body.Password is null || body.Password.Length < MinPassword || body.Password.Length > MaxPassword) return Results.BadRequest();
            var cred = await db.Credentials.FirstOrDefaultAsync(c => c.UserId == id);
            if (cred is null) return Results.NotFound();
            cred.PasswordHash = Hash(body.Password);
            await db.SaveChangesAsync();
            return Results.Ok();
        });
    }
}
