/**
 * GB/T 7714—2025《信息与文献 参考文献著录规则》（2026-07-01 实施）里用到的规则。
 * 依据标准 7.1（责任者）、8.5（连续出版物中的析出文献）、8.6（会议录）、8.8（报告）、8.10（专利）的格式和示例。
 */

/** 责任者超过 3 个时只著录前 3 个，其后加"，等"或", et al." */
export const GB_MAX_AUTHORS = 3

/** 文献类型标识：成果类型 → [J]、[C] 等。预印本按 2025 版新增的 PP */
export const GB_TYPE_CODES: Record<string, string> = {
  journal: 'J',
  conference: 'C',
  report: 'R',
  whitepaper: 'R',
  thesis: 'D',
  book: 'M',
  chapter: 'M',
  patent: 'P',
  preprint: 'PP'
}

/**
 * 责任者姓名（姓在前、名在后，缩写名不加缩写点）：
 * - 中日韩文字姓名原样：`滕定康`
 * - 汉语拼音姓名（pinyin 为 true）：姓全写，名用全称，如 `Dingkang Teng` → `Teng Dingkang`
 * - 西文姓名：姓首字母大写，名缩写，如 `Justin Hayse Chiwing G. Tang` → `Tang J H C G`，`Jean-Luc Godard` → `Godard J-L`
 * 最后一个词视为姓。
 */
export function gbName(name: string, pinyin: boolean): string {
  const trimmed = name.trim()
  if (hasCjk(trimmed)) {
    return trimmed
  }
  const parts = trimmed.split(/\s+/)
  const family = parts.pop()
  if (!family || !parts.length) {
    return trimmed
  }
  if (pinyin) {
    return `${family} ${parts.join(' ')}`
  }
  const initials = parts
    .map(part => part.split('-').map(piece => piece.charAt(0).toUpperCase()).join('-'))
    .join(' ')
  return `${family} ${initials}`
}

/**
 * 期刊的"年，卷（期）：页码"。details 的写法：
 * `139, 107217` → `2026, 139: 107217`；`52(11), 1518-1523` → `2012, 52(11): 1518-1523`；
 * 以年份开头的 `2021(18)` 原样使用；其他写法原样接在年份后面。
 */
export function gbJournalSource(year: string, details: string | undefined, comma: string, colon: string): string {
  const text = details?.trim()
  if (!text) {
    return year
  }
  if (year && text.startsWith(year)) {
    return text
  }
  const match = /^(\d+)\s*(\([^)]*\))?\s*(?:,\s*(.+))?$/.exec(text)
  if (match) {
    return `${year}${comma}${match[1]}${match[2] ?? ''}${match[3] ? `${colon}${match[3]}` : ''}`
  }
  return `${year}${comma}${text}`
}

/** 日期写成 YYYY-MM-DD（只有年份或年月的原样） */
export function gbDate(value: string | Date | null | undefined): string {
  if (!value) {
    return ''
  }
  return value instanceof Date ? value.toISOString().slice(0, 10) : value.slice(0, 10)
}
