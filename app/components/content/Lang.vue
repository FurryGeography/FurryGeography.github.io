<script setup lang="ts">
/**
 * Markdown 语言块：::lang{code="zh"} ... ::
 * 页面渲染前会由 localizeBody 预先过滤；这里只是兜底（例如在别处直接渲染 Markdown 时）。
 */
const props = defineProps<{
  code: string
}>()

const { locale } = useI18n()
</script>

<template>
  <slot v-if="props.code === locale" />
</template>
