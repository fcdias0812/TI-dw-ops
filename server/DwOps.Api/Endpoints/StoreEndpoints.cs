using System.Text.Json;
using System.Text.Json.Nodes;
using DwOps.Api.Auth;
using DwOps.Api.Data;
using DwOps.Api.Store;
using Microsoft.EntityFrameworkCore;

namespace DwOps.Api.Endpoints;

public sealed record PutBody(JsonElement Data, int BaseVersion, double? Ord);

public sealed record InitItem(string Id, JsonElement Data, double Ord);

public sealed record AuditBody(string? Id, string Where, string Action, string? Target, JsonElement? Changes);

/// <summary>Registros dos módulos: buscar o que mudou, gravar, excluir, dados iniciais e auditoria.</summary>
public static class StoreEndpoints
{
    public static void MapStore(this RouteGroupBuilder api)
    {
        // tudo o que mudou desde "since" (0 = a lista inteira). A auditoria só vai para quem pode vê-la.
        api.MapGet("/sync", async (long? since, AppDb db, SessionUser session) =>
        {
            var from = since ?? 0;
            var seesAudit = await session.CanViewAsync("auditoria");
            var query = db.Records.AsNoTracking().Where(r => r.Seq > from);
            if (from == 0) query = query.Where(r => !r.Deleted);
            if (!seesAudit) query = query.Where(r => r.Collection != Collections.Audit);
            var rows = await query.OrderBy(r => r.Seq).ToListAsync();
            var top = rows.Count > 0 ? rows[^1].Seq : from;
            if (from == 0)
            {
                // excluídos e auditoria escondida também contam para "até onde já vi"
                top = Math.Max(top, await db.Records.MaxAsync(r => (long?)r.Seq) ?? 0);
            }
            var initialized = await db.Collections.Select(c => c.Name).ToListAsync();
            return Results.Ok(new { seq = top, initialized, records = rows.Select(RecordDto.From) });
        });

        api.MapPut("/store/{collection}/{id}", async (string collection, string id, PutBody body, AppDb db, SessionUser session, StoreService store) =>
        {
            if (!Collections.Known(collection)) return Results.NotFound();
            var user = (await session.GetAsync())!;
            if (!await session.CanEditAsync(Collections.EditModule[collection])) return Forbidden();
            if (body.Data.ValueKind != JsonValueKind.Object) return Results.BadRequest();
            var denied = await GuardAsync(collection, id, body.Data, user, db, session);
            if (denied is not null) return denied;

            var result = await store.PutAsync(collection, id, body.Data, body.BaseVersion, body.Ord, user.Id);
            return result.Status switch
            {
                WriteStatus.Ok => Results.Ok(new { version = result.Record!.Version, seq = result.Record.Seq }),
                WriteStatus.LoginTaken => Results.Conflict(new { error = "loginTaken" }),
                _ => Results.Conflict(new { error = "conflict", current = result.Record is null ? null : RecordDto.From(result.Record) }),
            };
        });

        api.MapDelete("/store/{collection}/{id}", async (string collection, string id, int baseVersion, SessionUser session, StoreService store) =>
        {
            if (!Collections.Known(collection)) return Results.NotFound();
            var user = (await session.GetAsync())!;
            if (!await session.CanEditAsync(Collections.EditModule[collection])) return Forbidden();
            // ninguém exclui o próprio usuário
            if (collection == Collections.Users && id == user.Id) return Forbidden();
            var result = await store.DeleteAsync(collection, id, baseVersion, user.Id);
            return result.Status switch
            {
                WriteStatus.Ok => Results.Ok(new { version = result.Record!.Version, seq = result.Record.Seq }),
                WriteStatus.NotFound => Results.Ok(new { version = 0, seq = 0 }),
                _ => Results.Conflict(new { error = "conflict", current = RecordDto.From(result.Record!) }),
            };
        });

        // dados iniciais de um módulo (ex.: tipos de dispositivo de exemplo), uma única vez
        api.MapPost("/store/{collection}/init", async (string collection, List<InitItem> items, SessionUser session, StoreService store) =>
        {
            if (!Collections.Known(collection) || Collections.ServerSeeded(collection)) return Results.NotFound();
            var user = (await session.GetAsync())!;
            var done = await store.InitAsync(collection, items.Select(i => (i.Id, i.Data, i.Ord)).ToList(), user.Id);
            return done ? Results.Ok() : Results.Conflict(new { error = "initialized" });
        });

        // auditoria: a hora e quem fez vêm do servidor, nunca do navegador
        api.MapPost("/audit", async (AuditBody body, SessionUser session, StoreService store) =>
        {
            if (string.IsNullOrWhiteSpace(body.Where) || string.IsNullOrWhiteSpace(body.Action) || body.Where.Length > 64 || body.Action.Length > 64)
                return Results.BadRequest();
            var user = (await session.GetAsync())!;
            var changes = body.Changes is { ValueKind: JsonValueKind.Array } c ? JsonNode.Parse(c.GetRawText())!.AsArray() : [];
            var id = Guid.TryParse(body.Id, out _) ? body.Id : null;
            var rec = await store.AuditAsync(user, body.Where, body.Action, body.Target, changes, id);
            return Results.Ok(RecordDto.From(rec));
        });
    }

    private static IResult Forbidden() => Results.Json(new { error = "forbidden" }, statusCode: StatusCodes.Status403Forbidden);

    /// <summary>
    /// Regras que as telas já seguem, conferidas de novo aqui: ninguém muda o próprio cargo nem se
    /// desativa; ninguém muda as permissões do próprio cargo; as do Administrador nunca mudam;
    /// dar saída de um item do Estoque precisa da permissão especial "Dar saída do estoque".
    /// </summary>
    private static async Task<IResult?> GuardAsync(string collection, string id, JsonElement data, CurrentUser user, AppDb db, SessionUser session)
    {
        var next = JsonNode.Parse(data.GetRawText())!;
        if (collection == Collections.StockItems && (string?)next["status"] == "saiu")
        {
            var stored = await db.Records.AsNoTracking().FirstOrDefaultAsync(r => r.Collection == collection && r.Id == id && !r.Deleted);
            var wasOut = stored?.Data is not null && (string?)JsonNode.Parse(stored.Data)!["status"] == "saiu";
            if (!wasOut && !await session.CanAsync(Collections.StockExitAction)) return Forbidden();
        }
        if (collection == Collections.Users && id == user.Id)
        {
            if ((string?)next["role"] != user.Role || next["active"]?.GetValue<bool>() != true) return Forbidden();
        }
        if (collection == Collections.Cargos && (id == user.Role || id == SessionUser.AdminCargo))
        {
            var rec = await db.Records.AsNoTracking().FirstOrDefaultAsync(r => r.Collection == collection && r.Id == id && !r.Deleted);
            if (rec?.Data is not null)
            {
                var stored = JsonNode.Parse(rec.Data)!;
                if (!JsonNode.DeepEquals(stored["permissions"], next["permissions"]) || !SameActions(stored["actions"], next["actions"]))
                    return Forbidden();
            }
        }
        return null;
    }

    /// <summary>Permissões especiais iguais (ausente = desligada).</summary>
    private static bool SameActions(JsonNode? a, JsonNode? b)
    {
        static HashSet<string> On(JsonNode? n) =>
            n is JsonObject o ? o.Where(kv => kv.Value?.GetValue<bool>() == true).Select(kv => kv.Key).ToHashSet() : [];
        return On(a).SetEquals(On(b));
    }
}
