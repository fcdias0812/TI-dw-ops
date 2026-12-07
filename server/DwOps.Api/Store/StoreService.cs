using System.Text.Json;
using System.Text.Json.Nodes;
using DwOps.Api.Auth;
using DwOps.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace DwOps.Api.Store;

public enum WriteStatus
{
    Ok,
    /// <summary>Outra pessoa alterou antes (a versão não bate).</summary>
    Conflict,
    /// <summary>Login já usado por outro usuário.</summary>
    LoginTaken,
    NotFound,
}

public sealed record WriteResult(WriteStatus Status, StoreRecord? Record);

/// <summary>
/// Gravação dos registros. Uma gravação por vez (trava do PostgreSQL dentro da transação):
/// assim a sequência global sobe na mesma ordem em que as gravações ficam valendo, e quem
/// busca "o que mudou desde N" nunca pula nada.
/// </summary>
public sealed class StoreService(AppDb db)
{
    private const long WriteLock = 4242;

    public async Task<WriteResult> PutAsync(string collection, string id, JsonElement data, int baseVersion, double? ord, string by)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        await LockAsync();
        var rec = await db.Records.FirstOrDefaultAsync(r => r.Collection == collection && r.Id == id);
        var current = rec is null || rec.Deleted ? 0 : rec.Version;
        if (current != baseVersion) return new(WriteStatus.Conflict, rec);

        if (collection == Collections.Users)
        {
            var login = Normalize((string?)JsonNode.Parse(data.GetRawText())?["login"] ?? "");
            if (await db.Credentials.AnyAsync(c => c.LoginNormalized == login && c.UserId != id)) return new(WriteStatus.LoginTaken, rec);
            var cred = await db.Credentials.FirstOrDefaultAsync(c => c.UserId == id);
            if (cred is null) db.Credentials.Add(new Credential { UserId = id, LoginNormalized = login });
            else cred.LoginNormalized = login;
        }

        var seq = await NextSeqAsync();
        if (rec is null)
        {
            rec = new StoreRecord { Collection = collection, Id = id, CreatedSeq = seq };
            db.Records.Add(rec);
        }
        else if (rec.Deleted)
        {
            rec.CreatedSeq = seq;
        }
        rec.Data = data.GetRawText();
        rec.Version = current + 1;
        rec.Seq = seq;
        rec.Deleted = false;
        if (ord is not null) rec.Ord = ord.Value;
        rec.UpdatedAt = DateTimeOffset.UtcNow;
        rec.UpdatedBy = by;
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return new(WriteStatus.Ok, rec);
    }

    public async Task<WriteResult> DeleteAsync(string collection, string id, int baseVersion, string by)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        await LockAsync();
        var rec = await db.Records.FirstOrDefaultAsync(r => r.Collection == collection && r.Id == id);
        if (rec is null || rec.Deleted) return new(WriteStatus.NotFound, rec);
        if (rec.Version != baseVersion) return new(WriteStatus.Conflict, rec);
        rec.Seq = await NextSeqAsync();
        rec.Deleted = true;
        rec.Data = null;
        rec.Version += 1;
        rec.UpdatedAt = DateTimeOffset.UtcNow;
        rec.UpdatedBy = by;
        if (collection == Collections.Users)
        {
            var cred = await db.Credentials.FirstOrDefaultAsync(c => c.UserId == id);
            if (cred is not null) db.Credentials.Remove(cred);
        }
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return new(WriteStatus.Ok, rec);
    }

    /// <summary>Dados iniciais de uma coleção, uma única vez. false = já tinha recebido.</summary>
    public async Task<bool> InitAsync(string collection, IReadOnlyList<(string Id, JsonElement Data, double Ord)> items, string by)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        await LockAsync();
        if (await db.Collections.AnyAsync(c => c.Name == collection)) return false;
        db.Collections.Add(new CollectionMeta { Name = collection, InitializedAt = DateTimeOffset.UtcNow });
        foreach (var (id, data, ord) in items)
        {
            if (await db.Records.AnyAsync(r => r.Collection == collection && r.Id == id)) continue;
            var seq = await NextSeqAsync();
            db.Records.Add(new StoreRecord
            {
                Collection = collection,
                Id = id,
                Data = data.GetRawText(),
                Version = 1,
                Seq = seq,
                CreatedSeq = seq,
                Ord = ord,
                UpdatedAt = DateTimeOffset.UtcNow,
                UpdatedBy = by,
            });
        }
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return true;
    }

    /// <summary>Registro novo da auditoria (só inclui; nunca altera nem apaga).</summary>
    public async Task<StoreRecord> AppendAuditAsync(JsonObject entry, string by)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        await LockAsync();
        var id = (string?)entry["id"] ?? Guid.NewGuid().ToString();
        if (await db.Records.AnyAsync(r => r.Collection == Collections.Audit && r.Id == id))
        {
            id = Guid.NewGuid().ToString();
            entry["id"] = id;
        }
        var seq = await NextSeqAsync();
        var rec = new StoreRecord
        {
            Collection = Collections.Audit,
            Id = id,
            Data = entry.ToJsonString(),
            Version = 1,
            Seq = seq,
            CreatedSeq = seq,
            UpdatedAt = DateTimeOffset.UtcNow,
            UpdatedBy = by,
        };
        db.Records.Add(rec);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return rec;
    }

    /// <summary>Monta e grava um registro da auditoria com a hora do servidor e quem fez.</summary>
    public Task<StoreRecord> AuditAsync(CurrentUser actor, string where, string action, string? target = null, JsonArray? changes = null, string? id = null)
    {
        var entry = new JsonObject
        {
            ["id"] = id ?? Guid.NewGuid().ToString(),
            ["at"] = DateTimeOffset.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ"),
            ["actorId"] = actor.Id,
            ["actorName"] = actor.Name,
            ["actorLogin"] = actor.Login,
            ["where"] = where,
            ["action"] = action,
            ["changes"] = changes ?? [],
        };
        if (target is not null) entry["target"] = target;
        return AppendAuditAsync(entry, actor.Id);
    }

    public static string Normalize(string login) => login.Trim().ToLowerInvariant();

    private Task LockAsync() => db.Database.ExecuteSqlRawAsync($"SELECT pg_advisory_xact_lock({WriteLock})");

    private Task<long> NextSeqAsync() =>
        db.Database.SqlQueryRaw<long>($"SELECT nextval('{AppDb.SeqName}') AS \"Value\"").SingleAsync();
}
