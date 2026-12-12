<script lang="ts">
import type { PropType } from 'vue'
import { ULink } from '#components'

/**
 * 作者列表：ID 见 content/collaborators.yml，本人写 `me`（加粗）。
 * 有 link 的人显示为超链接，其余为纯文本。
 * `citation` 指定引用格式时按该格式显示：
 * - apa：`Teng, D., Ma, R., & Zhuge, C.`（中文姓名保留全名）
 * - gb7714：`Teng Dingkang, Ma Ruichen, Zhuge Chengxiang, et al.`；中文文献（fullWidth）为 `滕定康，马瑞晨，等`
 * 用渲染函数而不是模板，是为了让姓名和分隔符之间不出现多余空格。
 */
export default defineComponent({
  props: {
    authors: {
      type: Array as PropType<string[]>,
      required: true
    },
    citation: {
      type: String as PropType<'apa' | 'gb7714'>,
      default: undefined
    },
    /** GB/T 7714 的中文文献：用全角逗号分隔，超过 3 人时加"等" */
    fullWidth: {
      type: Boolean,
      default: false
    },
    /** 按指定语言显示姓名，不传则跟随当前语言 */
    nameLocale: {
      type: String,
      default: undefined
    }
  },
  setup(props) {
    const { t } = useI18n()
    const { resolveAuthor } = useAuthors()

    return () => {
      const resolved = props.authors.map(id => resolveAuthor(id, props.nameLocale))
      const list = props.citation === 'apa'
        ? apaAuthorSlice(resolved)
        : props.citation === 'gb7714' ? resolved.slice(0, GB_MAX_AUTHORS) : resolved
      const truncated = list.length < resolved.length
      const gbSeparator = props.fullWidth ? '，' : ', '

      const children = list.flatMap((author, index) => {
        const name = props.citation === 'apa'
          ? apaName(author.name)
          : props.citation === 'gb7714' ? gbName(author.name, author.cjk) : author.name
        const node = author.link
          ? h(ULink, {
              to: author.link,
              target: '_blank',
              class: ['text-primary hover:underline', { 'font-semibold': author.me }]
            }, () => name)
          : h('span', { class: { 'font-semibold text-highlighted': author.me } }, name)

        let separator = ''
        if (props.citation === 'apa') {
          separator = apaSeparator(index, list.length, truncated)
        } else if (props.citation === 'gb7714') {
          if (index < list.length - 1) {
            separator = gbSeparator
          } else if (truncated) {
            separator = `${gbSeparator}${props.fullWidth ? '等' : 'et al.'}`
          }
        } else if (index < list.length - 1) {
          separator = t('common.authorSeparator')
        }
        return separator ? [node, separator] : [node]
      })
      return h('span', children)
    }
  }
})
</script>
