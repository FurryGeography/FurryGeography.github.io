/** 内容里的多语言字段：字符串（所有语言共用）或 { en, zh } */
export type LocalizedText = string | Partial<Record<string, string>>

/** 当前语言缺失时回退到的语言 */
export const FALLBACK_LOCALE = 'en'

/**
 * 按语言取出多语言字段的值。
 * 缺少当前语言时回退到英文；显式写成空字符串则视为"该语言下不显示"。
 */
export function localize(value: LocalizedText | null | undefined, locale: string): string {
  if (value == null) {
    return ''
  }
  if (typeof value === 'string') {
    return value
  }
  return value[locale] ?? value[FALLBACK_LOCALE] ?? Object.values(value).find(v => v != null) ?? ''
}
