# Servidor em C#: decisões (2026-12-07)

Decidido pelo usuário:
- Servidor em **C# / .NET 10** (LTS) com **PostgreSQL 18** (o usuário pediu PostgreSQL no lugar de SQL
  Server/SQLite). Ordem: servidor primeiro (todos os módulos migrados), depois o Estoque já no servidor.
- Login com usuário e senha **do próprio sistema** (não conta Microsoft).
- Os dados que existiam só no navegador eram de teste: o servidor **começou limpo**, só com os seeds.
  Em 2026-12-07 o banco de desenvolvimento foi apagado e recriado vazio a pedido do usuário.
- O usuário vai instalar o sistema no **servidor da empresa** e continuar o desenvolvimento lá:
  passo a passo em `.claude/IMPLANTACAO.md` (Windows Server + IIS + Hosting Bundle .NET 10 + PostgreSQL 18,
  HTTPS obrigatório por causa da câmera). Desenvolvimento no servidor usa bancos separados
  (`dw_ops_dev`, `dw_ops_test`), nunca o banco de uso `dw_ops`.

Decisões técnicas tomadas pelo Claude (explicadas ao usuário):
- Cada módulo é uma coleção de registros JSON (jsonb) com versão; gravação com `baseVersion` → 409 se
  outra pessoa gravou antes (fica a versão dela).
- Login por cookie (`dwops.auth`, 12 h, renovável), limite de tentativas por minuto
  (`Security:LoginPerMinute`, padrão 10); usuário desativado/excluído sai na hora.
- Permissões conferidas no servidor também (inclusive a especial "Dar saída do estoque").
- Senhas só em hash, numa tabela que nunca vai para o navegador; auditoria com data/hora e autor vindos
  do servidor.
- No computador de desenvolvimento original, as senhas do PostgreSQL de desenvolvimento ficam em
  `%APPDATA%\DwOps\` e as conexões nos user-secrets — **nunca mostrar no chat nem pôr no Git**.
