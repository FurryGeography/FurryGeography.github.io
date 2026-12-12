<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui'

const { t } = useI18n()

/** 论文 + 写了 publication 的项目 */
const { data: publications } = await usePublicationList()

/** ?tag=electric-vehicle：只显示带这个标签的成果，再叠加下面的分类筛选 */
const activeTag = useTagFilter()
const tagged = computed(() => (publications.value ?? []).filter(p =>
  !activeTag.value || p.tags?.includes(activeTag.value)
))

/** 筛选：全部 / 代表作 / 各类型（只显示实际出现过的类型） */
const filter = ref('all')

const tabs = computed<TabsItem[]>(() => {
  const types = [...new Set(tagged.value.map(p => p.type))]
  return [
    { label: t('publications.all'), value: 'all' },
    ...(tagged.value.some(p => p.featured) ? [{ label: t('publications.featured'), value: 'featured' }] : []),
    ...types.map(type => ({ label: t(`publications.types.${type}`), value: type }))
  ]
})

/** 换了标签后，原来选中的分类可能已经不存在，回到"全部" */
watch(tabs, (items) => {
  if (!items.some(item => item.value === filter.value)) {
    filter.value = 'all'
  }
})

/** 按年份分组，新的在前 */
const groups = computed(() => {
  const list = tagged.value.filter((p) => {
    if (filter.value === 'all') {
      return true
    }
    if (filter.value === 'featured') {
      return p.featured
    }
    return p.type === filter.value
  })
  const map = new Map<string, typeof list>()
  for (const publication of list) {
    const year = getYear(publication.date)
    map.set(year, [...(map.get(year) ?? []), publication])
  }
  return [...map.entries()].map(([year, items]) => ({ year, items }))
})

useSeoMeta({
  title: () => t('publications.title'),
  description: () => t('publications.description')
})
</script>

<template>
  <UContainer>
    <UPage>
      <UPageHeader
        :title="t('publications.title')"
        :description="t('publications.description')"
      />

      <UPageBody>
        <TagFilterNotice
          v-if="activeTag"
          :tag="activeTag"
          :count="tagged.length"
          base="/publications"
        />

        <UTabs
          v-model="filter"
          :items="tabs"
          :content="false"
          variant="link"
          class="mb-8"
        />

        <section
          v-for="group in groups"
          :key="group.year"
          class="mb-10"
        >
          <h2 class="text-xl font-bold text-highlighted">
            {{ group.year }}
          </h2>
          <div class="divide-y divide-default">
            <PublicationItem
              v-for="publication in group.items"
              :key="publication.id"
              :publication="publication"
              class="py-5"
            />
          </div>
        </section>
      </UPageBody>
    </UPage>
  </UContainer>
</template>
