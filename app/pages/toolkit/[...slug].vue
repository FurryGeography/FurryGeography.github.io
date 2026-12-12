<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'

const route = useRoute()
const { t } = useI18n()
const { lt } = useLocalized()
const localePath = useLocalePath()

const slug = route.params.slug as string[]
const path = `/toolkit/${slug.join('/')}`
const toolRoot = `/toolkit/${slug[0]}`

const { data: page } = await useAsyncData(path, () => queryCollection('toolkit').path(path).first())
if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

const { data: navigation } = await useAsyncData('toolkit-navigation', () =>
  queryCollectionNavigation('toolkit', ['navTitle'])
)
const { data: surround } = await useAsyncData(`${path}-surround`, () =>
  queryCollectionItemSurroundings('toolkit', path, { fields: ['navTitle'] })
)

const localized = useLocalizedPage(page)

type NavItem = ContentNavigationItem & { navTitle?: LocalizedText }

/**
 * 导航标题和链接按当前语言处理：页面优先 navTitle，其次 title；
 * 目录分组（如"指南"）用 title，navTitle 留给分组里的 index 页（如"概览"）
 */
function localizeNav(items: NavItem[]): ContentNavigationItem[] {
  return items.map(item => ({
    ...item,
    title: (!item.children?.length && lt(item.navTitle)) || lt(item.title as LocalizedText),
    path: localePath(item.path),
    children: item.children ? localizeNav(item.children as NavItem[]) : undefined
  }))
}

/** 在导航树里找到当前工具所在的目录 */
function findNode(items: ContentNavigationItem[] | null | undefined, target: string): ContentNavigationItem | undefined {
  for (const item of items ?? []) {
    if (item.path === target) {
      return item
    }
    const found = findNode(item.children, target)
    if (found) {
      return found
    }
  }
}

const toolNavigation = computed(() => {
  const node = findNode(navigation.value, toolRoot)
  return node?.children ? localizeNav(node.children as NavItem[]) : []
})

const toolTitle = computed(() => {
  const node = findNode(navigation.value, toolRoot)
  return node ? lt(node.title as LocalizedText) : ''
})

/** 上一页 / 下一页，限制在同一个工具内（保持 [prev, next] 的位置） */
const toolSurround = computed(() =>
  (surround.value ?? []).map(item =>
    item && item.path.startsWith(toolRoot) ? localizeNav([item as NavItem])[0] : undefined
  ) as ContentNavigationItem[]
)

const hasBody = computed(() => !!localized.value?.body.value.length)

useSeoMeta({
  title: () => lt(page.value?.title),
  description: () => lt(page.value?.summary)
})
</script>

<template>
  <UContainer v-if="page && localized">
    <UPage>
      <template #left>
        <UPageAside>
          <template #top>
            <UButton
              :to="localePath('/toolkit')"
              :label="t('toolkit.back')"
              icon="i-lucide-arrow-left"
              color="neutral"
              variant="link"
              class="p-0"
            />
            <p class="mt-4 font-semibold text-highlighted">
              {{ toolTitle }}
            </p>
          </template>

          <UContentNavigation
            :navigation="toolNavigation"
            highlight
          />
        </UPageAside>
      </template>

      <UPageHeader
        :title="lt(page.title)"
        :description="lt(page.summary)"
      >
        <!-- 工具概览页显示标签，点击后在"开源工具"里筛选同标签的工具 -->
        <TagList
          :tags="page.tags"
          base="/toolkit"
          class="mt-4"
        />
      </UPageHeader>

      <UPageBody>
        <ContentRenderer
          v-if="hasBody"
          :value="localized"
        />

        <USeparator v-if="toolSurround.length" />

        <UContentSurround :surround="toolSurround" />
      </UPageBody>

      <template
        v-if="localized.body.toc?.links?.length"
        #right
      >
        <UContentToc
          :links="localized.body.toc.links"
          :title="t('toolkit.onThisPage')"
        />
      </template>
    </UPage>
  </UContainer>
</template>
