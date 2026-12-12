<script setup lang="ts">
/** 列表页顶部的"当前按某个标签筛选"提示，带清除按钮 */
const props = defineProps<{
  tag: string
  count: number
  /** 清除筛选后回到的列表页，如 '/projects' */
  base: string
}>()

const { t } = useI18n()
const label = useMessageLabel()
const localePath = useLocalePath()

const tagLabel = computed(() => label('tags', props.tag))
</script>

<template>
  <div class="mb-8 flex flex-wrap items-center gap-3 rounded-lg border border-default bg-elevated/50 px-4 py-3">
    <UIcon
      name="i-lucide-tag"
      class="size-4 shrink-0 text-primary"
    />
    <p class="text-sm text-toned">
      {{ t('common.taggedWith', { tag: tagLabel, count }) }}
    </p>
    <UButton
      :to="localePath(base)"
      :locale="false"
      :label="t('common.clearFilter')"
      icon="i-lucide-x"
      color="neutral"
      variant="ghost"
      size="xs"
      class="ms-auto"
    />
  </div>
</template>
