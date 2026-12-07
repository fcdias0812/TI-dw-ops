using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace DwOps.Api.Tests;

/// <summary>Regras do servidor: entrada, versões, permissões dos cargos, auditoria, sincronização e arquivos.</summary>
public sealed class ApiTests(ApiFactory api) : IClassFixture<ApiFactory>
{
    private static readonly object TecnicoComLotes = new
    {
        id = "tecnico",
        name = (string?)null,
        builtin = "tecnico",
        permissions = new { lotes = "edit", guiaVisual = "view" },
        actions = new { },
        createdAt = "2026-12-07T00:00:00.000Z",
    };

    private async Task EnsureCargosAsync()
    {
        var admin = await api.LoginAsync("admin");
        var items = new[]
        {
            new { id = "admin", data = (object)new { id = "admin", name = (string?)null, builtin = "admin", permissions = new { }, createdAt = "2026-12-07T00:00:00.000Z" }, ord = 0.0 },
            new { id = "tecnico", data = (object)new { id = "tecnico", name = (string?)null, builtin = "tecnico", permissions = new { guiaVisual = "view" }, createdAt = "2026-12-07T00:00:00.000Z" }, ord = 1.0 },
        };
        var res = await admin.PostAsJsonAsync("/api/store/cargos/init", items);
        Assert.True(res.StatusCode is HttpStatusCode.OK or HttpStatusCode.Conflict);
    }

    private static async Task<JsonElement> SyncAsync(HttpClient client, long since = 0)
    {
        var res = await client.GetAsync($"/api/sync?since={since}");
        res.EnsureSuccessStatusCode();
        return await res.Content.ReadFromJsonAsync<JsonElement>();
    }

    private static IEnumerable<JsonElement> Records(JsonElement sync, string collection) =>
        sync.GetProperty("records").EnumerateArray().Where(r => r.GetProperty("c").GetString() == collection);

    private static async Task<int> PutAsync(HttpClient client, string collection, string id, object data, int baseVersion, HttpStatusCode expected = HttpStatusCode.OK)
    {
        var res = await client.PutAsJsonAsync($"/api/store/{collection}/{id}", new { data, baseVersion });
        Assert.Equal(expected, res.StatusCode);
        if (expected != HttpStatusCode.OK) return 0;
        return (await res.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("version").GetInt32();
    }

    [Fact]
    public async Task Sem_entrar_nao_ve_nada()
    {
        var client = api.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/sync")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task Entrada_confere_senha_e_usuario_desativado()
    {
        var client = api.CreateClient();
        var wrong = await client.PostAsJsonAsync("/api/auth/login", new { login = "admin", password = "errada" });
        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        var inactive = await client.PostAsJsonAsync("/api/auth/login", new { login = "ana.pereira", password = ApiFactory.Password });
        Assert.Equal(HttpStatusCode.Forbidden, inactive.StatusCode);
        var upper = await client.PostAsJsonAsync("/api/auth/login", new { login = "  ADMIN ", password = ApiFactory.Password });
        Assert.Equal(HttpStatusCode.OK, upper.StatusCode);

        var sync = await SyncAsync(client);
        Assert.Equal(4, Records(sync, "users").Count());
        Assert.Contains("users", sync.GetProperty("initialized").EnumerateArray().Select(x => x.GetString()));
        // a senha nunca vai para o navegador
        Assert.DoesNotContain("password", sync.GetRawText(), StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Versao_impede_sobrescrever_mudanca_de_outra_pessoa()
    {
        var admin = await api.LoginAsync("admin");
        var id = Guid.NewGuid().ToString();
        var v1 = await PutAsync(admin, "lotes", id, new { id, code = "LT-1" }, 0);
        Assert.Equal(1, v1);
        var v2 = await PutAsync(admin, "lotes", id, new { id, code = "LT-1b" }, v1);
        Assert.Equal(2, v2);
        // alguém ainda com a versão 1
        var stale = await admin.PutAsJsonAsync($"/api/store/lotes/{id}", new { data = new { id, code = "LT-velho" }, baseVersion = 1 });
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
        var body = await stale.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("LT-1b", body.GetProperty("current").GetProperty("d").GetProperty("code").GetString());

        var del = await admin.DeleteAsync($"/api/store/lotes/{id}?baseVersion={v2}");
        Assert.Equal(HttpStatusCode.OK, del.StatusCode);
        var sync = await SyncAsync(admin);
        Assert.DoesNotContain(Records(sync, "lotes"), r => r.GetProperty("id").GetString() == id);
    }

    [Fact]
    public async Task Sincronizacao_traz_so_o_que_mudou()
    {
        var admin = await api.LoginAsync("admin");
        var seq = (await SyncAsync(admin)).GetProperty("seq").GetInt64();
        var id = Guid.NewGuid().ToString();
        var v = await PutAsync(admin, "clientes", id, new { id, name = "Cliente novo" }, 0);
        await admin.DeleteAsync($"/api/store/clientes/{id}?baseVersion={v}");
        var changes = await SyncAsync(admin, seq);
        var rec = Assert.Single(changes.GetProperty("records").EnumerateArray());
        Assert.True(rec.GetProperty("x").GetBoolean());
        Assert.True(changes.GetProperty("seq").GetInt64() > seq);
    }

    [Fact]
    public async Task Permissao_do_cargo_vale_no_servidor()
    {
        await EnsureCargosAsync();
        var admin = await api.LoginAsync("admin");
        var maria = await api.LoginAsync("maria.souza");
        var id = Guid.NewGuid().ToString();
        await PutAsync(maria, "lotes", id, new { id }, 0, HttpStatusCode.Forbidden);
        await PutAsync(maria, "cargos", "tecnico", TecnicoComLotes, 1, HttpStatusCode.Forbidden);

        // o administrador libera Lotes para o Técnico
        var cargos = Records(await SyncAsync(admin), "cargos").First(r => r.GetProperty("id").GetString() == "tecnico");
        await PutAsync(admin, "cargos", "tecnico", TecnicoComLotes, cargos.GetProperty("v").GetInt32());
        await PutAsync(maria, "lotes", id, new { id }, 0);
    }

    [Fact]
    public async Task Saida_do_estoque_precisa_da_permissao_especial()
    {
        await EnsureCargosAsync();
        var admin = await api.LoginAsync("admin");
        var maria = await api.LoginAsync("maria.souza");
        int CargoVersion(JsonElement sync) =>
            Records(sync, "cargos").First(r => r.GetProperty("id").GetString() == "tecnico").GetProperty("v").GetInt32();
        object Tecnico(bool exit) => new
        {
            id = "tecnico",
            name = (string?)null,
            builtin = "tecnico",
            permissions = new { estoque = "edit", guiaVisual = "view" },
            actions = new { stockExit = exit },
            createdAt = "2026-12-07T00:00:00.000Z",
        };
        await PutAsync(admin, "cargos", "tecnico", Tecnico(false), CargoVersion(await SyncAsync(admin)));

        // com Editar no Estoque: cadastra, reserva, mas não dá saída
        var id = Guid.NewGuid().ToString();
        object Item(string status) => new { id, source = "manual", type = "monitor", quantity = 3, status, history = Array.Empty<object>(), createdAt = "2026-12-07T00:00:00.000Z" };
        var v = await PutAsync(maria, "stockItems", id, Item("estoque"), 0);
        v = await PutAsync(maria, "stockItems", id, Item("reservado"), v);
        await PutAsync(maria, "stockItems", id, Item("saiu"), v, HttpStatusCode.Forbidden);
        // parte de uma quantidade saindo como registro novo também precisa da permissão
        var part = Guid.NewGuid().ToString();
        await PutAsync(maria, "stockItems", part, new { id = part, source = "manual", type = "monitor", quantity = 1, status = "saiu", history = Array.Empty<object>(), createdAt = "2026-12-07T00:00:00.000Z" }, 0, HttpStatusCode.Forbidden);

        // o administrador libera a permissão especial
        await PutAsync(admin, "cargos", "tecnico", Tecnico(true), CargoVersion(await SyncAsync(admin)));
        v = await PutAsync(maria, "stockItems", id, Item("saiu"), v);
        // depois de sair, mudar outra coisa do item não pede de novo
        await PutAsync(maria, "stockItems", id, Item("saiu"), v);
    }

    [Fact]
    public async Task Ninguem_muda_o_proprio_cargo_nem_as_permissoes_do_administrador()
    {
        await EnsureCargosAsync();
        var admin = await api.LoginAsync("admin");
        var sync = await SyncAsync(admin);
        var me = Records(sync, "users").First(r => r.GetProperty("d").GetProperty("login").GetString() == "admin");
        var meId = me.GetProperty("id").GetString()!;
        var meV = me.GetProperty("v").GetInt32();
        await PutAsync(admin, "users", meId, new { id = meId, name = "Administrador", login = "admin", role = "tecnico", active = true, recordCount = 0, createdAt = "x" }, meV, HttpStatusCode.Forbidden);
        Assert.Equal(HttpStatusCode.Forbidden, (await admin.DeleteAsync($"/api/store/users/{meId}?baseVersion={meV}")).StatusCode);

        var adminCargo = Records(sync, "cargos").First(r => r.GetProperty("id").GetString() == "admin");
        var changed = new { id = "admin", name = "Chefe", builtin = "admin", permissions = new { lotes = "view" }, createdAt = "2026-12-07T00:00:00.000Z" };
        await PutAsync(admin, "cargos", "admin", changed, adminCargo.GetProperty("v").GetInt32(), HttpStatusCode.Forbidden);
        // só o nome pode mudar
        var renamed = new { id = "admin", name = "Chefe", builtin = "admin", permissions = new { }, createdAt = "2026-12-07T00:00:00.000Z" };
        await PutAsync(admin, "cargos", "admin", renamed, adminCargo.GetProperty("v").GetInt32());
    }

    [Fact]
    public async Task Usuario_novo_com_senha_e_login_unico()
    {
        var admin = await api.LoginAsync("admin");
        var id = Guid.NewGuid().ToString();
        await PutAsync(admin, "users", id, new { id, name = "Maria 2", login = "MARIA.SOUZA", role = "tecnico", active = true, recordCount = 0, createdAt = "x" }, 0, HttpStatusCode.Conflict);
        await PutAsync(admin, "users", id, new { id, name = "João", login = "joao", role = "tecnico", active = true, recordCount = 0, createdAt = "x" }, 0);
        var pw = await admin.PostAsJsonAsync($"/api/users/{id}/password", new { password = "senha-nova-123" });
        Assert.Equal(HttpStatusCode.OK, pw.StatusCode);

        var joao = api.CreateClient();
        var res = await joao.PostAsJsonAsync("/api/auth/login", new { login = "joao", password = "senha-nova-123" });
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        // sem permissão de Usuários, não troca a senha de ninguém
        var other = await joao.PostAsJsonAsync($"/api/users/{id}/password", new { password = "outra-senha" });
        Assert.Equal(HttpStatusCode.Forbidden, other.StatusCode);
    }

    [Fact]
    public async Task Usuario_desativado_perde_o_acesso_na_hora()
    {
        var admin = await api.LoginAsync("admin");
        var id = Guid.NewGuid().ToString();
        var v = await PutAsync(admin, "users", id, new { id, name = "Temp", login = "temp" + id[..6], role = "tecnico", active = true, recordCount = 0, createdAt = "x" }, 0);
        await admin.PostAsJsonAsync($"/api/users/{id}/password", new { password = "temp-1234" });
        var temp = api.CreateClient();
        (await temp.PostAsJsonAsync("/api/auth/login", new { login = "temp" + id[..6], password = "temp-1234" })).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.OK, (await temp.GetAsync("/api/auth/me")).StatusCode);
        await PutAsync(admin, "users", id, new { id, name = "Temp", login = "temp" + id[..6], role = "tecnico", active = false, recordCount = 0, createdAt = "x" }, v);
        Assert.Equal(HttpStatusCode.Unauthorized, (await temp.GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task Auditoria_so_inclui_e_registra_quem_fez_pelo_servidor()
    {
        await EnsureCargosAsync();
        var admin = await api.LoginAsync("admin");
        var res = await admin.PostAsJsonAsync("/api/audit", new
        {
            id = Guid.NewGuid().ToString(),
            where = "clientes",
            action = "clientCreate",
            target = "Teste",
            changes = new[] { new { field = "name", after = new { t = "text", v = "Teste" } } },
            actorName = "Fingindo ser outro",
        });
        res.EnsureSuccessStatusCode();
        var entry = (await res.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("d");
        Assert.Equal("Administrador", entry.GetProperty("actorName").GetString());
        Assert.Equal("admin", entry.GetProperty("actorLogin").GetString());

        // não dá para alterar nem apagar pela rota dos módulos
        Assert.Equal(HttpStatusCode.NotFound, (await admin.PutAsJsonAsync("/api/store/audit/x", new { data = new { }, baseVersion = 1 })).StatusCode);
        // a entrada no sistema também foi registrada
        var sync = await SyncAsync(admin);
        Assert.Contains(Records(sync, "audit"), r => r.GetProperty("d").GetProperty("action").GetString() == "login");
        // quem não pode ver a Auditoria não recebe os registros
        var maria = await api.LoginAsync("maria.souza");
        Assert.Empty(Records(await SyncAsync(maria), "audit"));
    }

    [Fact]
    public async Task Dados_iniciais_entram_uma_vez_so()
    {
        var admin = await api.LoginAsync("admin");
        var items = new[] { new { id = "main", data = new { mapping = new { } }, ord = 0.0 } };
        Assert.Equal(HttpStatusCode.OK, (await admin.PostAsJsonAsync("/api/store/stockSheet/init", items)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await admin.PostAsJsonAsync("/api/store/stockSheet/init", items)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await admin.PostAsJsonAsync("/api/store/users/init", items)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await admin.PostAsJsonAsync("/api/store/qualquer/init", items)).StatusCode);
    }

    [Fact]
    public async Task Arquivos_guardar_baixar_apagar()
    {
        var admin = await api.LoginAsync("admin");
        var id = Guid.NewGuid().ToString();
        var content = new ByteArrayContent([1, 2, 3, 4]);
        content.Headers.ContentType = new("application/pdf");
        Assert.Equal(HttpStatusCode.OK, (await admin.PutAsync($"/api/files/{id}", content)).StatusCode);
        var got = await admin.GetAsync($"/api/files/{id}");
        Assert.Equal("application/pdf", got.Content.Headers.ContentType?.MediaType);
        Assert.Equal([1, 2, 3, 4], await got.Content.ReadAsByteArrayAsync());
        await admin.DeleteAsync($"/api/files/{id}");
        Assert.Equal(HttpStatusCode.NotFound, (await admin.GetAsync($"/api/files/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().GetAsync($"/api/files/{id}")).StatusCode);
    }
}
