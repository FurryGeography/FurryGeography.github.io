<script setup lang="ts">
/**
 * 首页的一个分区：上方是小标签 + 标题（右侧可放"查看全部"链接），下方是内容。
 * muted 为 true 时整条用浅灰底色，和白底分区交替，形成节奏。
 */
defineProps<{
  /** 标题上方的小标签，如 Research */
  eyebrow?: string
  title: string
  /** 右侧"查看全部"链接 */
  to?: string
  linkLabel?: string
  muted?: boolean
}>()
</script>

<template>
  <section
    class="py-16 sm:py-20"
    :class="muted ? 'border-y border-default bg-muted' : ''"
  >
    <UContainer>
      <SectionHeading
        :eyebrow="eyebrow"
        :title="title"
      >
        <template
          v-if="to && linkLabel"
          #right
        >
          <ULink
            :to="to"
            class="group inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-primary"
          >
            {{ linkLabel }}
            <UIcon
              name="i-lucide-arrow-right"
              class="size-4 transition-transform group-hover:translate-x-0.5"
            />
          </ULink>
        </template>
      </SectionHeading>
      <slot />
    </UContainer>
  </section>
</template>
