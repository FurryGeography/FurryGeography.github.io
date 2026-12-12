<script lang="ts">
import type { VNodeChild } from 'vue'
import { AuthorList, ULink } from '#components'

/** 这些类型的标题在 APA 里用斜体，出版方放在标题之后 */
const STANDALONE_TYPES = ['report', 'whitepaper', 'thesis', 'book', 'patent']

/**
 * 一条成果的引用格式，标题可点击进入详情页。用哪种格式见 app.config.ts 的 site.citation。
 *
 * APA（第 7 版）：
 *   Teng, D., Ma, R., & Zhuge, C. (2026). Title. *Journal*, *139*, 107217. https://doi.org/...
 * - 投稿中 / 撰写中：标题斜体并加 [Manuscript submitted for publication]，按 APA 不写期刊名
 * - 待刊（accepted、in-press）：年份写成 (in press)
 * - 会议论文加 [Paper presentation]；报告、白皮书、专利等标题斜体，后接出版方
 *
 * GB/T 7714—2025：
 *   Teng Dingkang, Ma Ruichen, Zhuge Chengxiang. Title[J]. Journal, 2026, 139: 107217. DOI:10.xxx.
 *   滕定康，诸葛承祥，等. 题名：CN117635177B[P]. 2024-03-01.
 * - 超过 3 位作者只列前 3 位，加 ", et al." 或"，等"
 * - 汉语拼音姓名姓在前、名用全称（Teng Dingkang），其他西文姓名姓在前、名缩写不加点（Tang J H C G）
 * - 中文文献用全角逗号、冒号、括号；标题用原文，去掉末尾的"（译：……）"
 * - 投稿中 / 撰写中：标准没有规定，类型标识后写状态，不写期刊名；待刊写"期刊名，待刊"
 *
 * 作者姓名按文献本身的语言：标题是中文的用中文名，其余用英文名。
 * 标题末尾的译名不算，例如英文论文的中文标题"Title（译：……）"仍然按英文论文处理。
 * 用渲染函数是为了精确控制标点前后的空格。
 */
export default defineComponent({
  props: {
    publication: {
      type: Object as PropType<PublicationEntry>,
      required: true
    }
  },
  /** 插槽 before：放在引用最前面、同一行的内容（如状态、类型标记） */
  setup(props, { slots }) {
    const { t } = useI18n()
    const { lt, locale } = useLocalized()
    const { resolveAuthor } = useAuthors()
    const localePath = useLocalePath()
    const appConfig = useAppConfig()

    function titleLink(text: VNodeChild) {
      return h(ULink, {
        to: localePath(props.publication.path),
        locale: false,
        class: 'text-highlighted hover:text-primary'
      }, () => text)
    }

    function doiLink(text: string) {
      return h(ULink, {
        to: `https://doi.org/${props.publication.doi}`,
        target: '_blank',
        class: 'break-all text-primary hover:underline'
      }, () => text)
    }

    function renderApa(p: PublicationEntry): VNodeChild[] {
      const unpublished = p.status === 'under-review' || p.status === 'working'
      const standalone = STANDALONE_TYPES.includes(p.type)
      const children: VNodeChild[] = []

      const title = lt(p.title)
      const nameLocale = hasCjk(stripTranslation(title)) ? locale.value : FALLBACK_LOCALE

      // 作者 + 年份：姓名不以句点结尾时（如中文姓名）补一个句点
      const lastAuthor = apaAuthorSlice(p.authors).at(-1)
      const lastName = lastAuthor ? apaName(resolveAuthor(lastAuthor, nameLocale).name) : ''
      const inPress = p.status === 'accepted' || p.status === 'in-press'
      children.push(
        h(AuthorList, { authors: p.authors, citation: 'apa', nameLocale }),
        `${lastName.endsWith('.') ? '' : '.'} (${inPress ? t('apa.inPress') : getYear(p.date)}). `
      )

      // 标题 + 说明
      let note = ''
      if (p.status === 'under-review') {
        note = ` [${t('apa.submitted')}]`
      } else if (p.status === 'working') {
        note = ` [${t('apa.inPreparation')}]`
      } else if (p.type === 'conference') {
        note = ` [${t('apa.paperPresentation')}]`
      } else if (p.type === 'patent' && p.details) {
        note = ` (${t('apa.patent', { number: p.details })})`
      } else if (standalone && p.details) {
        note = ` (${p.details})`
      }
      children.push(
        titleLink(unpublished || standalone ? h('em', title) : title),
        note ? `${note}. ` : (endSentence(title) === title ? ' ' : '. ')
      )

      // 来源：期刊名斜体、卷号斜体；会议名、出版方正体
      const venue = lt(p.venue)
      if (!unpublished && venue) {
        if (standalone) {
          children.push(`${endSentence(venue)} `)
        } else if (p.type === 'conference') {
          children.push(`${endSentence(p.details ? `${venue}, ${p.details}` : venue)} `)
        } else {
          children.push(h('em', venue))
          if (p.details) {
            const { volume, rest } = splitVolume(p.details)
            children.push(', ')
            if (volume) {
              children.push(h('em', volume))
            }
            children.push(endSentence(rest))
          } else {
            children.push('.')
          }
          children.push(' ')
        }
      }

      if (p.doi) {
        children.push(doiLink(`https://doi.org/${p.doi}`))
      }
      return children
    }

    function renderGb(p: PublicationEntry): VNodeChild[] {
      const title = stripTranslation(lt(p.title))
      const cjk = hasCjk(title)
      const nameLocale = cjk ? locale.value : FALLBACK_LOCALE
      const comma = cjk ? '，' : ', '
      const colon = cjk ? '：' : ': '
      const brackets = (text: string) => (cjk ? text.replace(/\(/g, '（').replace(/\)/g, '）') : text)
      const unpublished = p.status === 'under-review' || p.status === 'working'
      const children: VNodeChild[] = []

      // 责任者：列表以"等"或姓名结尾时补". "，以"et al."结尾时只补空格
      const truncated = p.authors.length > GB_MAX_AUTHORS
      const lastAuthor = truncated ? undefined : p.authors.at(-1)
      const resolvedLast = lastAuthor ? resolveAuthor(lastAuthor, nameLocale) : undefined
      const tail = truncated ? (cjk ? '等' : 'et al.') : resolvedLast ? gbName(resolvedLast.name, resolvedLast.cjk) : ''
      children.push(
        h(AuthorList, { authors: p.authors, citation: 'gb7714', fullWidth: cjk, nameLocale }),
        tail.endsWith('.') ? ' ' : '. '
      )

      // 题名[文献类型标识]：专利号写在题名之后、标识之前
      children.push(titleLink(title))
      if (p.type === 'patent' && p.details) {
        children.push(`${colon}${p.details}`)
      }

      // 出处
      const venue = lt(p.venue)
      const year = getYear(p.date)
      const status = p.status ? t(`publications.status.${p.status}`) : ''
      let source: string
      if (unpublished) {
        source = status
      } else if (p.type === 'patent') {
        source = gbDate(p.date)
      } else if (p.type === 'journal') {
        const issue = p.status ? status : brackets(gbJournalSource(year, p.details, comma, colon))
        source = venue ? `${venue}${comma}${issue}` : issue
      } else if (p.type === 'conference') {
        // 会议录：[C]//会议名称，年份：页码（details 是页码时才写，地点等不写）
        const pages = p.details && /^\d+(?:\s*[-–]\s*\d+)?$/.test(p.details.trim()) ? `${colon}${p.details.trim()}` : ''
        source = [venue, year].filter(Boolean).join(comma) + pages
      } else {
        source = [venue, p.status ? status : year].filter(Boolean).join(comma)
      }
      const separator = p.type === 'conference' && !unpublished ? '//' : '. '
      const code = GB_TYPE_CODES[p.type] ?? 'Z'
      children.push(`[${code}]${source ? `${separator}${endSentence(source)}` : '.'}`)

      if (p.doi) {
        children.push(' DOI:', doiLink(p.doi), '.')
      }
      return children
    }

    return () => {
      const format = appConfig.site.citation[locale.value]
      const children = format === 'gb7714' ? renderGb(props.publication) : renderApa(props.publication)
      return h('p', [slots.before?.(), ...children])
    }
  }
})
</script>
