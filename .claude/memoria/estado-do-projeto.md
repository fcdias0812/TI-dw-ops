# Estado do projeto (atualizado em 2026-12-07, v0.33.1)

## O que existe

Menu (`src/config/navigation.ts`):
- **Início** — painéis (v0.31.0).
- **Operação › Lotes** — página do lote com abas, linha do tempo e etapas: conferência dos equipamentos,
  COD, documentos de sanitização + validação 5%, instalação do SO, Testes + Grade (grades com ajuda "?"),
  Limpeza e Fotos (3 fotos pelo celular com QR Code; só notebook e MacBook passam por Limpeza/Fotos),
  cronômetro por equipamento, etiquetas com QR Code, planilha do cliente, planilhas geradas (pré-sets por
  etapa e planilha do Estoque, com "-" no lugar de vazio).
- **Operação › Estoque** — Ativos de TI e Pallets (v0.33.0), ver `estoque-pallets.md`.
- **Cadastros** — Clientes, Categorias de clientes (modelo de planilha e pré-sets), Dispositivos (tipos e
  perguntas), SLA (metas por etapa e calendário da empresa).
- **Administração** — Usuários, Cargos (Sem acesso/Ver/Editar por módulo + permissões especiais),
  Auditoria.
- **Sistema › Guia visual** — a regra de design.
- Servidor C# (.NET 10 + PostgreSQL 18) com os dados de todos os módulos (v0.32.0), pronto para o IIS
  (v0.33.1). Histórico completo das versões: `src/config/versions.ts` e as tags do Git.

## Pendências conhecidas

- Coleta do PDF da ferramenta de testes (ver `relatorio-testes-csharp.md`) — aguarda PDF de exemplo.
- Preencher a planilha no fim do lote fica para o servidor em C# (regra do `CLAUDE.md`).
- Planos futuros do usuário para o "local" (pallet) do Estoque.
- Não verificado: impressão real das folhas de pallet e etiquetas no papel.
- Implantação no servidor da empresa: ver `.claude/IMPLANTACAO.md` (o usuário vai fazer e continuar o
  desenvolvimento lá).
