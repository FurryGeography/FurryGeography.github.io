type Precision = 'year' | 'month' | 'day'

/**
 * 格式化内容里的日期。接受 `2026`、`2026-08`、`2026-08-15`、ISO 字符串或 Date。
 * `language` 是 BCP 47 语言标签（如 zh-CN），组件里用 useLocalized() 返回的 language。
 * 精度默认跟随写法（只写到月就只显示到月），一律按 UTC 处理，避免时区把日期往前推一天。
 */
export function formatDate(value: string | Date | null | undefined, language: string, precision?: Precision): string {
  if (!value) {
    return ''
  }

  let year: number
  let month = 1
  let day = 1
  let detected: Precision = 'day'

  if (value instanceof Date) {
    year = value.getUTCFullYear()
    month = value.getUTCMonth() + 1
    day = value.getUTCDate()
  } else {
    const match = /^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?/.exec(value)
    if (!match) {
      return value
    }
    year = Number(match[1])
    if (match[2]) {
      month = Number(match[2])
    }
    if (match[3]) {
      day = Number(match[3])
    }
    detected = match[3] ? 'day' : match[2] ? 'month' : 'year'
  }

  const p = precision ?? detected
  const options: Intl.DateTimeFormatOptions = { year: 'numeric', timeZone: 'UTC' }
  if (p !== 'year') {
    options.month = 'short'
  }
  if (p === 'day') {
    options.day = 'numeric'
  }

  return new Intl.DateTimeFormat(language, options)
    .format(new Date(Date.UTC(year, month - 1, day)))
}

/** 起止时间，`end` 为空时显示"至今" */
export function formatPeriod(period: { start: string, end?: string } | null | undefined, language: string, presentLabel: string, precision?: Precision): string {
  if (!period) {
    return ''
  }
  const start = formatDate(period.start, language, precision)
  const end = period.end ? formatDate(period.end, language, precision) : presentLabel
  return start === end ? start : `${start} – ${end}`
}

/** 取年份，用于论文按年分组 */
export function getYear(value: string | Date | null | undefined): string {
  if (!value) {
    return ''
  }
  if (value instanceof Date) {
    return String(value.getUTCFullYear())
  }
  return value.slice(0, 4)
}
