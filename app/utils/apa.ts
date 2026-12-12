/** 中日韩文字（假名、汉字、谚文）：这类姓名在 APA 里保留全名，不缩写 */
const CJK = /[぀-ヿ㐀-鿿가-힯]/

/** 是否含中日韩文字（用来判断一篇成果是不是中文文献） */
export function hasCjk(text: string): boolean {
  return CJK.test(text)
}

/** 去掉标题末尾的译名，如"（译：……）""(Translation: ...)"，剩下原文标题 */
export function stripTranslation(title: string): string {
  return title.replace(/\s*[（(](?:译|Translation)\s*[:：][^（()）]*[)）]\s*$/i, '')
}

/**
 * APA 第 7 版的作者姓名：`Chengxiang Zhuge` → `Zhuge, C.`，
 * `Justin Hayse Chiwing G. Tang` → `Tang, J. H. C. G.`，`Chi-wing Tang` → `Tang, C.-W.`。
 * 最后一个词视为姓；中日韩姓名和单个词的名字原样保留。
 */
export function apaName(name: string): string {
  const trimmed = name.trim()
  if (CJK.test(trimmed)) {
    return trimmed
  }
  const parts = trimmed.split(/\s+/)
  const family = parts.pop()
  if (!family || !parts.length) {
    return trimmed
  }
  const initials = parts
    .map(part => part
      .split('-')
      .map(piece => (/^\p{L}\.$/u.test(piece) ? piece.toUpperCase() : `${piece.charAt(0).toUpperCase()}.`))
      .join('-'))
    .join(' ')
  return `${family}, ${initials}`
}

/**
 * APA 作者之间的分隔符（列表第 index 位之后）：两位及以上作者用逗号分隔，最后一位之前加 `, &`；
 * 原本超过 20 位作者时（truncated），列表只剩前 19 位和最后一位，两者之间用省略号。
 */
export function apaSeparator(index: number, length: number, truncated = false): string {
  if (index >= length - 1) {
    return ''
  }
  if (index === length - 2) {
    return truncated ? ', … ' : ', & '
  }
  return ', '
}

/** APA 里超过 20 位作者时，只保留前 19 位和最后一位 */
export function apaAuthorSlice<T>(authors: T[]): T[] {
  return authors.length > 20 ? [...authors.slice(0, 19), authors.at(-1)!] : authors
}

/** 期刊的卷期页码：`139, 107217` → 卷号斜体；无法识别时整体原样 */
export function splitVolume(details: string): { volume?: string, rest: string } {
  const match = /^(\d+)(.*)$/.exec(details.trim())
  return match ? { volume: match[1], rest: match[2] ?? '' } : { rest: details }
}

/** 句末补句点：已经以 . ? ! 。？！ 结尾的不再补 */
export function endSentence(text: string): string {
  return /[.?!。？！]$/.test(text.trim()) ? text : `${text}.`
}
