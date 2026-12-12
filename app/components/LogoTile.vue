<script setup lang="ts">
/**
 * 统一大小的 logo 框：白底圆角方框，logo 按比例缩放放在中间（不裁切），
 * 深色模式下也保持白底，保证各家 logo 看起来一样大、一样整齐。没有 logo 时显示图标。
 */
withDefaults(defineProps<{
  src?: string
  alt?: string
  /** 没有 logo 时显示的图标 */
  icon?: string
}>(), {
  src: undefined,
  alt: '',
  icon: 'i-lucide-building-2'
})
</script>

<template>
  <div
    v-if="src"
    class="flex size-12 shrink-0 items-center justify-center rounded-lg border border-default bg-white p-1.5"
  >
    <img
      :src="src"
      :alt="alt"
      loading="lazy"
      class="max-h-full max-w-full object-contain"
    >
  </div>
  <div
    v-else
    class="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
  >
    <UIcon
      :name="icon"
      class="size-6"
    />
  </div>
</template>
