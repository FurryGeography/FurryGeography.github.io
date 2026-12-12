<script setup lang="ts">
/**
 * 分区标题：上方小标签（如 RESEARCH）+ 衬线体大标题，右侧插槽可放"查看全部"等链接。
 * 首页（HomeSection）和个人履历页共用，保证各页标题样式一致。
 * 传了 id 时可以作为目录的跳转目标，跳转后标题不会被顶部导航栏遮住。
 */
defineProps<{
  title: string
  eyebrow?: string
  id?: string
}>()
</script>

<template>
  <div class="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
    <div
      :id="id"
      class="scroll-mt-[calc(48px+45px+var(--ui-header-height))] lg:scroll-mt-[calc(48px+var(--ui-header-height))]"
    >
      <p
        v-if="eyebrow"
        class="mb-2 text-xs font-semibold tracking-[0.2em] text-primary uppercase"
      >
        {{ eyebrow }}
      </p>
      <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        {{ title }}
      </h2>
    </div>
    <slot name="right" />
  </div>
</template>
