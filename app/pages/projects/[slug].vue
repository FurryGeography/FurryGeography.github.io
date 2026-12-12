<script setup lang="ts">
const route = useRoute()
const { t } = useI18n()
const { lt, language } = useLocalized()
const localePath = useLocalePath()
const assetUrl = useAssetUrl()

const path = `/projects/${route.params.slug}`
const { data: page } = await useAsyncData(path, () => queryCollection('projects').path(path).first())
if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

const localized = useLocalizedPage(page)
const hasBody = computed(() => !!localized.value?.body.value.length)

const meta = computed(() =>
  [lt(page.value?.organization), formatPeriod(page.value?.period, language.value, t('common.present'))]
    .filter(Boolean)
    .join(' · ')
)

useSeoMeta({
  title: () => lt(page.value?.title),
  description: () => lt(page.value?.summary) || meta.value
})
</script>

<template>
  <UContainer v-if="page && localized">
    <UPage>
      <UPageHeader :title="lt(page.title)">
        <template #headline>
          <UButton
            :to="localePath('/projects')"
            :label="t('projects.back')"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="link"
            class="p-0"
          />
        </template>

        <template #description>
          <template v-if="page.publication">
            <p class="text-base">
              <AuthorList :authors="page.publication.authors" />
            </p>
            <p class="mt-1 mb-3 text-base">
              <em>{{ lt(page.publication.venue) }}</em>{{ page.publication.details ? `, ${page.publication.details}` : '' }}
            </p>
          </template>
          <p
            v-if="meta"
            class="text-base"
          >
            {{ meta }}
          </p>
          <p
            v-if="lt(page.topic)"
            class="mt-1 text-base italic"
          >
            {{ lt(page.topic) }}
          </p>
          <div
            v-if="page.links?.length || page.publication?.doi"
            class="mt-4 flex flex-wrap items-center gap-1.5"
          >
            <ResourceLinks
              :links="page.links"
              :doi="page.publication?.doi"
              size="sm"
            />
          </div>
        </template>
      </UPageHeader>

      <UPageBody>
        <figure v-if="page.image">
          <img
            :src="assetUrl(page.image.src)"
            :alt="lt(page.image.alt) || lt(page.title)"
            class="w-full rounded-lg"
          >
          <figcaption
            v-if="lt(page.image.caption)"
            class="mt-2 text-center text-sm text-muted"
          >
            <LocalizedMarkdown :value="page.image.caption" />
          </figcaption>
        </figure>

        <p
          v-if="lt(page.summary)"
          class="leading-7 text-toned"
        >
          {{ lt(page.summary) }}
        </p>

        <ContentRenderer
          v-if="hasBody"
          :value="localized"
        />

        <!-- 标签放在最下面，和成果详情页一致 -->
        <TagList
          :tags="page.tags"
          base="/projects"
          icon="i-lucide-tag"
          variant="outline"
        />
      </UPageBody>

      <template
        v-if="localized.body.toc?.links?.length"
        #right
      >
        <UContentToc :links="localized.body.toc.links" />
      </template>
    </UPage>
  </UContainer>
</template>
