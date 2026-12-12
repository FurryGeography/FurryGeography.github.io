<script setup lang="ts">
const { t } = useI18n()
const { lt, language } = useLocalized()
const localePath = useLocalePath()
const assetUrl = useAssetUrl()

const { data: projects } = await useAsyncData('projects', () =>
  queryCollection('projects').order('date', 'DESC').all()
)

/** ?tag=working：只显示带这个标签的项目 */
const activeTag = useTagFilter()
const visibleProjects = computed(() => (projects.value ?? []).filter(project =>
  !activeTag.value || project.tags?.includes(activeTag.value)
))

/** 卡片副标题：机构 · 起止时间 */
function meta(project: NonNullable<typeof projects.value>[number]) {
  return [lt(project.organization), formatPeriod(project.period, language.value, t('common.present'))]
    .filter(Boolean)
    .join(' · ')
}

useSeoMeta({
  title: () => t('projects.title'),
  description: () => t('projects.description')
})
</script>

<template>
  <UContainer>
    <UPage>
      <UPageHeader
        :title="t('projects.title')"
        :description="t('projects.description')"
      />

      <UPageBody>
        <TagFilterNotice
          v-if="activeTag"
          :tag="activeTag"
          :count="visibleProjects.length"
          base="/projects"
        />

        <UPageGrid>
          <UPageCard
            v-for="project in visibleProjects"
            :key="project.id"
            :to="localePath(project.path)"
            :title="lt(project.title)"
            :description="meta(project)"
            variant="outline"
          >
            <template
              v-if="project.image"
              #header
            >
              <img
                :src="assetUrl(project.image.src)"
                :alt="lt(project.title)"
                class="aspect-video w-full rounded-md object-cover"
              >
            </template>

            <template
              v-if="project.tags?.length"
              #footer
            >
              <TagList
                :tags="project.tags"
                base="/projects"
                size="sm"
              />
            </template>
          </UPageCard>
        </UPageGrid>
      </UPageBody>
    </UPage>
  </UContainer>
</template>
