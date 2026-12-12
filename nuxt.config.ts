/**
 * 网站支持的语言，整个站点只在这里列一次。新增一种语言：
 * 1. 在下面加一行：code 是网址前缀（/ja/...）和内容里的语言键；
 *    language 是 BCP 47 语言标签，决定日期格式、组件自带文字和 <html lang>；name 显示在语言菜单里。
 *    阿拉伯语等从右往左书写的语言再加 dir: 'rtl'。
 * 2. 新建 i18n/locales/<code>.json 写界面文字，缺的键显示英文。
 * 3. 内容里的多语言字段加上 `<code>: ...`，Markdown 正文加 ::lang{code="<code>"} 块，缺的同样显示英文。
 */
const locales = [
  { code: 'en', language: 'en-US', name: 'English' },
  { code: 'zh', language: 'zh-CN', name: '简体中文' }
]

/** 默认语言：网址不带前缀 */
const defaultLocale = 'en'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/image',
    '@nuxt/ui',
    '@nuxt/content',
    '@vueuse/nuxt',
    'nuxt-og-image',
    '@nuxtjs/i18n'
  ],

  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css'],

  content: {
    experimental: {
      sqliteConnector: 'native'
    }
  },

  ui: {
    eslint: {
      rules: {
        'no-unknown-classes': 'error',
        'no-conflicting-classes': 'error',
        'no-palette-colors': 'error'
      }
    }
  },

  compatibilityDate: '2026-06-30',

  vite: {
    optimizeDeps: {
      // 开发服务器：站内跳转时，浏览器里要解析 Markdown（MDC 组件，如履历、简介里的文字），
      // 解析器依赖的 extend、debug 是 CommonJS 包，必须先经 Vite 预构建，否则解析报错、文字显示不出来。
      // @nuxtjs/mdc 自己登记的 "@nuxtjs/mdc > ..." 在 pnpm 下找不到（它不是本项目的直接依赖），这里经由 @nuxt/content 登记。
      // 只影响 pnpm dev，正式构建不受影响。
      include: [
        'unified',
        'unified > extend',
        'remark-gfm',
        'remark-emoji',
        'remark-mdc',
        'remark-rehype',
        'rehype-raw',
        'parse5',
        'unist-util-visit',
        'debug'
      ].map(pkg => `@nuxt/content > @nuxtjs/mdc > ${pkg}`)
    }
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  fonts: {
    // 中文标题用的思源宋体：它在 main.css 的字体列表里排第二，@nuxt/fonts 只会自动下载排第一的字体，
    // 所以在这里单独登记。只取标题用到的两种粗细，访客只下载页面上实际出现的字。
    families: [
      { name: 'Noto Serif SC', weights: [600, 700], global: true }
    ]
  },

  // 界面文字（导航、按钮、标题等）放在 i18n/locales/*.json；
  // 内容文字（论文、项目、经历……）直接在 content/ 下的单个文件里按语言写 { en: ..., zh: ... }。
  i18n: {
    baseUrl: 'https://dingkangteng.github.io',
    defaultLocale,
    strategy: 'prefix_except_default',
    locales: locales.map(locale => ({ ...locale, file: `${locale.code}.json` })),
    detectBrowserLanguage: false
  },

  ogImage: {
    zeroRuntime: true
  },

  // 从每种语言的首页开始抓取链接，生成全部静态页面
  prerender: {
    routes: locales.map(locale => (locale.code === defaultLocale ? '/' : `/${locale.code}`)),
    crawlLinks: true
  }
})
