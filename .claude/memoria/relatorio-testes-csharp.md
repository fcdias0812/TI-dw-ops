# Relatório PDF da ferramenta de testes (pendente)

A coleta automática dos relatórios PDF da ferramenta de testes guiada (etapa **Testes + Grade**) vai ser
feita no **servidor em C#**, não num Cloudflare Worker. Decisão do usuário em 2026-12-06, depois de saber
que Workers não confirmam suporte a C#.

**Why:** manter a regra do projeto de backend sempre em C#; o usuário preferiu esperar o servidor a abrir
exceção em TypeScript.

**How to apply:** não propor Worker/TypeScript para isso de novo. Na janela de gradear (`GradeDialog`) o
campo "Relatório de testes" fica como "Aguardando…" até haver um PDF de exemplo (o usuário ainda não
tinha um em 2026-12-07). O servidor C# já existe (v0.32.0), então isso pode ser feito quando o usuário
trouxer o PDF.
