<script setup lang="ts">
/**
 * 一条经历的详细介绍：默认收起，点"展开详细介绍"显示。
 * 收起时内容仍在页面里（unmount-on-hide=false），搜索引擎可以读到。
 */
defineProps<{
  summary?: LocalizedText | null
}>()

const open = defineModel<boolean>('open', { default: false })

const { t } = useI18n()
const { lt } = useLocalized()
</script>

<template>
  <UCollapsible
    v-if="lt(summary)"
    v-model:open="open"
    :unmount-on-hide="false"
    class="mt-1"
  >
    <UButton
      :label="open ? t('experience.hideDetails') : t('experience.showDetails')"
      trailing-icon="i-lucide-chevron-down"
      color="neutral"
      variant="link"
      size="sm"
      class="group px-0"
      :ui="{ trailingIcon: 'transition-transform duration-200 group-data-[state=open]:rotate-180' }"
    />
    <template #content>
      <LocalizedMarkdown
        :value="summary"
        class="mt-1 text-sm text-muted"
      />
    </template>
  </UCollapsible>
</template>
