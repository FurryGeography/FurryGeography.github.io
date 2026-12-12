import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { addTemplate, addTypeTemplate, defineNuxtModule } from 'nuxt/kit'

interface SiteLocale {
  code: string
  language?: string
  /** 手动指定 Nuxt UI 的语言文件名（如 'zh_tw'），一般不用写 */
  ui?: string
}

/**
 * Nuxt UI 组件自带的文字（如"目录"、"关闭"）跟随网站语言。
 *
 * 按 nuxt.config.ts 里配置的语言，只打包用到的几种，而不是全部 60 多种。
 * 对应规则：语言标签 zh-CN → zh_cn；找不到就取主语言 zh；再找不到用英文。
 * 生成的模块：`#build/ui-locales.mjs`，导出 { [语言 code]: Nuxt UI locale }。
 */
export default defineNuxtModule({
  meta: { name: 'ui-locales' },
  setup(_, nuxt) {
    addTemplate({
      filename: 'ui-locales.mjs',
      getContents: () => {
        const dir = join(nuxt.options.alias['#ui']!, 'locale')
        const available = (name: string) => existsSync(join(dir, `${name}.js`))

        const configured = (nuxt.options.i18n?.locales ?? []) as Array<string | SiteLocale>
        const entries = configured.map((item) => {
          const locale = typeof item === 'string' ? { code: item } : item
          const tag = (locale.language ?? locale.code).toLowerCase().replace(/-/g, '_')
          const candidates = [locale.ui, tag, tag.split('_')[0]].filter((name): name is string => !!name)
          return { code: locale.code, ui: candidates.find(available) ?? 'en' }
        })

        const files = [...new Set(['en', ...entries.map(entry => entry.ui)])]
        return [
          ...files.map(file => `import ui_${file} from '@nuxt/ui/runtime/locale/${file}.js'`),
          `export const fallback = ui_en`,
          `export default { ${entries.map(entry => `${JSON.stringify(entry.code)}: ui_${entry.ui}`).join(', ')} }`
        ].join('\n')
      }
    })

    addTypeTemplate({
      filename: 'types/ui-locales.d.ts',
      getContents: () => `declare module '#build/ui-locales.mjs' {
  import type { Locale, Messages } from '@nuxt/ui'
  export const fallback: Locale<Messages>
  const locales: Record<string, Locale<Messages>>
  export default locales
}
`
    })
  }
})
