<script setup lang="ts">
import type { BadgeProps } from '@nuxt/ui'

/** 成果的状态（审稿中等）和类型（期刊论文等）标记，放在标题前面、和文字同一行 */
withDefaults(defineProps<{
  type: PublicationEntry['type']
  status?: PublicationEntry['status'] | null
  size?: BadgeProps['size']
}>(), {
  status: undefined,
  size: 'sm'
})

const { t } = useI18n()
</script>

<template>
  <!-- indent-0：外层段落用了悬挂缩进等样式时，不影响标记里的文字 -->
  <span class="me-2 inline-flex flex-wrap items-center gap-1.5 indent-0 align-middle">
    <UBadge
      v-if="status"
      :label="t(`publications.status.${status}`)"
      :size="size"
      color="warning"
      variant="subtle"
    />
    <UBadge
      :label="t(`publications.types.${type}`)"
      :size="size"
      color="neutral"
      variant="soft"
    />
  </span>
</template>
