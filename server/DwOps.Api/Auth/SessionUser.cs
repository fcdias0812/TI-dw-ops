using System.Security.Claims;
using System.Text.Json.Nodes;
using DwOps.Api.Data;
using DwOps.Api.Store;
using Microsoft.EntityFrameworkCore;

namespace DwOps.Api.Auth;

/// <summary>Quem está conectado (lido do registro do usuário a cada requisição).</summary>
public sealed record CurrentUser(string Id, string Name, string Login, string Role);

/// <summary>
/// Usuário da requisição: o cookie diz o id; o registro diz se ainda existe e está ativo
/// (desativado ou excluído perde o acesso na hora). Também responde as permissões do cargo,
/// com as mesmas regras das telas (src/config/permissions.ts).
/// </summary>
public sealed class SessionUser(IHttpContextAccessor http, AppDb db)
{
    public const string UserIdClaim = "uid";
    public const string AdminCargo = "admin";

    private CurrentUser? _user;
    private bool _loaded;
    private JsonNode? _cargo;
    private bool _cargoLoaded;

    public async Task<CurrentUser?> GetAsync()
    {
        if (_loaded) return _user;
        _loaded = true;
        var id = http.HttpContext?.User.FindFirstValue(UserIdClaim);
        if (string.IsNullOrEmpty(id)) return null;
        _user = await LoadActiveAsync(db, id);
        return _user;
    }

    /// <summary>Usuário ativo pelo id, ou null (não existe, excluído ou desativado).</summary>
    public static async Task<CurrentUser?> LoadActiveAsync(AppDb db, string id)
    {
        var rec = await db.Records.AsNoTracking()
            .FirstOrDefaultAsync(r => r.Collection == Collections.Users && r.Id == id && !r.Deleted);
        if (rec?.Data is null) return null;
        var node = JsonNode.Parse(rec.Data);
        if (node?["active"]?.GetValue<bool>() != true) return null;
        return new CurrentUser(id, (string?)node["name"] ?? "", (string?)node["login"] ?? "", (string?)node["role"] ?? "");
    }

    /// <summary>Nível de acesso no módulo: "none", "view" ou "edit". Administrador = sempre "edit".</summary>
    public async Task<string> AccessOfAsync(string module)
    {
        var user = await GetAsync();
        if (user is null) return "none";
        if (user.Role == AdminCargo) return "edit";
        var cargo = await CargoAsync(user.Role);
        return (string?)cargo?["permissions"]?[module] ?? "none";
    }

    public async Task<bool> CanEditAsync(string module) => await AccessOfAsync(module) == "edit";

    public async Task<bool> CanViewAsync(string module) => await AccessOfAsync(module) != "none";

    /// <summary>Permissão especial do cargo (ex.: "stageControl"). Administrador = sempre.</summary>
    public async Task<bool> CanAsync(string action)
    {
        var user = await GetAsync();
        if (user is null) return false;
        if (user.Role == AdminCargo) return true;
        var cargo = await CargoAsync(user.Role);
        return cargo?["actions"]?[action]?.GetValue<bool>() == true;
    }

    private async Task<JsonNode?> CargoAsync(string role)
    {
        if (_cargoLoaded) return _cargo;
        _cargoLoaded = true;
        var rec = await db.Records.AsNoTracking()
            .FirstOrDefaultAsync(r => r.Collection == Collections.Cargos && r.Id == role && !r.Deleted);
        _cargo = rec?.Data is null ? null : JsonNode.Parse(rec.Data);
        return _cargo;
    }
}
