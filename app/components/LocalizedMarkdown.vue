<script setup lang="ts">
/** 渲染内容里的多语言 Markdown 字段（例如 profile.bio、经历的 summary） */
const props = defineProps<{
  value?: LocalizedText | null
}>()

const { lt } = useLocalized()

const text = computed(() => lt(props.value))
</script>

<template>
  <MDC
    v-if="text"
    :value="text"
    class="*:first:mt-0 *:last:mb-0"
  />
</template>
