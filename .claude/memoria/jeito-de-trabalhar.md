# Jeito de trabalhar com o usuário

- Responder sempre em **português**, em linguagem simples (o usuário não é programador de profissão).
- Regra da organização: **pesquisar antes de afirmar** qualquer fato técnico (versões, menus,
  configurações, procedimentos) e citar a fonte; se a pesquisa não confirmar, dizer isso.
- **Nada de template, skills ou padrões Re-Teck** (`reteck-*`, `scaffold-reteck-pro`, `lapidar-ideia`,
  `prototipar-telas`…). O projeto é do zero; a Re-Teck entra só com o logo (`public/brand/`). No menu
  lateral, só o símbolo, sem escrita.
  **Why:** o usuário já perdeu muito tempo explicando em outras sessões e preferiu identidade própria.
- O usuário conta as funcionalidades **aos poucos**: perguntar só o mínimo para a tela da vez e construir;
  não inventar funcionalidade. O design evolui junto.
- O **Guia visual** (`src/pages/GuiaVisual.tsx`) é a regra, seguida à risca: telas usam só os componentes
  de `src/components/ui/`; necessidade nova entra primeiro no guia.
- Nome nas telas: **Data Wipe Operations** (`APP_NAME` em `src/config/app.ts`); "DW Ops"/`dw-ops` é só o
  nome curto da pasta e do GitHub.
- Menu lateral verde-escuro `#0e3b26` (desde a v0.5.0), recolhível pelo botão no rodapé com dicas nos
  ícones — **não clarear** de novo (o tom sálvia claro fazia o logo sumir). Menu de perfil: tema
  claro/escuro/sistema, idioma pt-BR/en/zh-TW com bandeiras, Sair em vermelho separado. Login com logo
  completo e campo "Login" (não e-mail).
- **Toda versão vai para o GitHub sem perguntar** (decisão do usuário, 2026-12-06), na sequência do
  `CLAUDE.md` seção 1: versão semântica 0.x.y → entrada no topo de `RELEASES` (`src/config/versions.ts`,
  3 idiomas) → `"version"` no `package.json` (e `npm install --package-lock-only`) → `npm run build` e
  `npm run lint` → commit `vX.Y.Z — resumo` na `main` → tag anotada → `git push origin main --follow-tags`
  → dizer ao usuário a versão criada. Se existir `public/__teste/`, apagar antes do build (o build copia
  `public/`).
- No Windows, no PowerShell, usar `npm.cmd` se `npm` não for encontrado; o `dotnet` fica em
  `C:\Program Files\dotnet\dotnet.exe` se não estiver no PATH.
