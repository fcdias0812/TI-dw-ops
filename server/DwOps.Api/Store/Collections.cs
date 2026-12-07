namespace DwOps.Api.Store;

/// <summary>
/// Coleções (módulos) que o servidor guarda e qual módulo da tela Cargos dá permissão para
/// alterar cada uma (precisa de "Editar"). Coleção fora desta lista é recusada.
/// Os nomes dos módulos são os de src/config/navigation.ts.
/// </summary>
public static class Collections
{
    public const string Users = "users";
    public const string Cargos = "cargos";
    public const string Audit = "audit";
    public const string StockItems = "stockItems";
    public const string Pallets = "pallets";

    /// <summary>Permissão especial para dar saída de itens do Estoque.</summary>
    public const string StockExitAction = "stockExit";

    /// <summary>Coleção → módulo que precisa de "Editar" para alterar.</summary>
    public static readonly IReadOnlyDictionary<string, string> EditModule = new Dictionary<string, string>
    {
        [Cargos] = "cargos",
        [Users] = "usuarios",
        ["clientes"] = "clientes",
        ["clientCategories"] = "categoriasClientes",
        ["stockSheet"] = "categoriasClientes",
        ["deviceTypes"] = "dispositivos",
        ["deviceQuestions"] = "dispositivos",
        ["sla"] = "sla",
        ["lotes"] = "lotes",
        [StockItems] = "estoque",
        [Pallets] = "estoque",
    };

    /// <summary>Coleções que só o próprio servidor cria (não recebem dados iniciais do navegador).</summary>
    public static bool ServerSeeded(string name) => name == Users;

    public static bool Known(string name) => EditModule.ContainsKey(name);
}
