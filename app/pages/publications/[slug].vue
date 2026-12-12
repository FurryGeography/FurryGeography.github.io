<script setup lang="ts">
const route = useRoute()
const { t } = useI18n()
const { lt } = useLocalized()
const localePath = useLocalePath()
const assetUrl = useAssetUrl()

const path = `/publications/${route.params.slug}`
const { data: page } = await useAsyncData(path, () => queryCollection('publications').path(path).first())
if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

const localized = useLocalizedPage(page)
const hasBody = computed(() => !!localized.value?.body.value.length)

const venueSuffix = computed(() => {
  const details = page.value?.details ? `, ${page.value.details}` : ''
  return `${details} · ${getYear(page.value?.date)}`
})

useSeoMeta({
  title: () => lt(page.value?.title),
  description: () => lt(page.value?.summary) || lt(page.value?.abstract)
})
</script>

<template>
  <UContainer v-if="page && localized">
    <UPage>
      <UPageHeader :title="lt(page.title)">
        <template #headline>
          <UButton
            :to="localePath('/publications')"
            :label="t('publications.back')"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="link"
            class="p-0"
          />
        </template>

        <template #description>
          <p class="text-base">
            <AuthorList :authors="page.authors" />
          </p>
          <p class="mt-1 text-base">
            <em>{{ lt(page.venue) }}</em>{{ venueSuffix }}
          </p>
          <!-- 状态、类型标记一行，资源链接另起一行 -->
          <div class="mt-4 flex flex-wrap items-center gap-1.5">
            <UBadge
              v-if="page.status"
              :label="t(`publications.status.${page.status}`)"
              color="warning"
              variant="subtle"
            />
            <UBadge
              :label="t(`publications.types.${page.type}`)"
              color="neutral"
              variant="soft"
            />
          </div>
          <div
            v-if="page.links?.length || page.doi"
            class="mt-3 flex flex-wrap items-center gap-1.5"
          >
            <ResourceLinks
              :links="page.links"
              :doi="page.doi"
              size="sm"
            />
          </div>
        </template>
      </UPageHeader>

      <UPageBody>
        <figure v-if="page.image">
          <img
            :src="assetUrl(page.image.src)"
            :alt="lt(page.image.alt) || lt(page.image.caption) || lt(page.title)"
            class="w-full rounded-lg"
          >
          <figcaption
            v-if="lt(page.image.caption)"
            class="mt-2 text-center text-sm text-muted"
          >
            <LocalizedMarkdown :value="page.image.caption" />
          </figcaption>
        </figure>

        <section v-if="lt(page.abstract)">
          <h2 class="mb-3 text-xl font-bold text-highlighted">
            {{ t('publications.abstract') }}
          </h2>
          <p class="leading-7 text-toned">
            {{ lt(page.abstract) }}
          </p>
        </section>
        <p
          v-else-if="lt(page.summary)"
          class="leading-7 text-toned"
        >
          {{ lt(page.summary) }}
        </p>

        <ContentRenderer
          v-if="hasBody"
          :value="localized"
        />

        <TagList
          :tags="page.tags"
          base="/publications"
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
