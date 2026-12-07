# Estoque e pallets (entregue na v0.33.0, 2026-12-07)

Combinado com o usuário:
- Página **Operação › Estoque**, com duas abas: **Ativos de TI** e **Pallets**.
- Ativos de TI = todos os dispositivos dos lotes **menos notebook e MacBook** (esses vão para um sistema
  próprio pela planilha do Estoque). Entram no estoque quando o lote sai de **Testes + Grade**; não passam
  por Limpeza nem Fotos.
- Funcionalidades: pesquisa/bipar + filtros; situação Em estoque → Reservado → Saiu com destino
  (Vendido, Reciclagem/Descarte, Re-uso interno, Destruição, Outros); local = pallet (o usuário tem
  **planos futuros** para o local); acessórios agrupados por quantidade; resumo no topo; histórico do
  item; exportar Excel da lista; módulo nos Cargos + permissão especial "Dar saída do estoque".
- Pallets: código **DW-xxxx**; folha em **A4 deitado** em duas opções: (1) DW-xxxx + logo + QR Code da
  página do pallet; (2) o mesmo + resumo do conteúdo em letras grandes (para quando o pallet desce para o
  estoque geral da empresa).
- Entrada manual sem lote (datas de hoje para trás): data, código do lote e cliente (texto opcional),
  tipo, marca, modelo, serial opcional, quantidade, grade opcional; obrigatórios só tipo e quantidade.

**Why:** em maio desceram 10 pallets e ninguém sabia onde estavam os produtos.

**How to apply:** pedidos novos do Estoque partem do que existe em `src/pages/estoque/` e
`src/data/EstoqueProvider.tsx`. Itens de lote são derivados (registro `lote:<loteId>:<equipId>` criado só
na primeira mudança); quantidade parcial divide o registro; saída tira do pallet; serial único entre os
que não saíram. Não verificado até 2026-12-07: impressão real da folha no papel.
