<script setup lang="ts">
const props = defineProps<{
  publication: PublicationEntry
}>()

const { lt } = useLocalized()
const localePath = useLocalePath()

/** 期刊名之后的部分：卷期页码 · 年份 */
const venueSuffix = computed(() => {
  const details = props.publication.details ? `, ${props.publication.details}` : ''
  return `${details} · ${getYear(props.publication.date)}`
})
</script>

<template>
  <article class="flex flex-col gap-1.5">
    <!-- 状态、类型标记放在标题前面，同一行 -->
    <p class="leading-7">
      <PublicationBadges
        :type="publication.type"
        :status="publication.status"
      />
      <ULink
        :to="localePath(publication.path)"
        class="font-semibold text-highlighted hover:text-primary"
      >
        {{ lt(publication.title) }}
      </ULink>
    </p>

    <p class="text-sm text-muted">
      <AuthorList :authors="publication.authors" />
    </p>

    <p class="text-sm text-muted">
      <em>{{ lt(publication.venue) }}</em>{{ venueSuffix }}
    </p>

    <div
      v-if="publication.links?.length || publication.doi"
      class="mt-1 flex flex-wrap items-center gap-1.5"
    >
      <ResourceLinks
        :links="publication.links"
        :doi="publication.doi"
      />
    </div>
  </article>
</template>
