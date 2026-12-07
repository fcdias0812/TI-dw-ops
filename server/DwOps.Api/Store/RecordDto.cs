using System.Text.Json;
using DwOps.Api.Data;

namespace DwOps.Api.Store;

/// <summary>
/// Registro como vai para o navegador (nomes curtos: a lista inicial pode ser grande).
/// c = coleção, id, v = versão, s = sequência, cs = sequência de criação, o = posição,
/// d = conteúdo (JSON), x = excluído.
/// </summary>
public sealed record RecordDto(string C, string Id, int V, long S, long Cs, double O, JsonElement? D, bool X)
{
    public static RecordDto From(StoreRecord r)
    {
        JsonElement? data = null;
        if (r.Data is not null)
        {
            using var doc = JsonDocument.Parse(r.Data);
            data = doc.RootElement.Clone();
        }
        return new RecordDto(r.Collection, r.Id, r.Version, r.Seq, r.CreatedSeq, r.Ord, data, r.Deleted);
    }
}
