<script setup lang="ts">
const { t } = useI18n()
const { lt } = useLocalized()
const localePath = useLocalePath()
const assetUrl = useAssetUrl()

/** 每个工具是 content/toolkit/ 下的一个目录，目录里的 index.md 就是工具卡片 */
const { data: tools } = await useAsyncData('toolkit-list', () =>
  queryCollection('toolkit').select('id', 'path', 'title', 'summary', 'tags', 'image').all(), {
  transform: pages => pages.filter(page => page.path.split('/').length === 3)
})

/** ?tag=arcgis-toolbox：只显示带这个标签的工具 */
const activeTag = useTagFilter()
const visibleTools = computed(() => (tools.value ?? []).filter(tool =>
  !activeTag.value || tool.tags?.includes(activeTag.value)
))

useSeoMeta({
  title: () => t('toolkit.title'),
  description: () => t('toolkit.description')
})
</script>

<template>
  <UContainer>
    <UPage>
      <UPageHeader
        :title="t('toolkit.title')"
        :description="t('toolkit.description')"
      />

      <UPageBody>
        <TagFilterNotice
          v-if="activeTag"
          :tag="activeTag"
          :count="visibleTools.length"
          base="/toolkit"
        />

        <UPageGrid>
          <UPageCard
            v-for="tool in visibleTools"
            :key="tool.id"
            :to="localePath(tool.path)"
            :title="lt(tool.title)"
            :description="lt(tool.summary)"
            :icon="tool.image ? undefined : 'i-lucide-wrench'"
            variant="outline"
          >
            <template
              v-if="tool.image"
              #header
            >
              <img
                :src="assetUrl(tool.image.src)"
                :alt="lt(tool.image.alt) || lt(tool.title)"
                class="aspect-video w-full rounded-md object-cover"
              >
            </template>

            <template
              v-if="tool.tags?.length"
              #footer
            >
              <TagList
                :tags="tool.tags"
                base="/toolkit"
                size="sm"
              />
            </template>
          </UPageCard>
        </UPageGrid>
      </UPageBody>
    </UPage>
  </UContainer>
</template>
