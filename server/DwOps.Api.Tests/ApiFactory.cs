using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Npgsql;

namespace DwOps.Api.Tests;

/// <summary>
/// Sobe o servidor de verdade contra o banco de testes (ConnectionStrings:Test nos segredos do
/// usuário ou na variável de ambiente ConnectionStrings__Test). O banco é zerado antes.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string Password = "dwops@2026";

    public async Task InitializeAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets<Program>(optional: true).AddEnvironmentVariables().Build();
        var cs = config.GetConnectionString("Test") ?? throw new InvalidOperationException("Falta ConnectionStrings:Test.");
        await using var conn = new NpgsqlConnection(cs);
        await conn.OpenAsync();
        await using var cmd = new NpgsqlCommand("DROP SCHEMA public CASCADE; CREATE SCHEMA public;", conn);
        await cmd.ExecuteNonQueryAsync();
        // sobe o servidor (migra e cria os usuários de exemplo)
        _ = Server;
    }

    Task IAsyncLifetime.DisposeAsync() => Task.CompletedTask;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        // os testes entram muitas vezes seguidas
        builder.UseSetting("Security:LoginPerMinute", "10000");
    }

    /// <summary>Cliente já conectado com o login dado.</summary>
    public async Task<HttpClient> LoginAsync(string login)
    {
        var client = CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
        var res = await client.PostAsJsonAsync("/api/auth/login", new { login, password = Password });
        res.EnsureSuccessStatusCode();
        return client;
    }
}
