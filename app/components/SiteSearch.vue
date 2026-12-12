<script setup lang="ts">
import type { CommandPaletteGroup, ContentSearchItem, ContentSearchLink } from '@nuxt/ui'

/**
 * 全站搜索（导航栏的搜索按钮、Ctrl/⌘ + K 打开）。
 *
 * 可以搜到：各栏目页面、成果（标题、作者、期刊）、项目、开源工具的各页，
 * 以及这些页面正文里的小标题。只搜当前语言的文字，切换语言后结果跟着变。
 * 搜索数据在第一次打开时才加载，平时浏览页面不额外下载。
 */
const { t } = useI18n()
const { lt, locale } = useLocalized()
const localePath = useLocalePath()
const resolveLink = useResolveLink()
const { resolveAuthor } = useAuthors()
const { open } = useContentSearch()

interface Heading {
  id: string
  text: string
  children?: Heading[]
}

interface SearchPage {
  path: string
  title: LocalizedText
  navTitle?: LocalizedText
  summary?: LocalizedText
  body?: Parameters<typeof localizeBody>[0]
}

const { data, status, execute } = useAsyncData('site-search', async () => {
  const [publications, papers, projects, toolkit] = await Promise.all([
    fetchPublicationEntries(),
    queryCollection('publications').select('path', 'title', 'body').all(),
    queryCollection('projects').select('path', 'title', 'organization', 'topic', 'summary', 'body').all(),
    queryCollection('toolkit').select('path', 'title', 'navTitle', 'summary', 'body').all()
  ])
  return { publications, papers, projects, toolkit }
}, { server: false, immediate: false })

watch(open, (value) => {
  if (value && status.value === 'idle') {
    execute()
  }
})

const links = computed<ContentSearchLink[]>(() => [
  { label: t('nav.home'), icon: 'i-lucide-user', to: localePath('/') },
  { label: t('nav.experience'), icon: 'i-lucide-briefcase', to: localePath('/experience') },
  { label: t('nav.publications'), icon: 'i-lucide-book-open', to: localePath('/publications') },
  { label: t('nav.projects'), icon: 'i-lucide-folder-kanban', to: localePath('/projects') },
  { label: t('nav.toolkit'), icon: 'i-lucide-wrench', to: localePath('/toolkit') }
])

/** 正文里的二、三级标题（按当前语言），跳到页面对应位置 */
function headingsOf(page: SearchPage, pageTitle: string): ContentSearchItem[] {
  if (!page.body) {
    return []
  }
  const toc = localizeBody(page.body, locale.value, resolveLink).toc?.links ?? []
  const flatten = (items: Heading[]): Heading[] => items.flatMap(item => [item, ...flatten(item.children ?? [])])
  return flatten(toc as Heading[]).map(heading => ({
    label: heading.text,
    suffix: pageTitle,
    icon: 'i-lucide-hash',
    to: `${localePath(page.path)}#${heading.id}`
  }))
}

const groups = computed<CommandPaletteGroup<ContentSearchItem>[]>(() => {
  if (!data.value) {
    return []
  }
  const { publications, papers, projects, toolkit } = data.value

  const publicationItems = publications.map(entry => ({
    label: lt(entry.title),
    suffix: t(`publications.types.${entry.type}`),
    description: [
      entry.authors.map(id => resolveAuthor(id).name).join(t('common.authorSeparator')),
      lt(entry.venue),
      getYear(entry.date)
    ].filter(Boolean).join(' · '),
    icon: 'i-lucide-file-text',
    to: localePath(entry.path)
  }))

  const projectItems = projects.map(project => ({
    label: lt(project.title),
    description: [lt(project.organization), lt(project.topic) || lt(project.summary)].filter(Boolean).join(' · '),
    icon: 'i-lucide-folder',
    to: localePath(project.path)
  }))

  /** 工具的各页：子页面后缀显示所属工具 */
  const toolTitles = new Map(toolkit
    .filter(page => page.path.split('/').length === 3)
    .map(page => [page.path, lt(page.title)]))
  const toolkitItems = toolkit.map((page) => {
    const tool = toolTitles.get(page.path.split('/').slice(0, 3).join('/'))
    const title = lt(page.title)
    return {
      label: title,
      suffix: tool && tool !== title ? tool : undefined,
      description: lt(page.summary),
      icon: 'i-lucide-wrench',
      to: localePath(page.path)
    }
  })

  const sections = [
    ...papers.flatMap(page => headingsOf(page as SearchPage, lt(page.title))),
    ...projects.flatMap(page => headingsOf(page as SearchPage, lt(page.title))),
    ...toolkit.flatMap(page => headingsOf(page as SearchPage, lt(page.title)))
  ]

  return [
    { id: 'publications', label: t('nav.publications'), items: publicationItems },
    { id: 'projects', label: t('nav.projects'), items: projectItems },
    { id: 'toolkit', label: t('nav.toolkit'), items: toolkitItems },
    { id: 'sections', label: t('search.sections'), items: sections }
  ]
})
</script>

<template>
  <UContentSearch
    :links="links"
    :groups="groups"
    :loading="status === 'pending'"
    :color-mode="false"
    preserve-group-order
  />
</template>
