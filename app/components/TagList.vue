<script setup lang="ts">
import type { BadgeProps } from '@nuxt/ui'

/**
 * 可点击的标签：点击后进入所在栏目的列表页，只显示带同一标签的条目（`/projects?tag=working`）。
 * 显示文字见 i18n/locales/*.json 的 `tags.<键>`。
 */
const props = withDefaults(defineProps<{
  /** 没写标签的页面，数据库里是 null */
  tags?: string[] | null
  /** 所在栏目的列表页，如 '/projects' */
  base: string
  size?: BadgeProps['size']
  variant?: BadgeProps['variant']
  icon?: string
}>(), {
  tags: () => [],
  size: 'md',
  variant: 'soft',
  icon: undefined
})

const label = useMessageLabel()
const localePath = useLocalePath()

const items = computed(() => (props.tags ?? []).map(tag => ({
  key: tag,
  label: label('tags', tag),
  to: localePath({ path: props.base, query: { tag } })
})))
</script>

<template>
  <!-- relative z-10：放在整张可点击的卡片里时，标签浮在卡片链接之上，可以单独点击 -->
  <div
    v-if="items.length"
    class="relative z-10 flex flex-wrap gap-1.5"
  >
    <ULink
      v-for="item in items"
      :key="item.key"
      :to="item.to"
      :locale="false"
      class="rounded-md"
    >
      <UBadge
        :label="item.label"
        :icon="icon"
        :size="size"
        :variant="variant"
        color="neutral"
        class="cursor-pointer transition-colors hover:text-primary"
      />
    </ULink>
  </div>
</template>
