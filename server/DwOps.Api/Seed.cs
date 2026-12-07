using System.Text.Json;
using DwOps.Api.Data;
using DwOps.Api.Endpoints;
using DwOps.Api.Store;
using Microsoft.EntityFrameworkCore;

namespace DwOps.Api;

/// <summary>
/// Primeira vez que o servidor sobe com o banco vazio: cria os usuários de exemplo
/// (os mesmos de src/data/seed-users.ts), todos com a senha inicial da configuração
/// "Seed:InitialPassword". Os outros módulos recebem os dados iniciais do navegador
/// na primeira entrada (POST /api/store/{coleção}/init).
/// </summary>
public static class Seed
{
    private sealed record SeedUser(string Name, string Login, string Role, bool Active, int RecordCount);

    private static readonly SeedUser[] Users =
    [
        new("Administrador", "admin", "admin", true, 0),
        new("Maria Souza", "maria.souza", "tecnico", true, 12),
        new("Carlos Lima", "carlos.lima", "tecnico", true, 0),
        new("Ana Pereira", "ana.pereira", "leitura", false, 0),
    ];

    public static async Task RunAsync(AppDb db, string initialPassword)
    {
        if (await db.Collections.AnyAsync(c => c.Name == Collections.Users)) return;
        var hash = AuthEndpoints.Hash(initialPassword);
        var items = new List<(string, JsonElement, double)>();
        var now = DateTimeOffset.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ");
        foreach (var u in Users)
        {
            var id = Guid.NewGuid().ToString();
            var data = JsonSerializer.SerializeToElement(new
            {
                id,
                name = u.Name,
                login = u.Login,
                role = u.Role,
                active = u.Active,
                recordCount = u.RecordCount,
                createdAt = now,
            });
            items.Add((id, data, 0));
            db.Credentials.Add(new Credential { UserId = id, LoginNormalized = StoreService.Normalize(u.Login), PasswordHash = hash });
        }
        await db.SaveChangesAsync();
        await new StoreService(db).InitAsync(Collections.Users, items, "seed");
    }
}
