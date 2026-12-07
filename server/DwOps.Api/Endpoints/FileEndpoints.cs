using DwOps.Api.Auth;
using DwOps.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace DwOps.Api.Endpoints;

/// <summary>Arquivos dos lotes (documentos de sanitização, fotos): guardar, baixar e apagar.</summary>
public static class FileEndpoints
{
    public const long MaxBytes = 50L * 1024 * 1024;

    public static void MapFiles(this RouteGroupBuilder api)
    {
        api.MapPut("/files/{id}", async (string id, HttpRequest request, AppDb db, SessionUser session) =>
        {
            if (!await session.CanEditAsync("lotes")) return Results.Json(new { error = "forbidden" }, statusCode: StatusCodes.Status403Forbidden);
            if (id.Length > 128) return Results.BadRequest();
            if (request.ContentLength is > MaxBytes) return Results.StatusCode(StatusCodes.Status413PayloadTooLarge);
            using var buffer = new MemoryStream();
            await request.Body.CopyToAsync(buffer);
            if (buffer.Length > MaxBytes) return Results.StatusCode(StatusCodes.Status413PayloadTooLarge);
            var user = (await session.GetAsync())!;
            var file = await db.Files.FirstOrDefaultAsync(f => f.Id == id);
            if (file is null)
            {
                file = new StoredFile { Id = id };
                db.Files.Add(file);
            }
            file.Content = buffer.ToArray();
            file.Size = buffer.Length;
            file.ContentType = string.IsNullOrWhiteSpace(request.ContentType) ? "application/octet-stream" : request.ContentType;
            file.CreatedAt = DateTimeOffset.UtcNow;
            file.CreatedBy = user.Id;
            await db.SaveChangesAsync();
            return Results.Ok();
        }).DisableAntiforgery();

        api.MapGet("/files/{id}", async (string id, AppDb db) =>
        {
            var file = await db.Files.AsNoTracking().FirstOrDefaultAsync(f => f.Id == id);
            return file is null ? Results.NotFound() : Results.File(file.Content, file.ContentType);
        });

        api.MapDelete("/files/{id}", async (string id, AppDb db, SessionUser session) =>
        {
            if (!await session.CanEditAsync("lotes")) return Results.Json(new { error = "forbidden" }, statusCode: StatusCodes.Status403Forbidden);
            await db.Files.Where(f => f.Id == id).ExecuteDeleteAsync();
            return Results.Ok();
        });
    }
}
