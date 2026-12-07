# Data Wipe Operations (DW Ops) — regras do projeto

Sistema de processamento de lotes do setor de TI. "DW Ops" / `dw-ops` é só o nome curto da pasta e do
repositório; nas telas o nome é **Data Wipe Operations** (`APP_NAME` em `src/config/app.ts`).

Projeto feito do zero: **não usar** template, skills ou padrões da Re-Teck (a empresa só entra com o
logo, em `public/brand/`).

Stack: React + Vite + TypeScript + Tailwind CSS 4. Comandos: `npm run dev`, `npm run build`, `npm run lint`.

- **Backend / servidor: sempre em C# (.NET)**, por compatibilidade com o ambiente Microsoft da empresa.
  Fica em `server/` (ver seção 6). As telas falam com ele só pela camada `src/data/`.
- Planilhas `.xlsx` são lidas no navegador por `src/lib/xlsx-map.ts` (zip aberto com `fflate`, XML com o
  leitor do navegador). **Não usar** o pacote `xlsx` do npm (as versões publicadas lá têm falha de
  segurança conhecida). Preencher a planilha no fim do lote fica para o servidor em C#.

## 1. Versionamento (obrigatório a cada modificação)

Toda modificação entregue ao usuário gera **uma versão nova**, seguindo o
[Versionamento Semântico 2.0.0](https://semver.org/) — `MAJOR.MINOR.PATCH`:

| Sobe       | Quando                                                                                   | Exemplo         |
| ---------- | ---------------------------------------------------------------------------------------- | --------------- |
| **MAJOR**  | mudança incompatível: quebra o jeito de usar, dados antigos ou integrações               | 1.4.2 → 2.0.0   |
| **MINOR**  | funcionalidade nova, compatível com o que já existe                                      | 1.4.2 → 1.5.0   |
| **PATCH**  | correção ou ajuste pequeno, sem funcionalidade nova (texto, cor, alinhamento, bug)       | 1.4.2 → 1.4.3   |

- Ao subir MAJOR, MINOR e PATCH voltam a 0; ao subir MINOR, PATCH volta a 0.
- Enquanto o sistema estiver em construção (protótipo), a versão fica em **0.x.y**. A 1.0.0 só é lançada
  quando o usuário disser que o sistema está pronto para uso.
- Uma entrega com vários itens gera **uma** versão; o tipo dela é o do item mais alto (se tiver ao menos uma
  funcionalidade nova, é MINOR).

**Como registrar** (sempre os três, na mesma entrega):

1. Acrescente a versão **no topo** de `RELEASES` em `src/config/versions.ts`: número, data (`AAAA-MM-DD`,
   dia da entrega) e cada mudança com o tipo (`novo` | `ajuste` | `correcao`) e o texto nos **3 idiomas**.
   É daí que sai o histórico mostrado no sistema (ícone de versão no menu lateral) e o número da versão atual.
2. Atualize `"version"` no `package.json` para o mesmo número.
3. Salve no Git: **um commit por versão**, na branch `main`, com a mensagem começando por `vX.Y.Z — `
   e um resumo; depois uma **tag anotada** `vX.Y.Z` (`git tag -a vX.Y.Z -m "Versão X.Y.Z"`). Só depois
   de `npm run build` e `npm run lint` passarem. Em seguida, envie para o GitHub:
   `git push origin main --follow-tags`.
4. Diga ao usuário, no fim da entrega, qual versão foi criada (e que já está no GitHub).

O repositório está no GitHub (`origin` = https://github.com/fcdias0812/TI-dw-ops.git, branch `main`,
com as tags). **Toda versão nova é enviada logo depois do commit e da tag**
(`git push origin main --follow-tags`), sem precisar perguntar — decisão do usuário. As versões 0.1.0 a 0.3.0 foram feitas antes do Git e existem só no histórico de
`versions.ts`; o Git começa na tag `v0.4.0`.

## 2. Guia visual é a regra

A tela **Guia visual** (`src/pages/GuiaVisual.tsx`) é a regra de design e deve ser seguida à risca.

- Telas usam **só** componentes de `src/components/ui/` e as cores (tokens) de `src/index.css`. Nada de cor
  solta (`#hex`, `bg-red-500`).
- A cor segue o significado: azul = ação/link; verde = sucesso; laranja = atenção; vermelho = erro,
  irreversível, sair; azul claro = informação/em andamento; cinza = inativo. Verde da marca só no logo e no
  menu lateral.
- Necessidade nova? O componente entra **primeiro** no guia (com suas regras) e só depois na tela.

## 3. Idiomas

O sistema tem português (`pt-BR`, fonte), inglês (`en`) e mandarim tradicional (`zh-TW`). Nenhum texto
fixo em tela: todo texto novo entra em `src/i18n/locales/` nos 3 arquivos (o TypeScript acusa chave
faltando). Datas e números sempre por `formatDateTime` / `formatDate` / `formatNumber` do `useI18n()`.

## 4. Módulos, categorias e perfis

- O menu lateral é separado por **categorias** (`src/config/navigation.ts`). Todo módulo novo entra numa
  categoria — pergunte ao usuário qual, se ele não disser. Nome da categoria em `nav.categories.<id>` e
  título/descrição da tela em `pages.<id>`, nos 3 idiomas.
- **Cargos** (Administração › Cargos; dados em `src/data/`, níveis em `src/config/permissions.ts`): cada
  cargo tem, por módulo, **Sem acesso**, **Ver** ou **Editar** (editar inclui ver). Todo módulo novo declara
  `permission` no `navigation.ts` (`public` = todos veem, fora da lista de permissões; `view` = só consulta;
  `edit` = consulta e alteração) e passa a aparecer sozinho na tela Cargos. A tela recebe `editable` do
  `AppShell`: com só **Ver**, mostra os dados sem botões de cadastrar/alterar. Categoria sem item visível
  some do menu, e a tela mostra "Acesso restrito" se aberta por quem não pode.
- Cargos que vêm com o sistema: `admin` (Administrador), `tecnico` (Técnico), `leitura` (Leitura), em
  `src/data/seed-cargos.ts`. O Administrador tem sempre acesso total (as permissões dele não mudam), e
  ninguém altera o próprio cargo nem as permissões dele — para o sistema nunca ficar sem quem o administre.
- **Auditoria** (Administração › Auditoria): **toda ação** que muda algo no sistema é registrada com data e
  hora, quem fez, onde (módulo) e um resumo curto de antes → depois. O registro é feito na camada de dados
  (`record` de `src/data/audit-context.ts`), nunca na tela; ação nova de qualquer módulo futuro precisa de um
  `AuditAction` novo, com o texto em `audit.actions` nos 3 idiomas. Senhas nunca vão para a auditoria, e os
  registros não são alterados nem apagados.
- Usuários: ficam no servidor; a senha só em hash (ASP.NET Identity), numa tabela que nunca vai para o
  navegador. Os usuários de exemplo (os de `src/data/seed-users.ts`) o servidor cria no primeiro uso, com a
  senha `Seed:InitialPassword` de `server/DwOps.Api/appsettings.json`.

## 5. Jeito de trabalhar

O usuário conta as funcionalidades aos poucos. Pergunte só o mínimo para a tela da vez e construa; não
invente funcionalidade que ele não pediu. Antes de entregar: `npm run build` e `npm run lint` sem erro, e
abrir no navegador **toda tela que a mudança tocou** — inclusive o Guia visual — no tema claro e no escuro.

**Vários tamanhos de tela (obrigatório):** o sistema também é usado no celular. Toda funcionalidade nova ou
mudança é testada pelo menos em **celular (375 px)**, **tablet (768 px)** e **computador (1280 px ou mais)**,
abrindo também os menus, janelas e listas suspensas que ela usa. Nada pode sair da tela, ficar escondido
ou cortado sem rolagem; botões continuam fáceis de tocar. Se algo não couber no celular, a solução entra
primeiro no Guia visual como regra (ex.: no celular o idioma aparece direto no menu do perfil, sem submenu).

Se o navegador mostrar algo antigo ou uma tela em branco depois de editar arquivos, o servidor de
desenvolvimento pode não ter percebido a alteração: reinicie o `npm run dev` antes de procurar outro erro.

## 6. Servidor (C# / .NET 10 + PostgreSQL)

- `server/DwOps.Api` (ASP.NET Core, rotas em `/api`), testes em `server/DwOps.Api.Tests` (xUnit, sobem o
  servidor de verdade contra o banco `dw_ops_test`, que eles apagam e recriam). Solução: `server/DwOps.slnx`.
- Banco: PostgreSQL 18 local, bancos `dw_ops` (uso) e `dw_ops_test` (testes). As conexões ficam nos
  **segredos do usuário** (`dotnet user-secrets`, chaves `ConnectionStrings:Default` e
  `ConnectionStrings:Test`) ou em variável de ambiente (`ConnectionStrings__Default`) no servidor da
  empresa — **nunca** no Git. Migrações do EF Core em `Data/Migrations` (`dotnet ef migrations add Nome`
  dentro de `server/DwOps.Api`; a ferramenta está em `server/dotnet-tools.json`). O servidor aplica as
  migrações sozinho ao subir.
- Rodar em desenvolvimento: o servidor (`dotnet run --project server/DwOps.Api`, porta 5080) e o
  `npm run dev`; o Vite repassa `/api` para a 5080. Testes: `dotnet test` dentro de `server/`.
- Produção: `npm run build` e copiar `dist/` para `server/DwOps.Api/wwwroot/` (o servidor entrega as telas).
  Instalação no servidor da empresa (Windows Server + IIS, HTTPS, backup, atualização):
  **`.claude/IMPLANTACAO.md`** — mantenha esse guia em dia quando mudar algo da implantação.
- Como os dados são guardados: cada módulo é uma **coleção** de registros JSON (tabela `records`, coluna
  jsonb) com versão. A tela grava pela fila de `src/data/server-store.ts` (`useCollection` / `useDoc`,
  mesmo jeito do `useState`); se outra pessoa gravou antes, o servidor recusa (409) e fica a versão dela.
  Coleção nova = entrar em `server/DwOps.Api/Store/Collections.cs` com o módulo que dá permissão de
  alterá-la (precisa de **Editar** no cargo; o Administrador pode tudo). Regras de permissão novas também
  são conferidas no servidor, não só na tela.
- Auditoria: a tela manda o que foi feito (`record`), e a data/hora e quem fez vêm do servidor. Só entra
  depois que a gravação da ação foi aceita. Só quem pode ver a Auditoria recebe os registros.
- Arquivos (documentos, fotos): `/api/files/{id}` (`src/data/document-store.ts`), até 50 MB cada.


## 7. Memória do projeto

O que foi combinado com o usuário em conversas anteriores (decisões, jeito de trabalhar, estado e
pendências) fica em `.claude/memoria/`, que vai junto com o Git — a memória automática do Claude Code é
só da máquina onde foi criada. Ao aprender algo duradouro, atualize também esses arquivos.

@.claude/memoria/README.md
