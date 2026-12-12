import type { MinimarkNode } from '@nuxt/content'

import uiLocales, { fallback as uiFallback } from '#build/ui-locales.mjs'

/**
 * 在组件里按当前语言读取内容的多语言字段：`lt(page.title)`。
 * `language` 是当前语言的 BCP 47 标签（如 zh-CN），用于日期格式化。
 */
export function useLocalized() {
  const { locale, localeProperties } = useI18n()

  const lt = (value: LocalizedText | null | undefined) => localize(value, locale.value)
  const language = computed(() => localeProperties.value.language ?? locale.value)

  return { lt, locale, language }
}

/** Nuxt UI 组件自带文字的当前语言，交给 <UApp :locale>（见 modules/ui-locales.ts） */
export function useUiLocale() {
  const { locale } = useI18n()
  return computed(() => uiLocales[locale.value] ?? uiFallback)
}

/**
 * 把内容里写的键翻译成界面文字：`label('tags', 'working')` → t('tags.working')。
 * 当前语言和英文都没有这个键时，原样返回键本身（例如只有一种语言的论文关键词）。
 */
export function useMessageLabel() {
  const { t, te } = useI18n()

  return (group: 'tags' | 'links', key: string) => {
    const path = `${group}.${key}`
    return te(path) || te(path, FALLBACK_LOCALE) ? t(path) : key
  }
}

/**
 * 把 Markdown 页面的正文按当前语言处理好，直接交给 <ContentRenderer :value="...">。
 * 详见 utils/localizeBody.ts。
 */
export function useLocalizedPage<T extends { body: { type: string, value: MinimarkNode[] } }>(page: Ref<T | null | undefined>) {
  const { locale } = useI18n()
  const resolveLink = useResolveLink()

  return computed(() => {
    if (!page.value) {
      return null
    }
    return { ...page.value, body: localizeBody(page.value.body, locale.value, resolveLink) }
  })
}
