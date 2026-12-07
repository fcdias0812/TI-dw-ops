using Microsoft.EntityFrameworkCore;

namespace DwOps.Api.Data;

/// <summary>
/// Banco do sistema (PostgreSQL). Os dados de cada módulo ficam em <see cref="StoreRecord"/>:
/// um registro por item (um lote, um cliente, um cargo...), com o conteúdo em JSON (jsonb),
/// a versão (para não sobrescrever a mudança de outra pessoa) e um número de sequência
/// global (para cada navegador buscar só o que mudou).
/// </summary>
public sealed class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public const string SeqName = "store_seq";

    public DbSet<StoreRecord> Records => Set<StoreRecord>();
    public DbSet<CollectionMeta> Collections => Set<CollectionMeta>();
    public DbSet<Credential> Credentials => Set<Credential>();
    public DbSet<StoredFile> Files => Set<StoredFile>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.HasSequence<long>(SeqName);

        b.Entity<StoreRecord>(e =>
        {
            e.ToTable("records");
            e.HasKey(x => new { x.Collection, x.Id });
            e.Property(x => x.Collection).HasMaxLength(64);
            e.Property(x => x.Id).HasMaxLength(128);
            e.Property(x => x.Data).HasColumnType("jsonb");
            e.Property(x => x.UpdatedBy).HasMaxLength(128);
            e.HasIndex(x => x.Seq).IsUnique();
        });

        b.Entity<CollectionMeta>(e =>
        {
            e.ToTable("collections");
            e.HasKey(x => x.Name);
            e.Property(x => x.Name).HasMaxLength(64);
        });

        b.Entity<Credential>(e =>
        {
            e.ToTable("credentials");
            e.HasKey(x => x.UserId);
            e.Property(x => x.UserId).HasMaxLength(128);
            e.Property(x => x.LoginNormalized).HasMaxLength(256);
            e.HasIndex(x => x.LoginNormalized).IsUnique();
        });

        b.Entity<StoredFile>(e =>
        {
            e.ToTable("files");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasMaxLength(128);
            e.Property(x => x.ContentType).HasMaxLength(256);
            e.Property(x => x.CreatedBy).HasMaxLength(128);
        });
    }
}

/// <summary>Um item de um módulo (coleção). Excluído = <see cref="Deleted"/>, para os outros navegadores saberem.</summary>
public sealed class StoreRecord
{
    public string Collection { get; set; } = "";
    public string Id { get; set; } = "";
    /// <summary>Conteúdo em JSON (o mesmo objeto que as telas usam). Null quando excluído.</summary>
    public string? Data { get; set; }
    /// <summary>Começa em 1 e sobe a cada alteração.</summary>
    public int Version { get; set; }
    /// <summary>Sequência global da última alteração (inclusive exclusão).</summary>
    public long Seq { get; set; }
    /// <summary>Sequência de quando foi criado (ordem padrão da lista).</summary>
    public long CreatedSeq { get; set; }
    /// <summary>Posição na lista, para os módulos em que a ordem importa (ex.: perguntas).</summary>
    public double Ord { get; set; }
    public bool Deleted { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public string? UpdatedBy { get; set; }
}

/// <summary>Módulo que já recebeu os dados iniciais (para não semear duas vezes).</summary>
public sealed class CollectionMeta
{
    public string Name { get; set; } = "";
    public DateTimeOffset InitializedAt { get; set; }
}

/// <summary>Login e hash da senha de cada usuário. Fica fora dos registros: nunca vai para o navegador.</summary>
public sealed class Credential
{
    public string UserId { get; set; } = "";
    public string LoginNormalized { get; set; } = "";
    /// <summary>Hash do ASP.NET Core Identity (PBKDF2). Null = ainda sem senha.</summary>
    public string? PasswordHash { get; set; }
}

/// <summary>Arquivo (documento de sanitização, foto). O conteúdo fica no próprio banco, junto do backup.</summary>
public sealed class StoredFile
{
    public string Id { get; set; } = "";
    public string ContentType { get; set; } = "application/octet-stream";
    public long Size { get; set; }
    public byte[] Content { get; set; } = [];
    public DateTimeOffset CreatedAt { get; set; }
    public string? CreatedBy { get; set; }
}
