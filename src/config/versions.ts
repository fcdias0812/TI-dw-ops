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
