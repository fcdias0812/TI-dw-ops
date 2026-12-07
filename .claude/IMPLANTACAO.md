# Implantação do Data Wipe Operations no servidor da empresa

Guia para instalar o sistema num **Windows Server com IIS** e continuar o desenvolvimento lá.
Escrito em 2026-12-07 (versão 0.33.1). Versões usadas no computador de desenvolvimento nessa data:
Node 24.20.0, .NET SDK 10.0.404, PostgreSQL 18.7, Git 2.56.1.

> **Regra de ouro:** senhas e conexão do banco **nunca** vão para o Git, para o `web.config` nem para
> o `appsettings.json`. No servidor elas ficam nas variáveis de ambiente do pool do IIS (passo 5).

## Visão geral

Tudo fica numa máquina só:

| Peça | O que é | Para que serve |
| --- | --- | --- |
| IIS + **ASP.NET Core Hosting Bundle 10** | servidor web da Microsoft + o módulo que roda o .NET dentro dele | entrega as telas e a API (`/api`) no mesmo endereço |
| **PostgreSQL 18** | banco de dados | guarda tudo, inclusive os arquivos enviados (tabela `files`) |
| Pasta do site (ex.: `C:\DwOps\site`) | o pacote publicado (`dotnet publish`) | o que o IIS executa |
| Certificado HTTPS | certificado da empresa para o nome do site | **obrigatório**: sem HTTPS a câmera do celular (bipar, QR Code) não funciona |

O servidor aplica as migrações do banco sozinho ao subir. No primeiro início com o banco vazio ele
cria os 4 usuários de exemplo (`admin`, `maria.souza`, `carlos.lima`, `ana.pereira`) com a senha
inicial (`Seed__InitialPassword`). Os outros cadastros básicos (cargos, tipos de dispositivo, perguntas,
categorias) são criados pelo navegador no primeiro login.

## 1. Instalar o que o servidor precisa

1. **IIS:** no Gerenciador do Servidor, adicionar a função **Servidor Web (IIS)** com o Console de
   Gerenciamento do IIS.
2. **Hosting Bundle do .NET 10:** em <https://dotnet.microsoft.com/download/dotnet/10.0>, na linha
   *ASP.NET Core Runtime 10.0.x* › Windows, baixar **Hosting Bundle** (em 2026-12-07 a última era a
   10.0.15). Instalar como administrador **depois** do IIS. Se o IIS for instalado depois, rode o
   instalador de novo em modo *Reparar*. Depois, num prompt como administrador:
   ```
   net stop was /y
   net start w3svc
   ```
3. **PostgreSQL 18:** instalador oficial para Windows (<https://www.postgresql.org/download/windows/>),
   como serviço, porta 5432. Guarde a senha do superusuário `postgres` num lugar seguro (não no Git).
4. **Para continuar desenvolvendo no servidor** (opcional, ver passo 9): Git, Node.js 24, .NET SDK 10
   e o Claude Code.

## 2. Criar o banco

Num terminal com o `psql` do PostgreSQL (`C:\Program Files\PostgreSQL\18\bin\psql.exe -U postgres`):

```sql
CREATE ROLE dwops LOGIN PASSWORD 'troque-por-uma-senha-forte';
CREATE DATABASE dw_ops OWNER dwops;
```

- `dw_ops` = banco **de uso** (dados reais). Nunca use esse banco para testes ou desenvolvimento.
- Se o sistema e o banco ficam na mesma máquina, deixe o PostgreSQL ouvir só a própria máquina:
  em `postgresql.conf`, `listen_addresses = 'localhost'`, e reinicie o serviço do PostgreSQL.

## 3. Gerar o pacote (no computador de desenvolvimento ou no próprio servidor)

Na pasta do projeto (o mesmo que foi testado em 2026-12-07):

```powershell
npm ci
npm run build
Remove-Item -Recurse -Force server\DwOps.Api\wwwroot -ErrorAction SilentlyContinue
Copy-Item -Recurse dist server\DwOps.Api\wwwroot
dotnet publish server/DwOps.Api -c Release -o C:\DwOps\pacote
```

O pacote (`C:\DwOps\pacote`) já leva as telas em `wwwroot\` e o `web.config` do projeto, que libera
envios de até 50 MB no IIS (o padrão do IIS é cerca de 28,6 MB).

## 4. Criar o site no IIS

1. Copie o conteúdo de `C:\DwOps\pacote` para a pasta do site, ex.: `C:\DwOps\site`.
2. No Gerenciador do IIS › **Pools de Aplicativos** › Adicionar: nome `DwOps`, versão do CLR do .NET =
   **Sem Código Gerenciado**.
3. Em Configurações Avançadas do pool `DwOps`: **Carregar Perfil do Usuário = True**. Assim as chaves
   que assinam o login ficam guardadas no perfil do pool; sem isso, todo mundo pode ser desconectado
   quando o site reinicia.
4. Dê leitura da pasta ao pool (prompt como administrador):
   ```
   icacls C:\DwOps\site /grant "IIS AppPool\DwOps:(OI)(CI)RX"
   ```
5. **Sites** › Adicionar Site: nome `DwOps`, pool `DwOps`, caminho `C:\DwOps\site`, ligação **https**,
   porta 443, **nome do host** (ex.: `dwops.suaempresa.local`) e o certificado da empresa para esse
   nome. Não use ligação curinga sem nome de host.

O certificado precisa ser confiável nos computadores **e celulares** da operação (normalmente o da
autoridade certificadora interna da empresa, instalada pelo TI). Peça ao TI também o nome no DNS.

## 5. Senhas e conexão (variáveis do pool, fora do Git)

Num **Prompt de Comando (cmd) como administrador**, trocando `SENHA_DO_BANCO` e `SENHA_INICIAL`:

```
%windir%\system32\inetsrv\appcmd.exe set config -section:system.applicationHost/applicationPools /+"[name='DwOps'].environmentVariables.[name='ConnectionStrings__Default',value='Host=localhost;Port=5432;Database=dw_ops;Username=dwops;Password=SENHA_DO_BANCO']" /commit:apphost

%windir%\system32\inetsrv\appcmd.exe set config -section:system.applicationHost/applicationPools /+"[name='DwOps'].environmentVariables.[name='Seed__InitialPassword',value='SENHA_INICIAL']" /commit:apphost
```

- `Seed__InitialPassword` só é usada no **primeiro** início (banco vazio). Use uma senha nova: a que está
  no `appsettings.json` do Git é só de desenvolvimento.
- Opcional: `Security__LoginPerMinute` (tentativas de login por minuto por endereço; padrão 10).
- Depois de mudar variáveis, recicle o pool:
  `%windir%\system32\inetsrv\appcmd.exe recycle apppool /apppool.name:DwOps`.

## 6. Primeiro acesso

1. Abra `https://<nome-do-host>/` **pelo nome definitivo**. Teste em `/api/health`: deve responder `{"ok":true}`.
2. Entre como `admin` com a senha inicial e troque as senhas em **Administração › Usuários**
   (desative ou exclua os usuários de exemplo que não forem usados).
3. Confira **Administração › Cargos** e cadastre as pessoas reais.

**Atenção ao QR Code dos pallets:** ele aponta para o endereço onde o sistema foi aberto na hora de
imprimir. Imprima as folhas sempre a partir do endereço definitivo; folhas impressas de `localhost`
não abrem nos celulares.

## 7. Atualizar para uma versão nova

1. Gere o pacote novo (passo 3) a partir da `main` atualizada (`git pull`).
2. Tire o site do ar enquanto copia (os arquivos ficam travados com o site rodando):
   ```powershell
   Set-Content C:\DwOps\site\app_offline.htm "Atualizando o sistema, volte em alguns minutos."
   ```
3. Copie o conteúdo do pacote por cima de `C:\DwOps\site` (menos o `app_offline.htm`).
4. Apague o `app_offline.htm`. O servidor sobe e aplica as migrações novas sozinho.
5. **Antes** de atualizar, faça um backup (passo 8).

## 8. Backup do banco

Tudo (inclusive os arquivos enviados) está no PostgreSQL, então um `pg_dump` guarda o sistema inteiro:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" -h localhost -U dwops -Fc -f "C:\DwOps\backup\dw_ops-$(Get-Date -Format yyyy-MM-dd).dump" dw_ops
```

- `-Fc` = formato próprio do PostgreSQL, comprimido; volta com `pg_restore`.
- Agende no **Agendador de Tarefas** do Windows (ex.: todo dia à noite) e copie a pasta de backup para
  outro lugar (outro disco ou servidor). A senha pode ficar num arquivo `pgpass.conf` do usuário que
  roda a tarefa (`%APPDATA%\postgresql\pgpass.conf`), nunca no script.
- Teste a volta de vez em quando num banco separado:
  `pg_restore -h localhost -U postgres -d dw_ops_restauracao C:\DwOps\backup\<arquivo>.dump`
  (criar `dw_ops_restauracao` antes).

## 9. Continuar o desenvolvimento no servidor

1. `git clone https://github.com/fcdias0812/TI-dw-ops.git` numa pasta de trabalho (não na pasta do site).
2. `npm ci` e, em `server/`, `dotnet tool restore`.
3. Crie bancos **separados** do de uso: `dw_ops_dev` (desenvolvimento) e `dw_ops_test` (os testes apagam
   e recriam este), ambos com dono `dwops`. Depois, em `server/DwOps.Api`:
   ```powershell
   dotnet user-secrets set "ConnectionStrings:Default" "Host=localhost;Port=5432;Database=dw_ops_dev;Username=dwops;Password=SENHA_DO_BANCO"
   dotnet user-secrets set "ConnectionStrings:Test" "Host=localhost;Port=5432;Database=dw_ops_test;Username=dwops;Password=SENHA_DO_BANCO"
   ```
   **Nunca** aponte o desenvolvimento para `dw_ops` (o banco de uso).
4. Rodar: `dotnet run --project server/DwOps.Api` (porta 5080) e `npm run dev`. Testes: `dotnet test`
   dentro de `server/` (com o servidor de desenvolvimento parado).
5. O Claude Code lê o `CLAUDE.md` e, por ele, a memória do projeto em `.claude/memoria/`.

## 10. Problemas comuns

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| HTTP **500.19** | Hosting Bundle faltando ou instalado antes do IIS | instalar/reparar o Hosting Bundle 10 e reiniciar o IIS |
| HTTP **500.30** (app não iniciou) | conexão do banco errada, banco parado, variável faltando | ver o **Visualizador de Eventos › Aplicativo**; se preciso, ligar `stdoutLogEnabled="true"` no `web.config` do site (criar a pasta `logs` com escrita para o pool) e **desligar** depois |
| HTTP **404.13** ao enviar arquivo | limite do IIS | conferir se o `web.config` do pacote foi copiado |
| Câmera não abre no celular | site sem HTTPS ou certificado não confiável | usar o endereço https com o certificado da empresa |
| Todos desconectados após reiniciar | pool sem perfil de usuário | passo 4.3 (Carregar Perfil do Usuário = True) |

## Fontes conferidas (2026-12-07)

- Hospedar ASP.NET Core no IIS: <https://learn.microsoft.com/aspnet/core/host-and-deploy/iis/?view=aspnetcore-10.0>
- Hosting Bundle do .NET 10: <https://dotnet.microsoft.com/download/dotnet/10.0>
- web.config e o ASP.NET Core Module: <https://learn.microsoft.com/aspnet/core/host-and-deploy/iis/web-config?view=aspnetcore-10.0>
- Limite de envio no IIS e no ASP.NET Core: <https://learn.microsoft.com/aspnet/core/mvc/models/file-uploads?view=aspnetcore-10.0>
- Onde ficam as chaves do login no IIS: <https://learn.microsoft.com/aspnet/core/security/data-protection/configuration/default-settings?view=aspnetcore-10.0>
- Variáveis de ambiente do pool (appcmd): <https://learn.microsoft.com/iis/configuration/system.applicationhost/applicationpools/add/environmentvariables/>
- Câmera só com HTTPS: <https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia>
- pg_dump: <https://www.postgresql.org/docs/18/app-pgdump.html>
- Erros 500.30 e logs: <https://learn.microsoft.com/aspnet/core/test/troubleshoot-azure-iis?view=aspnetcore-10.0>
