import type { Language } from '../i18n/context'

/**
 * HISTÓRICO DE VERSÕES (versionamento semântico — regra no CLAUDE.md).
 * Toda modificação entregue entra aqui, NO TOPO, com os textos nos 3 idiomas,
 * e o "version" do package.json acompanha o número da primeira versão da lista.
 *
 *   novo     → funcionalidade nova     (sobe MINOR)
 *   ajuste   → mudança/ajuste pequeno  (sobe PATCH)
 *   correcao → correção de erro        (sobe PATCH)
 */
export type ChangeType = 'novo' | 'ajuste' | 'correcao'

export interface Change {
  type: ChangeType
  text: Record<Language, string>
}

export interface Release {
  version: string
  /** Data da entrega, AAAA-MM-DD. */
  date: string
  changes: Change[]
}

export const RELEASES: Release[] = [
  {
    version: '0.33.1',
    date: '2026-12-07',
    changes: [
      {
        type: 'ajuste',
        text: {
          'pt-BR':
            'Servidor pronto para ser instalado no IIS do servidor da empresa: arquivos de até 50 MB também passam pelo IIS, e o passo a passo da instalação, do backup e da atualização ficou registrado no projeto',
          en: 'Server ready to be installed on the company server’s IIS: files up to 50 MB also go through IIS, and the step-by-step for installing, backing up and updating is now recorded in the project',
          'zh-TW': '伺服器已可安裝在公司伺服器的 IIS 上：最大 50 MB 的檔案也能透過 IIS 上傳，安裝、備份與更新的步驟也已記錄在專案中',
        },
      },
    ],
  },
  {
    version: '0.33.0',
    date: '2026-12-07',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Operação › Estoque, aba Ativos de TI: os equipamentos dos lotes (menos notebook e MacBook) entram sozinhos quando o lote passa de Testes + Grade. Resumo no topo, bipar serial, pesquisa, filtros, visão por tipo e modelo (quantidades), histórico de cada item e exportação da lista para Excel',
          en: 'Operations › Stock, IT assets tab: batch devices (except notebooks and MacBooks) come in on their own when the batch moves past Testing + Grading. Summary at the top, serial scanning, search, filters, a by-type-and-model view (quantities), each item’s history and Excel export of the list',
          'zh-TW':
            '「作業 › 庫存」的「IT 資產」分頁：批次通過「測試 + 分級」後，其設備（筆記型電腦與 MacBook 除外）會自動入庫。上方有摘要，可掃描序號、搜尋、篩選、依類型與型號檢視數量、查看每個項目的歷程，並將清單匯出成 Excel',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Situação no estoque: Em estoque → Reservado → Saiu, com o destino (Vendido, Reciclagem/Descarte, Re-uso, Destruição ou Outros). Reservar e dar saída aceitam parte de uma quantidade. Dar saída pede a permissão especial "Dar saída do estoque" no cargo (conferida também no servidor)',
          en: 'Stock status: In stock → Reserved → Gone, with the destination (Sold, Recycling/Disposal, Reuse, Destruction or Other). Reserving and removing accept part of a quantity. Removing from stock needs the special role permission "Remove from stock" (also checked on the server)',
          'zh-TW':
            '庫存狀態：在庫 → 已保留 → 已出庫，並記錄去向（售出、回收／報廢、再利用、銷毀或其他）。保留與出庫可只處理部分數量。出庫需要職位的特殊權限「辦理出庫」（伺服器也會檢查）',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Entrada manual no estoque: ativo ou quantidade sem lote no sistema, com data de hoje para trás. Só o tipo e a quantidade são obrigatórios; com serial, a quantidade é 1',
          en: 'Manual stock entry: an asset or quantity with no batch in the system, dated today or earlier. Only type and quantity are required; with a serial, the quantity is 1',
          'zh-TW': '手動入庫：系統中沒有批次的資產或數量，日期為今天或更早。只有類型與數量為必填；有序號時數量為 1',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Aba Pallets: pallets DW-0001, DW-0002…, com o que tem em cada um, bipar itens para pôr no pallet e a folha A4 deitada para imprimir (só identificação, ou identificação + resumo em letras grandes). O QR Code da folha abre a página do pallet no sistema. Folha e situações também no Guia visual',
          en: 'Pallets tab: pallets DW-0001, DW-0002…, with what is on each one, scanning items onto the pallet and the landscape A4 sheet to print (identification only, or identification + summary in large letters). The sheet’s QR code opens the pallet page in the system. Sheet and statuses also in the Visual guide',
          'zh-TW':
            '「棧板」分頁：棧板 DW-0001、DW-0002…，顯示每個棧板上的內容，可掃描項目放上棧板，並列印橫向 A4 標示單（只有識別，或識別 + 大字摘要）。標示單上的 QR Code 會開啟系統中的棧板頁面。標示單與狀態也已加入視覺指南',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR':
            'Lotes: só notebooks e MacBooks seguem para Limpeza e Fotos; os outros equipamentos saem do lote em Testes + Grade e vão para o Estoque',
          en: 'Batches: only notebooks and MacBooks go on to Cleaning and Photos; other devices leave the batch at Testing + Grading and go to Stock',
          'zh-TW': '批次：只有筆記型電腦與 MacBook 會繼續進行清潔與拍照；其他設備在「測試 + 分級」後離開批次並進入庫存',
        },
      },
    ],
  },
  {
    version: '0.32.0',
    date: '2026-12-07',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Servidor da empresa (C# / .NET com banco PostgreSQL): os dados de todos os módulos (usuários, cargos, clientes, categorias, dispositivos, SLA, lotes, arquivos e auditoria) ficam nele e são os mesmos para todo mundo, em qualquer computador ou celular. O sistema começou limpo no servidor; os dados de teste que estavam no navegador foram apagados',
          en: 'Company server (C# / .NET with a PostgreSQL database): the data of every module (users, roles, customers, categories, devices, SLA, batches, files and audit log) is kept there and is the same for everyone, on any computer or phone. The system started clean on the server; the test data kept in the browser was deleted',
          'zh-TW':
            '公司伺服器（C# / .NET 搭配 PostgreSQL 資料庫）：所有模組的資料（使用者、職位、客戶、類別、裝置、SLA、批次、檔案與稽核）都保存在伺服器上，每個人在任何電腦或手機看到的都相同。系統在伺服器上從頭開始；原本存在瀏覽器中的測試資料已刪除',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Entrada conferida pelo servidor: a senha nunca fica no navegador, muitas tentativas seguidas são barradas por um minuto e quem é desativado ou excluído sai na hora. As permissões dos cargos também são conferidas no servidor',
          en: 'Sign-in checked by the server: the password never stays in the browser, too many attempts in a row are blocked for a minute and anyone deactivated or deleted is signed out right away. Role permissions are also checked on the server',
          'zh-TW': '登入由伺服器驗證：密碼不會留在瀏覽器中，連續嘗試過多會被封鎖一分鐘，被停用或刪除的人會立即登出。職位權限也會在伺服器上檢查',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Aviso de conexão: sem conexão, as alterações esperam e são enviadas sozinhas quando ela volta; se outra pessoa alterou o mesmo registro ao mesmo tempo, fica a versão dela e a tela avisa (a auditoria só registra o que foi gravado). Também no Guia visual',
          en: 'Connection notice: without a connection, changes wait and are sent on their own when it is back; if someone else changed the same record at the same time, their version is kept and the screen says so (the audit log only records what was saved). Also in the Visual guide',
          'zh-TW': '連線提示：沒有連線時，變更會先等待，連線恢復後自動送出；如果其他人同時修改了同一筆紀錄，會保留對方的版本並在畫面上提示（稽核只記錄已儲存的內容）。也已加入視覺指南',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Tela de entrada avisa quando o servidor não responde; carregando os dados depois de entrar',
          en: 'Sign-in screen says when the server does not respond; loading screen while data arrives after signing in',
          'zh-TW': '登入畫面會在伺服器沒有回應時提示；登入後載入資料時顯示載入畫面',
        },
      },
    ],
  },
  {
    version: '0.31.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Início com painéis em abas: Operação (lotes por etapa, atrasados ou em risco, parados e quem está com o quê), Produção (lotes finalizados, % dentro do SLA e tempo médio por etapa), Qualidade (grades e problemas na conferência), Clientes (por cliente e por categoria) e Desempenho (tempo dos técnicos por etapa e por lote)',
          en: 'Home with dashboards in tabs: Operations (batches by stage, late or at risk, stalled and who is on what), Production (finished batches, % within SLA and average time per stage), Quality (grades and check-in problems), Customers (per customer and per category) and Performance (technician time per stage and per batch)',
          'zh-TW':
            '首頁改為分頁儀表板：作業（各階段批次、延遲或有風險、停滯及誰負責什麼）、產能（已完成批次、符合 SLA 比例與各階段平均時間）、品質（等級與點收問題）、客戶（依客戶與依類別）以及績效（技術人員在各階段與各批次的時間）',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Cargos com permissões especiais: "Mudar a etapa do lote" (avançar, voltar e finalizar) e "Ver o desempenho de todos" (sem ela, cada um vê só o seu). O Administrador sempre tem as duas; as mudanças vão para a auditoria',
          en: 'Roles with special permissions: "Change the batch stage" (advance, return and finish) and "See everyone’s performance" (without it, each person only sees their own). The Administrator always has both; changes go to the audit log',
          'zh-TW': '職位新增特殊權限：「變更批次階段」（推進、退回與完成）以及「查看所有人的績效」（沒有此權限時只能看到自己的）。管理員一律擁有兩者；變更會記錄到稽核',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Guia visual: componente Barras e a regra das permissões especiais',
          en: 'Visual guide: Bars component and the special permissions rule',
          'zh-TW': '視覺指南：長條元件與特殊權限的規則',
        },
      },
      {
        type: 'correcao',
        text: {
          'pt-BR':
            'Celular: abas mostram sempre a aba aberta, código de lote não quebra a linha e o Guia visual não fica mais largo que a tela',
          en: 'Mobile: tabs always show the open tab, batch codes no longer wrap and the visual guide is no longer wider than the screen',
          'zh-TW': '手機：分頁一律顯示目前開啟的分頁，批次代碼不再換行，視覺指南也不再比螢幕寬',
        },
      },
    ],
  },
  {
    version: '0.30.2',
    date: '2026-12-06',
    changes: [
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Planilha do Estoque: informação que o equipamento não tem também sai como "-" (coluna "Deixar em branco" continua vazia)',
          en: 'Stock spreadsheet: details the device does not have also show as "-" ("Leave blank" columns stay empty)',
          'zh-TW': '庫存試算表：設備沒有的資料也會顯示為「-」（「保留空白」的欄位仍為空白）',
        },
      },
    ],
  },
  {
    version: '0.30.1',
    date: '2026-12-06',
    changes: [
      {
        type: 'ajuste',
        text: {
          'pt-BR':
            'Planilha do pré-set: informação que o equipamento não tem sai como "-" em vez de ficar vazia (coluna "Deixar em branco" continua vazia; a do Estoque não muda)',
          en: 'Preset spreadsheet: details the device does not have show as "-" instead of an empty cell ("Leave blank" columns stay empty; the stock spreadsheet does not change)',
          'zh-TW': '預設的試算表：設備沒有的資料會顯示為「-」，不再留空（「保留空白」的欄位仍為空白；庫存試算表不變）',
        },
      },
    ],
  },
  {
    version: '0.30.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Planilha do pré-set sai só com as colunas marcadas: as outras são apagadas do arquivo, como "Excluir coluna" no Excel (larguras, mesclagens, validações, comentários e fórmulas acompanham)',
          en: 'A preset’s spreadsheet keeps only the checked columns: the others are deleted from the file, like "Delete column" in Excel (widths, merges, validations, comments and formulas follow along)',
          'zh-TW': '預設的試算表只保留勾選的欄位：其他欄位會從檔案中刪除，如同 Excel 的「刪除欄」（欄寬、合併儲存格、資料驗證、註解與公式會一併調整）',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Planilhas geradas: o Excel recalcula as fórmulas do modelo ao abrir o arquivo',
          en: 'Generated spreadsheets: Excel recalculates the template’s formulas when the file is opened',
          'zh-TW': '產生的試算表：Excel 開啟檔案時會重新計算範本中的公式',
        },
      },
    ],
  },
  {
    version: '0.29.1',
    date: '2026-12-06',
    changes: [
      {
        type: 'ajuste',
        text: {
          'pt-BR':
            'Observação das planilhas: bloqueio respondido Sim aparece com o texto da pergunta (ex.: "Senha na BIOS" em vez de "Bloqueio de BIOS")',
          en: 'Spreadsheet notes: a lock answered Yes shows the question text (e.g. "BIOS password" instead of "BIOS lock")',
          'zh-TW': '試算表備註：回答「是」的鎖定會顯示問題文字（例如「BIOS 有密碼」而非「BIOS 鎖定」）',
        },
      },
    ],
  },
  {
    version: '0.29.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Pré-sets com etapa: cada pré-set da categoria de clientes diz em que etapa do lote a planilha é gerada e o que vai em cada coluna (dados do dispositivo, idioma e perguntas da observação)',
          en: 'Presets with a stage: each customer category preset says at which batch stage its spreadsheet is generated and what goes in each column (device data, language and the questions in the notes)',
          'zh-TW': '預設含階段：每個客戶類別的預設會指定在批次的哪個階段產生試算表，以及每一欄要填入的內容（裝置資料、語言與備註中的問題）',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Planilha do Estoque: um modelo único para todos os clientes, configurado em Categorias de clientes, com as categorias de dispositivo que entram e o que vai em cada coluna',
          en: 'Stock spreadsheet: one template for every customer, set up in Customer categories, with the device categories it includes and what goes in each column',
          'zh-TW': '庫存試算表：所有客戶共用一個範本，在「客戶類別」中設定，包含納入的裝置類別與每一欄的內容',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Cartão Planilhas no lote: baixa o modelo preenchido com os equipamentos a partir da etapa de cada planilha; a observação traz só os problemas, em português e em inglês',
          en: 'Spreadsheets card in the batch: downloads the template filled with the devices once the batch reaches each spreadsheet’s stage; the notes show only the problems, in Portuguese and in English',
          'zh-TW': '批次中的「試算表」卡片：批次到達各試算表的階段後，可下載填好設備的範本；備註只列出問題，分葡萄牙文與英文',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Guia visual: componente Associação de colunas',
          en: 'Style guide: Column mapping component',
          'zh-TW': '視覺指南：欄位對應元件',
        },
      },
    ],
  },
  {
    version: '0.28.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Tocar na foto já tirada (etapa Fotos) abre a foto em tela cheia, com fundo escuro, para conferir os detalhes: zoom com dois dedos, roda do mouse, toque duplo ou os botões + e −; com zoom, arrastar move a foto.',
          en: 'Tapping a taken photo (Photos stage) opens it full screen on a dark background to check the details: zoom with two fingers, the mouse wheel, a double tap or the + and − buttons; when zoomed, dragging moves the photo.',
          'zh-TW': '點一下已拍的照片（拍照階段）會以深色背景全螢幕開啟，方便查看細節：可用兩指、滑鼠滾輪、點兩下或 + 與 − 按鈕縮放；放大後拖曳可移動照片。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Guia visual: novo “Visualizador de foto”, e o “Espaço de foto” ganhou a regra de abrir a foto com zoom.',
          en: 'Visual guide: new “Photo viewer”, and the “Photo slot” now has the rule for opening the photo with zoom.',
          'zh-TW': '視覺指南：新增「照片檢視器」，「照片欄位」新增以縮放開啟照片的規則。',
        },
      },
    ],
  },
  {
    version: '0.27.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Etapa Fotos pelo celular: o botão “Escanear QR Code” abre a câmera e lê a etiqueta (ou digita-se o serial). Abre a janela do equipamento com o cronômetro e os 3 espaços de foto; tocar em cada um abre a câmera nativa do celular.',
          en: 'Photos stage on the phone: the “Scan QR code” button opens the camera and reads the label (or you type the serial). It opens the device window with the timer and the 3 photo slots; tapping each one opens the phone native camera.',
          'zh-TW': '用手機進行拍照階段：「掃描 QR Code」按鈕會開啟相機讀取標籤（或輸入序號），並開啟含計時器與 3 個照片欄位的設備視窗；點一下各欄位即可開啟手機原生相機。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'As 3 fotos têm ordem e descrição em destaque: BIOS (serial, processador e RAM), BIOS (SSD) e tampa traseira (serial e patrimônio). No MacBook: como entrar na Recuperação do macOS, os 3 comandos do Terminal e o Utilitário de Disco.',
          en: 'The 3 photos have an order and a highlighted description: BIOS (serial, processor and RAM), BIOS (SSD) and bottom cover (serial and asset tag). On MacBooks: how to enter macOS Recovery, the 3 Terminal commands and Disk Utility.',
          'zh-TW': '3 張照片有固定順序與醒目說明：BIOS（序號、處理器與 RAM）、BIOS（SSD）與背蓋（序號與資產標籤）。MacBook：如何進入 macOS 復原、3 個終端機指令與磁碟工具程式。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Sair antes das 3 fotos pede confirmação e pausa o cronômetro; escanear de novo volta de onde parou. Só notebooks e MacBooks de grade AA, A e A- passam pelas Fotos, e o lote só avança com as 3 fotos de todos eles.',
          en: 'Leaving before the 3 photos asks for confirmation and pauses the timer; scanning again continues where it stopped. Only laptops and MacBooks with grade AA, A and A- go through Photos, and the lot only moves on with the 3 photos of all of them.',
          'zh-TW': '拍完 3 張照片前離開會要求確認並暫停計時器；再次掃描即可從停止處繼續。只有 AA、A 與 A- 級的筆記型電腦和 MacBook 會經過拍照階段，且全部拍齊 3 張照片後批次才能前進。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Para testar no celular: “npm run dev:celular” abre o sistema na rede com https (certificado de teste). Guia visual: “Leitor de QR Code (câmera)” e “Espaço de foto”.',
          en: 'To test on the phone: “npm run dev:celular” opens the system on the network with https (test certificate). Visual guide: “QR code reader (camera)” and “Photo slot”.',
          'zh-TW': '在手機上測試：「npm run dev:celular」會以 https（測試憑證）在網路上開啟系統。視覺指南：新增「QR Code 讀取器（相機）」與「照片欄位」。',
        },
      },
    ],
  },
  {
    version: '0.26.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Ponto de interrogação ao lado da escolha de grade: ao passar o mouse (ou tocar, no celular) abre a tabela do que cada grade quer dizer (estético, funcional e destino). Clicar deixa a tabela aberta.',
          en: 'Question mark next to the grade choice: hovering (or tapping, on the phone) opens the table of what each grade means (cosmetic, functional and destination). Clicking keeps the table open.',
          'zh-TW': '等級選擇旁新增問號：滑鼠移到上方（手機上則點一下）會開啟各等級的說明表（外觀、功能與去向）。點一下可讓表格保持開啟。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Equipamentos de grade B, C e D não passam por Limpeza e Fotos: bipar a etiqueta deles nessas etapas é bloqueado, com o aviso de que não se enquadram na categoria A. Eles ficam esperando o Estoque, e a contagem da etapa só considera os de grade AA, A e A-.',
          en: 'Grade B, C and D devices skip Cleaning and Photos: scanning their label in these stages is blocked, with a warning that they do not fit category A. They wait for Stock, and the stage count only considers grades AA, A and A-.',
          'zh-TW': 'B、C、D 級設備不經過清潔與拍照：在這些階段掃描其標籤會被阻擋，並提示不屬於 A 類。它們會等待進入庫存，階段計數只計算 AA、A 與 A- 級。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Instalação do SO: o card para registrar se a instalação deu certo saiu (o cronômetro da etapa continua).',
          en: 'OS installation: the card to record whether the installation worked was removed (the stage timer stays).',
          'zh-TW': '作業系統安裝：移除記錄安裝是否成功的卡片（階段計時器保留）。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Etiqueta impressa um equipamento por vez: saiu o botão “Imprimir etiquetas” (todas do lote) do card do cronômetro; fica o “Imprimir etiqueta” no menu de cada equipamento. Guia visual: nova parte “Ajuda (?)”.',
          en: 'Labels printed one device at a time: the “Print labels” button (whole lot) left the timer card; “Print label” stays in each device menu. Visual guide: new “Help (?)” part.',
          'zh-TW': '標籤一次列印一台設備：計時器卡片移除「列印標籤」（整個批次）按鈕，保留各設備選單中的「列印標籤」。視覺指南：新增「說明（?）」區塊。',
        },
      },
    ],
  },
  {
    version: '0.25.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Cronômetro por equipamento nas etapas Sanitização + Validação, Instalação do SO, Testes + Grade, Limpeza e Fotos: no card “Cronômetro da etapa”, bipar a etiqueta começa o cronômetro e bipar de novo para. Vários rodam ao mesmo tempo, com quem começou, e sair da tela não para nada.',
          en: 'Per-device timer in the Sanitization + Validation, OS installation, Tests + Grade, Cleaning and Photos stages: in the “Stage timer” card, scanning the label starts the timer and scanning it again stops it. Several run at the same time, with who started them, and leaving the screen does not stop anything.',
          'zh-TW': '資料抹除 + 驗證、作業系統安裝、測試 + 分級、清潔與拍照階段新增每台設備的計時器：在「階段計時器」卡片掃描標籤開始計時，再掃描一次停止。可同時進行多台並顯示開始者，離開畫面也不會停止。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Etiqueta do equipamento para impressora térmica (QR Code com o serial, marca e modelo e o lote): “Imprimir etiquetas” no card do cronômetro (todas do lote) ou “Imprimir etiqueta” no menu do equipamento. O tamanho da etiqueta fica guardado no computador (começa em 50 × 25 mm).',
          en: 'Device label for a thermal printer (QR code with the serial, brand and model, and the lot): “Print labels” in the timer card (whole lot) or “Print label” in the device menu. The label size is saved on the computer (starts at 50 × 25 mm).',
          'zh-TW': '熱感印表機用的設備標籤（含序號的 QR Code、品牌與型號以及批次）：在計時器卡片中按「列印標籤」（整個批次），或在設備選單中按「列印標籤」。標籤尺寸會儲存在電腦上（預設 50 × 25 mm）。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Janela do equipamento: o cronômetro do topo mostra o tempo da etapa atual (o da conferência só na conferência), e a nova parte “Tempo por etapa” mostra o tempo de cada etapa, com o botão para começar ou parar.',
          en: 'Device window: the timer at the top shows the time of the current stage (check-in time only during check-in), and the new “Time per stage” part shows each stage time, with a button to start or stop.',
          'zh-TW': '設備視窗：上方計時器顯示目前階段的時間（點收時間只在點收階段顯示），新增「各階段時間」區塊顯示每個階段的時間，並可開始或停止計時。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'O lote não avança nem volta de etapa com cronômetro rodando. Guia visual: “Etiqueta do equipamento” e “Cronômetros em andamento”.',
          en: 'The lot does not move forward or back a stage with a timer running. Visual guide: “Device label” and “Running timers”.',
          'zh-TW': '有計時器進行中時，批次無法前進或退回階段。視覺指南：新增「設備標籤」與「進行中的計時器」。',
        },
      },
    ],
  },
  {
    version: '0.24.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Etapa Instalação do SO: registre, para o lote todo, se a instalação deu certo ou não, com uma observação. É opcional: o lote avança sem o registro.',
          en: 'OS installation stage: record, for the whole lot, whether the installation worked, with a note. It is optional: the lot moves on without it.',
          'zh-TW': '作業系統安裝階段：為整個批次記錄安裝是否成功，並可加上備註。此為選填：沒有記錄也可以進入下一階段。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Etapa Testes + Grade: bipe o serial ou IMEI e a janela mostra as informações do equipamento à esquerda e a grade (AA, A, A-, B, C ou D) à direita. Teclas 1 a 6 escolhem; bipar o próximo confirma e abre o seguinte; Enter vazio confirma e fecha. O lote só avança com todos os equipamentos gradeados.',
          en: 'Tests + Grade stage: scan the serial or IMEI and the window shows the device information on the left and the grade (AA, A, A-, B, C or D) on the right. Keys 1 to 6 pick; scanning the next one confirms and opens it; empty Enter confirms and closes. The lot only moves on with every device graded.',
          'zh-TW': '測試 + 分級階段：掃描序號或 IMEI，視窗左側顯示設備資訊，右側選擇等級（AA、A、A-、B、C 或 D）。按 1 到 6 選擇；掃描下一台會確認並開啟下一台；空白 Enter 確認並關閉。所有設備都評等後批次才能進入下一階段。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Lista de equipamentos: coluna e filtro da grade (a partir da etapa Testes + Grade) e a opção “Gradear” no menu de cada equipamento. O espaço do relatório da ferramenta de testes já aparece na janela, aguardando o relatório.',
          en: 'Device list: grade column and filter (from the Tests + Grade stage on) and the “Grade” option in each device menu. The space for the test tool report already shows in the window, waiting for the report.',
          'zh-TW': '設備清單：等級欄位與篩選（自測試 + 分級階段起），以及每台設備選單中的「評等」選項。視窗中已預留測試工具報告的位置，等待報告。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Guia visual: nova regra “Escolha de grade”.',
          en: 'Visual guide: new “Grade choice” rule.',
          'zh-TW': '視覺指南：新增「等級選擇」規則。',
        },
      },
    ],
  },
  {
    version: '0.23.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Componentes na conferência: abaixo das verificações, a parte “Componentes” pergunta se o equipamento tem SSD e se tem memória RAM (começam em Sim). A lista de equipamentos ganha a coluna Componentes, com “Sem SSD” e “Sem RAM”, e o filtro dela.',
          en: 'Components in the check-in: below the checks, the “Components” part asks whether the device has an SSD and RAM (they start as Yes). The device list gets the Components column, with “No SSD” and “No RAM”, and its filter.',
          'zh-TW': '點收新增零件：在檢查項目下方的「零件」區塊詢問設備是否有 SSD 與記憶體（RAM），預設為「是」。設備清單新增「零件」欄，顯示「無 SSD」、「無 RAM」，並可篩選。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Equipamento sem SSD não entra na conta dos documentos de sanitização nem da validação (aparece “Não se aplica”); documento com o serial dele vai para conferir.',
          en: 'A device without SSD does not count for the sanitization documents or the validation (it shows “Not applicable”); a document with its serial goes to review.',
          'zh-TW': '沒有 SSD 的設備不計入資料抹除文件與驗證（顯示「不適用」）；帶有其序號的文件會放入待確認。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Equipamento que não liga mostra só “Liga?” e os componentes. Se o serial da BIOS não confere com a tampa traseira, aparece a pergunta se a etiqueta com o serial correto foi colada na tampa.',
          en: 'A device that does not power on only shows “Powers on?” and the components. If the BIOS serial does not match the back cover, a question asks whether a label with the correct serial was stuck on the cover.',
          'zh-TW': '無法開機的設備只顯示「可以開機？」與零件。若 BIOS 序號與背蓋不符，會詢問是否已在背蓋貼上正確序號的標籤。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'MDM saiu das categorias de dispositivo (não é verificado por enquanto); a pergunta continua em Cadastros › Dispositivos para voltar quando precisar. Os cadastros já gravados são atualizados sozinhos.',
          en: 'MDM was removed from the device categories (not checked for now); the question stays in Master data › Devices to come back when needed. Saved records are updated automatically.',
          'zh-TW': 'MDM 已從設備類別中移除（目前不檢查）；問題仍保留在基本資料 › 設備中，需要時可再加回。已儲存的資料會自動更新。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Cadastro de perguntas: nova opção “É um componente do equipamento”, com o nome do componente.',
          en: 'Question form: new option “It is a device component”, with the component name.',
          'zh-TW': '問題設定：新增「這是設備的零件」選項與零件名稱。',
        },
      },
      {
        type: 'correcao',
        text: {
          'pt-BR': 'Ao importar arquivos (ex.: a validação), a página não sobe mais deixando uma faixa vazia embaixo do sistema.',
          en: 'When importing files (e.g. the validation), the page no longer shifts up leaving an empty strip below the system.',
          'zh-TW': '匯入檔案時（例如驗證），頁面不再上移而在系統下方留下空白。',
        },
      },
    ],
  },
  {
    version: '0.22.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Documentos de sanitização na etapa Sanitização + Validação: no lugar do card de conferência, importa vários PDF, JSON e XML (ZipErase e Blancco) de uma vez. O sistema lê o serial de cada documento e anexa ao equipamento certo (2 por equipamento); o que não der para anexar fica em “Documentos para conferir”, para escolher o equipamento.',
          en: 'Sanitization documents in the Sanitization + Validation stage: instead of the check-in card, import several PDF, JSON and XML files (ZipErase and Blancco) at once. The system reads the serial in each document and attaches it to the right device (2 per device); what cannot be attached goes to “Documents to review”, to choose the device.',
          'zh-TW': '在「資料抹除 + 驗證」階段上傳資料抹除文件：取代點收卡片，可一次匯入多個 PDF、JSON 與 XML（ZipErase 與 Blancco）。系統會讀取每份文件的序號並附加到對應設備（每台 2 份）；無法附加的會放在「待確認文件」，由使用者選擇設備。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'SSD sanitizado em outro equipamento: no menu do equipamento que não liga, “Anexar documentos de SSD sanitizado em outro equipamento” envia os documentos direto para ele, mesmo vindo com o serial do outro, e marca isso no documento. Na importação geral, equipamento que já tem os 2 documentos não recebe um terceiro.',
          en: 'SSD sanitized in another device: in the menu of the device that does not turn on, “Attach documents of SSD sanitized in another device” sends the documents straight to it, even with the other device’s serial, and marks this on the document. In the general import, a device that already has both documents does not get a third.',
          'zh-TW': '在另一台設備上抹除的 SSD：在無法開機的設備選單中，「附加在另一台設備上抹除的 SSD 文件」會將文件直接附加到該設備，即使文件上是另一台的序號，並在文件上標示。一般匯入時，已有 2 份文件的設備不會再收到第 3 份。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Validação da sanitização: card bloqueado até todos os equipamentos terem os 2 documentos; depois pede o relatório de 5% dos equipamentos (arredondando para cima), um arquivo por equipamento. Com os documentos e a validação completos, o lote pode avançar de etapa.',
          en: 'Sanitization validation: a locked card until every device has both documents; then it asks for the report of 5% of the devices (rounded up), one file per device. With the documents and validation complete, the batch can move on to the next stage.',
          'zh-TW': '資料抹除驗證：在所有設備都有 2 份文件前為鎖定狀態；之後需上傳 5% 設備（無條件進位）的報告，每台設備一個檔案。文件與驗證完成後，批次才能進入下一階段。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Depois das etapas de conferência, o card de bipar some; um equipamento que ficou de fora entra pelo botão “Adicionar equipamento”, entre “Voltar etapa” e “Avançar”. A lista de equipamentos ganha a coluna Sanitização e a opção “Documentos”.',
          en: 'After the check-in stages, the scan card goes away; a device that was left out comes in through the “Add device” button, between “Return stage” and “Advance”. The device list gets the Sanitization column and the “Documents” option.',
          'zh-TW': '點收階段結束後，掃描卡片會隱藏；遺漏的設備可透過「退回階段」與「前進」之間的「新增設備」按鈕加入。設備清單新增「資料抹除」欄位與「文件」選項。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Linha do tempo: as etapas que já passaram ficam verdes, com ✓ e “Concluída”.',
          en: 'Timeline: stages already done turn green, with ✓ and “Done”.',
          'zh-TW': '時間軸：已經過的階段以綠色顯示，附 ✓ 與「已完成」。',
        },
      },
      {
        type: 'correcao',
        text: {
          'pt-BR': 'Marca e modelo seguem o padrão ao salvar: “LATIude 7320” vira “Latitude 7320”, mantendo nomes conhecidos como ThinkPad, EliteBook e MacBook.',
          en: 'Brand and model follow the standard when saved: “LATIude 7320” becomes “Latitude 7320”, keeping known names such as ThinkPad, EliteBook and MacBook.',
          'zh-TW': '品牌與型號在儲存時會套用標準格式：「LATIude 7320」會變成「Latitude 7320」，並保留 ThinkPad、EliteBook、MacBook 等已知名稱。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Guia visual: regras da parte bloqueada e da importação de vários arquivos.',
          en: 'Visual guide: rules for the locked section and for importing several files.',
          'zh-TW': '視覺指南：鎖定區塊與一次匯入多個檔案的規則。',
        },
      },
    ],
  },
  {
    version: '0.21.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Excluir equipamento conferido: na lista de equipamentos do lote, o menu de ações tem “Excluir”, com confirmação. O que o equipamento tinha fica registrado na auditoria.',
          en: 'Delete a checked-in device: in the batch device list, the actions menu has “Delete”, with confirmation. What the device had stays recorded in the audit log.',
          'zh-TW': '刪除已點收的設備：在批次的設備清單中，操作選單有「刪除」並需確認。設備原本的內容會保留在稽核紀錄中。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Nova etapa COD, antes do Estoque.',
          en: 'New COD stage, before Stock.',
          'zh-TW': '新增 COD 階段，位於庫存之前。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Etapas padrão por categoria de cliente (Cadastros › Categorias de clientes): ITAD passa por todas menos COD; DMD por todas menos Aguardar Cliente e COD; Destruição só por Conferência, COD e Estoque. Dá para mudar em cada categoria.',
          en: 'Default stages per customer category (Master data › Customer categories): ITAD goes through all except COD; DMD through all except Awaiting Customer and COD; Destruction only through Inspection, COD and Stock. It can be changed in each category.',
          'zh-TW': '每個客戶類別的預設階段（基本資料 › 客戶類別）：ITAD 經過 COD 以外的所有階段；DMD 經過等待客戶與 COD 以外的所有階段；銷毀只經過核對、COD 與庫存。可在各類別中變更。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Etapas do lote: ao cadastrar ou editar um lote, dá para escolher por quais etapas ele passa (vem marcado o padrão da categoria do cliente). Conferência e Estoque são obrigatórias, e as etapas que o lote já passou não mudam. A linha do tempo, os botões de etapa e o SLA seguem só as etapas do lote.',
          en: 'Batch stages: when registering or editing a batch, you can choose which stages it goes through (the customer category default comes checked). Inspection and Stock are mandatory, and stages the batch is already past cannot change. The timeline, the stage buttons and the SLA follow only the batch stages.',
          'zh-TW': '批次階段：登記或編輯批次時，可選擇批次要經過哪些階段（預設勾選客戶類別的階段）。核對與庫存為必要階段，批次已經過的階段無法變更。時間軸、階段按鈕與 SLA 只依照批次的階段。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR':
            'SLA › Metas: com “Soma das etapas”, a meta global aparece para cada categoria de cliente, somando só as etapas padrão dela. Lotes cadastrados antes desta versão passam por todas as etapas menos COD.',
          en: 'SLA › Targets: with “Sum of the stages”, the overall target is shown for each customer category, adding only its default stages. Batches registered before this version go through all stages except COD.',
          'zh-TW': 'SLA › 目標：選擇「各階段總和」時，會依每個客戶類別顯示整體目標，只加總該類別的預設階段。此版本之前登記的批次會經過 COD 以外的所有階段。',
        },
      },
    ],
  },
  {
    version: '0.20.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Cronômetro na conferência: no topo da janela do equipamento, ao lado do X, aparece o tempo contando desde que o serial foi bipado. Ao abrir um equipamento já salvo, aparece em cinza o tempo que a conferência levou.',
          en: 'Check-in stopwatch: at the top of the device dialog, next to the X, the time since the serial was scanned is shown counting. When opening a saved device, the time the check-in took is shown in gray.',
          'zh-TW': '點收計時器：設備視窗頂端 X 旁邊會顯示從掃描序號開始的計時。開啟已儲存的設備時，以灰色顯示點收花費的時間。',
        },
      },
      {
        type: 'correcao',
        text: {
          'pt-BR': 'O campo de dia e mês (feriados e férias) não passa mais da largura da tela no tablet.',
          en: 'The day and month field (holidays and vacations) no longer goes past the screen width on tablets.',
          'zh-TW': '日與月欄位（假日與休假）在平板上不再超出畫面寬度。',
        },
      },
    ],
  },
  {
    version: '0.19.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Nova tela Cadastros › SLA: meta de tempo de cada etapa (em horas ou dias úteis), meta global (soma das etapas ou valor próprio), expediente com as pausas, feriados (nacionais, de SP, Carnaval e Corpus Christi já cadastrados) e férias coletivas. O tempo conta só dentro do expediente.',
          en: 'New screen Master data › SLA: time target for each stage (in working hours or days), overall target (sum of the stages or its own value), working hours with breaks, holidays (national, São Paulo, Carnival and Corpus Christi already registered) and company vacations. Time only counts within working hours.',
          'zh-TW': '新畫面 基本資料 › SLA：各階段的時間目標（以工作小時或工作天計）、整體目標（各階段總和或自訂數值）、上班時間與休息時間、假日（已預先登記全國、聖保羅州、嘉年華與基督聖體節）以及公司休假。時間只在上班時間內計算。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Etapas do lote: o Administrador avança o lote para a próxima etapa (ou finaliza, no Estoque) e pode voltar a uma etapa anterior com uma observação obrigatória. A linha do tempo mostra a etapa atual e o tempo útil em cada uma.',
          en: 'Batch stages: the Administrator moves the batch to the next stage (or finishes it, at Stock) and can send it back to a previous stage with a required note. The timeline shows the current stage and the working time in each one.',
          'zh-TW': '批次階段：管理員可將批次推進到下一階段（在庫存階段則完成批次），也可以退回之前的階段並必須填寫備註。時間軸會顯示目前階段以及每個階段的工作時間。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'SLA dos lotes: na aba Informações, o tempo útil de cada etapa com o % da meta, o SLA global e o histórico de etapas; na lista de Lotes, as colunas SLA da etapa e SLA global. Aguardar Cliente congela o SLA global.',
          en: 'Batch SLA: in the Information tab, the working time of each stage with the % of the target, the overall SLA and the stage history; in the Batches list, the Stage SLA and Overall SLA columns. Awaiting Customer freezes the overall SLA.',
          'zh-TW': '批次 SLA：在「資訊」分頁顯示每個階段的工作時間與目標百分比、整體 SLA 以及階段紀錄；在批次清單中新增「階段 SLA」與「整體 SLA」欄。等待客戶期間整體 SLA 暫停計算。',
        },
      },
    ],
  },
  {
    version: '0.18.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Nova tela Cadastros › Dispositivos: cadastre e edite as categorias de equipamento recebidas (com as informações pedidas na conferência) e as perguntas de Sim ou Não, com a ordem, quando cada uma aparece e se a resposta Sim é um bloqueio. Nomes nos 3 idiomas; tudo fica na auditoria.',
          en: 'New screen Master data › Devices: create and edit the equipment categories received (with the information requested in the check-in) and the Yes or No questions, with their order, when each one shows and whether a Yes answer is a lock. Names in the 3 languages; everything is recorded in the audit log.',
          'zh-TW': '新畫面 基本資料 › 裝置：新增與編輯接收的設備類別（以及點收時需填寫的資訊）和是非題，包括順序、何時顯示，以及回答「是」是否代表鎖定。名稱支援 3 種語言；所有變更都會記錄在稽核中。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Lista de equipamentos do lote: nova coluna Bloqueios (BIOS, Autopilot, iCloud, MDM…), com “—” quando não há nenhum, e filtro por bloqueio ou “Sem bloqueio”. Nova pergunta “Tem MDM?” nas categorias com sistema.',
          en: 'Batch device list: new Locks column (BIOS, Autopilot, iCloud, MDM…), showing “—” when there is none, and a filter by lock or “No lock”. New question “Has MDM?” in the categories with an operating system.',
          'zh-TW': '批次設備清單：新增「鎖定」欄（BIOS、Autopilot、iCloud、MDM…），沒有鎖定時顯示「—」，並可依鎖定或「無鎖定」篩選。有作業系統的類別新增問題「有 MDM？」。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Tempo da conferência: ao bipar o serial começa a contar, e termina ao salvar o equipamento (fica guardado para a futura medição de produtividade). Para não perder a conferência, clicar fora da janela não fecha, e Cancelar, X e Esc pedem para confirmar o descarte.',
          en: 'Check-in time: it starts when the serial is scanned and ends when the device is saved (stored for the future productivity metrics). To avoid losing the check-in, clicking outside the dialog does not close it, and Cancel, X and Esc ask to confirm the discard.',
          'zh-TW': '點收時間：掃描序號時開始計時，儲存設備時結束（保存供日後的生產力統計使用）。為避免遺失點收，點擊視窗外不會關閉，「取消」、X 和 Esc 會先要求確認捨棄。',
        },
      },
    ],
  },
  {
    version: '0.17.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Lista dos equipamentos conferidos: clique em qualquer linha (ou no serial) para abrir o equipamento e corrigir. A situação é recalculada com a lista do cliente, e a alteração fica na auditoria.',
          en: 'List of checked devices: click any row (or the serial) to open the device and fix it. The status is recalculated against the customer list, and the change is recorded in the audit log.',
          'zh-TW': '已核對設備清單：點擊任一列（或序號）即可開啟設備並修正。狀態會依客戶清單重新計算，修改也會記錄在稽核中。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'O sistema corrige sozinho o jeito de escrever: serial em maiúsculas, marca só com a primeira letra maiúscula e modelo com cada palavra começando em maiúscula (ao sair do campo e ao salvar).',
          en: 'The system fixes the way details are written: serial in capitals, brand with only the first letter capitalized and model with every word starting with a capital (when leaving the field and when saving).',
          'zh-TW': '系統會自動修正寫法：序號全部大寫，品牌只有第一個字母大寫，型號每個單字的第一個字母大寫（離開欄位及儲存時）。',
        },
      },
    ],
  },
  {
    version: '0.16.1',
    date: '2026-12-06',
    changes: [
      {
        type: 'ajuste',
        text: {
          'pt-BR':
            'Notebook: "Serial da BIOS confere com a tampa traseira?", "Modo AHCI?" e "Secure Boot desativado?" agora só aparecem quando o notebook não tem senha na BIOS.',
          en: 'Laptop: "Does the BIOS serial match the back cover?", "AHCI mode?" and "Secure Boot disabled?" now only show when the laptop has no BIOS password.',
          'zh-TW': '筆記型電腦：「BIOS 序號與背蓋上的相符？」、「AHCI 模式？」和「Secure Boot 已停用？」現在只會在筆電沒有 BIOS 密碼時出現。',
        },
      },
    ],
  },
  {
    version: '0.16.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Planilha do cliente no lote (opcional): ao cadastrar ou editar o lote, importe a lista de dispositivos, indique a aba e as colunas (tipo, serial, IMEI, patrimônio, marca, modelo) e marque os tipos que serão recebidos.',
          en: 'Customer spreadsheet on the batch (optional): when creating or editing a batch, import the device list, choose the sheet and the columns (type, serial, IMEI, asset tag, brand, model) and check the types that will be received.',
          'zh-TW':
            '批次的客戶試算表（選填）：新增或編輯批次時，匯入設備清單，指定工作表與欄位（類型、序號、IMEI、資產編號、品牌、型號），並勾選要收貨的類型。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Conferência na aba Processamento: o lote começa na etapa Conferência; escolha a categoria e digite ou bipe o serial (ou o IMEI). A janela do equipamento já vem preenchida pela planilha do cliente, com as verificações de Sim ou Não de cada categoria.',
          en: 'Inspection on the Processing tab: the batch starts at the Inspection stage; choose the category and type or scan the serial (or IMEI). The device window comes filled in from the customer spreadsheet, with each category’s Yes/No checks.',
          'zh-TW':
            '「處理」分頁中的核對：批次從「核對」階段開始；選擇類別後輸入或掃描序號（或 IMEI）。設備視窗會依客戶試算表自動填入，並附上各類別的「是／否」檢查項目。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Situação de cada equipamento em relação à lista do cliente: Esperado, A mais ou Fora do recebimento. Serial ou IMEI repetido no lote é bloqueado.',
          en: 'Status of each device against the customer list: Expected, Extra or Not being received. A repeated serial or IMEI in the batch is blocked.',
          'zh-TW': '每台設備相對於客戶清單的狀態：預期內、多出或不在收貨範圍。同一批次中重複的序號或 IMEI 會被阻擋。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Lista dos equipamentos conferidos, com pesquisa por serial, IMEI ou patrimônio, filtros por coluna e por período, ordenação clicando no título e 10, 25 ou 50 linhas por página.',
          en: 'List of checked devices, with search by serial, IMEI or asset tag, filters by column and by period, sorting by clicking the header and 10, 25 or 50 rows per page.',
          'zh-TW': '已核對設備清單，可依序號、IMEI 或資產編號搜尋，依欄位與期間篩選，點擊標題排序，每頁 10、25 或 50 筆。',
        },
      },
    ],
  },
  {
    version: '0.15.1',
    date: '2026-12-06',
    changes: [
      {
        type: 'correcao',
        text: {
          'pt-BR': 'Na página do lote, o botão de voltar do mouse (e o do navegador) agora volta para a lista de lotes; o de avançar abre o lote de novo.',
          en: 'On the batch page, the mouse back button (and the browser one) now returns to the batch list; forward opens the batch again.',
          'zh-TW': '在批次頁面中，滑鼠的返回鍵（以及瀏覽器的返回鍵）現在會回到批次清單；前進鍵會再次開啟該批次。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'A linha do tempo da aba Processamento agora é horizontal, da esquerda para a direita; no celular e no tablet ela rola para o lado.',
          en: 'The timeline in the Processing tab is now horizontal, from left to right; on phones and tablets it scrolls sideways.',
          'zh-TW': '處理分頁中的時間軸現在改為由左至右橫向排列；在手機與平板上可左右捲動。',
        },
      },
    ],
  },
  {
    version: '0.15.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Página do lote em duas abas: Informações (dados do lote e histórico de responsáveis) e Processamento, com a linha do tempo dos estágios: Conferência, Aguardar Cliente, Sanitização + Validação, Instalação do SO, Testes + Grade, Limpeza, Fotos e Estoque.',
          en: 'Batch page in two tabs: Information (batch details and history of responsible people) and Processing, with the stage timeline: Inspection, Awaiting Customer, Sanitization + Validation, OS Installation, Testing + Grading, Cleaning, Photos and Stock.',
          'zh-TW': '批次頁面分為兩個分頁：資訊（批次資料與負責人歷程）與處理，處理分頁顯示各階段的時間軸：核對、等待客戶、資料抹除 + 驗證、安裝作業系統、測試 + 分級、清潔、拍照、庫存。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Trava em Usuários e Clientes, ao lado do botão de cadastrar: vem travada ao abrir a tela e, enquanto travada, o cargo (Usuários) e a categoria (Clientes) não podem ser trocados na lista. Um clique destrava ou trava.',
          en: 'Lock in Users and Customers, next to the add button: it is locked when the screen opens and, while locked, the role (Users) and category (Customers) cannot be changed in the list. One click unlocks or locks it.',
          'zh-TW': '「使用者」與「客戶」新增鎖定按鈕，位於新增按鈕旁：開啟畫面時為鎖定狀態，鎖定期間無法在清單中變更職位（使用者）與類別（客戶）。點一下即可解鎖或鎖定。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Guia visual: novas seções Abas, Linha do tempo e Trava.',
          en: 'Visual guide: new Tabs, Timeline and Lock sections.',
          'zh-TW': '視覺指南：新增「分頁」、「時間軸」與「鎖定」章節。',
        },
      },
    ],
  },
  {
    version: '0.14.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Página de cada lote: clicar em qualquer parte da linha (ou no código) abre os dados do lote e o histórico de responsáveis, com os botões de editar e trocar responsável.',
          en: 'A page for each batch: clicking anywhere on the row (or on the code) opens the batch details and the history of responsible people, with the edit and change-responsible buttons.',
          'zh-TW': '每個批次的專屬頁面：點擊列的任何位置（或代碼）即可開啟批次資料與負責人歷程，並提供編輯與更換負責人的按鈕。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Guia visual: regra da linha clicável na Lista e a nova seção “Página de um item”.',
          en: 'Visual guide: clickable-row rule in List and the new “Item page” section.',
          'zh-TW': '視覺指南：清單新增「可點擊的列」規則，並新增「項目頁面」章節。',
        },
      },
    ],
  },
  {
    version: '0.13.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Nova categoria Operação, com a tela Lotes: cadastrar os lotes que chegam (código, cliente, data de chegada e responsável), pesquisar e editar.',
          en: 'New Operations category, with the Batches screen: register arriving batches (code, customer, arrival date and responsible person), search and edit.',
          'zh-TW': '新增「作業」類別與「批次」畫面：登錄到貨批次（代碼、客戶、到貨日期與負責人），並可搜尋與編輯。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Trocar o responsável do lote a qualquer momento; o histórico mostra o período de cada responsável. Tudo fica na auditoria.',
          en: 'Change the batch’s responsible person at any time; the history shows each person’s period. Everything goes to the audit log.',
          'zh-TW': '可隨時更換批次負責人；紀錄會顯示每位負責人的期間。所有變更都會記錄在稽核中。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Cliente com lotes não pode ser excluído, e quem já foi responsável por um lote também não (os dois podem ser desativados).',
          en: 'Customers with batches cannot be deleted, nor can people who have been responsible for a batch (both can be deactivated).',
          'zh-TW': '已有批次的客戶無法刪除，曾擔任批次負責人的使用者也無法刪除（兩者都可以停用）。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Guia visual: campo de data no Formulário, com a regra de uso.',
          en: 'Visual guide: date field in Form, with its usage rule.',
          'zh-TW': '視覺指南：「表單」新增日期欄位及使用規則。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Menus de escolha com lista longa (ex.: muitos clientes) agora rolam dentro do menu, sem sair da tela.',
          en: 'Choice menus with long lists (e.g. many customers) now scroll inside the menu instead of running off the screen.',
          'zh-TW': '選項很多的下拉選單（例如客戶很多時）現在會在選單內捲動，不會超出畫面。',
        },
      },
    ],
  },
  {
    version: '0.12.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Categorias de clientes: botão “Ver quadro” mostra todas as colunas da planilha e em quais pré-sets cada uma é usada, para conferir a seleção (mesmo antes de salvar).',
          en: 'Customer categories: the “View grid” button shows every spreadsheet column and which presets use it, to check the selection (even before saving).',
          'zh-TW': '客戶類別：「檢視總表」按鈕會列出試算表的所有欄位及各欄位用於哪些預設集，方便核對選擇（即使尚未儲存）。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Guia visual: novo componente Quadro de marcação.',
          en: 'Visual guide: new Check grid component.',
          'zh-TW': '視覺指南：新增「勾選總表」元件。',
        },
      },
      {
        type: 'correcao',
        text: {
          'pt-BR': 'Pré-set com uma coluna só aparecia como “1 colunas”; agora mostra “1 coluna”.',
          en: 'A preset with a single column showed “1 columns”; it now shows “1 column”.',
          'zh-TW': '修正只有一欄的預設集在葡萄牙文與英文中的欄數文字（改為單數）。',
        },
      },
    ],
  },
  {
    version: '0.11.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Categorias de clientes: importar o modelo da planilha (.xlsx). O sistema mapeia todas as abas, acha a aba de trabalho e a linha dos títulos e lista as colunas; o arquivo fica guardado para o fim do lote.',
          en: 'Customer categories: import the spreadsheet template (.xlsx). The system maps every sheet, finds the work sheet and the header row and lists the columns; the file is kept for the end of the batch.',
          'zh-TW': '客戶類別：匯入試算表範本（.xlsx）。系統會對應所有工作表，找出作業工作表與標題列並列出欄位；檔案會保留到批次結束時使用。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Pré-sets por categoria, em ordem de etapa do lote (ex.: Recebimento): nome e as colunas usadas; dá para mudar a ordem. Tudo fica na auditoria.',
          en: 'Presets per category, in batch-step order (e.g. Receiving): name and the columns used; the order can be changed. Everything goes to the audit log.',
          'zh-TW': '每個類別的預設集，依批次步驟排序（例如收貨）：名稱與使用的欄位，並可調整順序。所有變更都會記錄在稽核中。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Guia visual: novos componentes Importar arquivo, Lista de marcação e Lista de etapas.',
          en: 'Visual guide: new File import, Checklist and Step list components.',
          'zh-TW': '視覺指南：新增「匯入檔案」、「勾選清單」與「步驟清單」元件。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Nova regra do projeto: quando houver servidor, ele será feito em C# (.NET).',
          en: 'New project rule: when there is a server, it will be built in C# (.NET).',
          'zh-TW': '新的專案規則：日後的伺服器將以 C#（.NET）開發。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Auditoria: Antes e Depois com texto longo agora quebram linha, em vez de esticar a tabela.',
          en: 'Audit log: long Before and After values now wrap instead of stretching the table.',
          'zh-TW': '稽核：變更前與變更後的過長內容現在會換行，不再撐寬表格。',
        },
      },
    ],
  },
  {
    version: '0.10.2',
    date: '2026-12-06',
    changes: [
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'As janelas de confirmação (excluir, redefinir senha) voltaram ao tamanho menor; cadastros e edições continuam grandes.',
          en: 'Confirmation dialogs (delete, reset password) are back to the smaller size; create and edit dialogs stay large.',
          'zh-TW': '確認視窗（刪除、重設密碼）恢復為較小尺寸；新增與編輯視窗維持大尺寸。',
        },
      },
    ],
  },
  {
    version: '0.10.1',
    date: '2026-12-06',
    changes: [
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'As janelas de ações e edição ficaram maiores (até 768 px de largura), com espaço para configurações grandes.',
          en: 'Action and edit dialogs are now larger (up to 768 px wide), with room for large settings.',
          'zh-TW': '操作與編輯視窗變得更大（最寬 768 px），可容納較大的設定內容。',
        },
      },
    ],
  },
  {
    version: '0.10.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR':
            'Novo módulo Cadastros › Categorias de clientes: as categorias ITAD, DMD e Destruição são fixas, mas o nome de cada uma pode ser alterado; a mudança fica na auditoria.',
          en: 'New Master data › Customer categories module: the ITAD, DMD and Destruction categories are fixed, but each name can be changed; the change goes to the audit log.',
          'zh-TW': '新增「基本資料 › 客戶類別」模組：ITAD、DMD 與銷毀類別為固定項目，但可變更各類別的名稱；變更會記錄在稽核中。',
        },
      },
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Nova categoria Cadastros, acima de Administração, com o módulo Clientes: cadastrar, editar o nome, ativar/desativar e excluir.',
          en: 'New Master data category, above Administration, with the Customers module: create, edit the name, activate/deactivate and delete.',
          'zh-TW': '新增「基本資料」類別（位於「管理」上方），含客戶模組：新增、編輯名稱、啟用／停用與刪除。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Categoria do cliente (ITAD, DMD, Destruição) escolhida no cadastro e trocada direto na lista; tudo fica na auditoria.',
          en: 'Customer category (ITAD, DMD, Destruction) chosen when creating and changed directly in the list; everything goes to the audit log.',
          'zh-TW': '客戶類別（ITAD、DMD、銷毀）在新增時選擇，並可直接在清單中變更；所有操作都會記錄在稽核中。',
        },
      },
      {
        type: 'correcao',
        text: {
          'pt-BR': 'No celular, a escolha do idioma no menu do perfil não sai mais da tela.',
          en: 'On phones, the language choice in the profile menu no longer goes off screen.',
          'zh-TW': '在手機上，個人選單中的語言選項不再超出畫面。',
        },
      },
      {
        type: 'correcao',
        text: {
          'pt-BR': 'Ao abrir uma janela pelo menu de ações, o cursor já fica no primeiro campo.',
          en: 'When a dialog opens from the actions menu, the cursor now starts in the first field.',
          'zh-TW': '從操作選單開啟視窗時，游標現在會直接位於第一個欄位。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Nova regra do projeto: toda mudança é testada no celular, no tablet e no computador.',
          en: 'New project rule: every change is tested on phone, tablet and desktop.',
          'zh-TW': '新的專案規則：每項變更都要在手機、平板與電腦上測試。',
        },
      },
    ],
  },
  {
    version: '0.8.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Módulo Administração › Auditoria: cada ação fica registrada com data e hora, quem fez, onde e um resumo de antes e depois.',
          en: 'Administration › Audit module: every action is recorded with date and time, who did it, where, and a before/after summary.',
          'zh-TW': '管理 › 稽核模組：每項操作都會記錄日期時間、執行者、位置，以及變更前後的摘要。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'São registradas a entrada e a saída do sistema e todas as mudanças em usuários e cargos; senhas nunca aparecem.',
          en: 'Sign-in, sign-out and every change to users and roles are recorded; passwords never appear.',
          'zh-TW': '會記錄登入、登出，以及使用者與職位的所有變更；密碼永遠不會顯示。',
        },
      },
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Módulo Administração › Cargos: cadastrar e editar cargos e escolher, módulo por módulo, se cada um tem Sem acesso, Ver ou Editar.',
          en: 'Administration › Roles module: create and edit roles and choose, module by module, whether each one has No access, View or Edit.',
          'zh-TW': '管理 › 職位模組：新增與編輯職位，並逐一設定每個模組為無權限、查看或編輯。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'O menu e as telas seguem as permissões do cargo; quem só pode ver consulta as listas sem cadastrar nem alterar.',
          en: 'The menu and screens follow the role permissions; users with view access see the lists without creating or changing anything.',
          'zh-TW': '選單與畫面依職位權限顯示；僅有查看權限者只能瀏覽清單，無法新增或修改。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': '“Perfil de acesso” passa a se chamar “Cargo” em Usuários.',
          en: '“Access profile” is now called “Role” in Users.',
          'zh-TW': '使用者中的「存取權限」改稱為「職位」。',
        },
      },
      {
        type: 'correcao',
        text: {
          'pt-BR': 'Ícones do menu lateral recolhido ficam na mesma altura do menu aberto.',
          en: 'Collapsed sidebar icons stay at the same height as in the expanded sidebar.',
          'zh-TW': '收合側邊選單的圖示與展開時位於相同高度。',
        },
      },
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Ícone de olho nos campos de senha (entrada e cadastro de usuário) para mostrar ou esconder o que foi digitado.',
          en: 'Eye icon on password fields (sign-in and user registration) to show or hide what was typed.',
          'zh-TW': '密碼欄位（登入與新增使用者）新增眼睛圖示，可顯示或隱藏輸入的內容。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Usuários: o perfil de acesso muda direto na lista, pelo menu de seleção da linha.',
          en: 'Users: the access profile is changed directly in the list, using the row select menu.',
          'zh-TW': '使用者：存取權限可直接在清單中透過該列的下拉選單變更。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Usuários: a janela Editar fica só com nome e login; o perfil continua sendo escolhido no cadastro.',
          en: 'Users: the Edit dialog now has only name and login; the profile is still chosen when creating a user.',
          'zh-TW': '使用者：「編輯」視窗只保留名稱與帳號；新增使用者時仍可選擇權限。',
        },
      },
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Módulo Administração › Usuários: cadastrar, editar, ativar/desativar, redefinir senha e excluir (só quem não tem registros no sistema).',
          en: 'Administration › Users module: create, edit, activate/deactivate, reset password and delete (only users with no records in the system).',
          'zh-TW': '管理 › 使用者模組：新增、編輯、啟用／停用、重設密碼與刪除（僅限系統中沒有資料的使用者）。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Perfis de acesso Administrador, Técnico e Leitura; a entrada confere login e senha dos usuários cadastrados.',
          en: 'Administrator, Technician and Read-only profiles; sign-in checks the login and password of registered users.',
          'zh-TW': '管理員、技術人員與唯讀權限；登入時會檢查已建立使用者的帳號與密碼。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Menu lateral separado por categorias; a categoria Administração só aparece para administradores.',
          en: 'Sidebar grouped by category; the Administration category is shown to administrators only.',
          'zh-TW': '側邊選單依類別分組；「管理」類別僅對管理員顯示。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Menu lateral em verde-escuro, para o logo aparecer melhor.',
          en: 'Dark green sidebar so the logo stands out better.',
          'zh-TW': '側邊選單改為深綠色，讓標誌更清楚。',
        },
      },
      {
        type: 'correcao',
        text: {
          'pt-BR': 'Guia visual voltou a abrir (a tela ficava em branco).',
          en: 'The style guide opens again (the screen was blank).',
          'zh-TW': '視覺指南可再次開啟（先前畫面空白）。',
        },
      },
    ],
  },
  {
    version: '0.4.1',
    date: '2026-12-06',
    changes: [
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Projeto passa a ser guardado no Git, com um registro e uma marcação (tag) para cada versão.',
          en: 'The project is now kept in Git, with one commit and one tag per version.',
          'zh-TW': '專案改用 Git 保存，每個版本各有一次提交與一個標籤。',
        },
      },
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Ícone de versão no menu lateral, que abre o histórico de versões separado por data.',
          en: 'Version icon in the sidebar that opens the version history grouped by date.',
          'zh-TW': '側邊選單新增版本圖示，可開啟依日期分組的版本紀錄。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Seletor de tema e de idioma na tela de entrada.',
          en: 'Theme and language selectors on the sign-in screen.',
          'zh-TW': '登入畫面新增主題與語言選擇。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Menu lateral em verde mais claro; o símbolo do logo ficou sem o fundo branco.',
          en: 'Lighter green sidebar; the logo symbol no longer has a white background.',
          'zh-TW': '側邊選單改為較淺的綠色；標誌圖示不再有白色背景。',
        },
      },
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Regra de versionamento semântico: cada modificação gera uma versão nova.',
          en: 'Semantic versioning rule: every change creates a new version.',
          'zh-TW': '語意化版本規則：每次修改都會產生新版本。',
        },
      },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-06',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Tela de entrada com logo completo e campos Login e Senha.',
          en: 'Sign-in screen with the full logo and Login and Password fields.',
          'zh-TW': '登入畫面，含完整標誌及帳號、密碼欄位。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Menu do perfil com tema (claro, escuro, sistema), idioma e botão Sair.',
          en: 'Profile menu with theme (light, dark, system), language and Sign out.',
          'zh-TW': '個人選單，含主題（淺色、深色、系統）、語言與登出。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Sistema em português, inglês e mandarim tradicional.',
          en: 'System available in Portuguese, English and Traditional Mandarin.',
          'zh-TW': '系統提供葡萄牙文、英文與繁體中文。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Menu lateral verde e recolhível, com dica do nome do módulo ao passar o mouse.',
          en: 'Green, collapsible sidebar with a module-name tooltip on hover.',
          'zh-TW': '綠色可收合側邊選單，滑鼠移過時顯示模組名稱。',
        },
      },
    ],
  },
  {
    version: '0.2.1',
    date: '2026-12-05',
    changes: [
      {
        type: 'ajuste',
        text: {
          'pt-BR': 'Nome do sistema nas telas passa a ser “Data Wipe Operations”.',
          en: 'The system name on screens is now “Data Wipe Operations”.',
          'zh-TW': '畫面上的系統名稱改為「Data Wipe Operations」。',
        },
      },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-05',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Logos da empresa no menu lateral e no ícone da aba.',
          en: 'Company logos in the sidebar and the browser tab icon.',
          'zh-TW': '公司標誌加入側邊選單與瀏覽器分頁圖示。',
        },
      },
      {
        type: 'novo',
        text: {
          'pt-BR': 'Guia visual passa a ser a regra do sistema, com a seção Logo e regras de uso.',
          en: 'The style guide becomes the system rule, with a Logo section and usage rules.',
          'zh-TW': '視覺指南成為系統規範，新增標誌章節與使用規則。',
        },
      },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-05',
    changes: [
      {
        type: 'novo',
        text: {
          'pt-BR': 'Projeto criado do zero, com menu lateral, tela Início e Guia visual.',
          en: 'Project created from scratch, with sidebar, Home screen and Style guide.',
          'zh-TW': '從零建立專案，含側邊選單、首頁與視覺指南。',
        },
      },
    ],
  },
]

/** Versão atual do sistema = a primeira da lista. */
export const APP_VERSION = RELEASES[0].version
