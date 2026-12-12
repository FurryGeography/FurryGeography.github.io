<script setup lang="ts">
import type { ButtonProps } from '@nuxt/ui'

interface ResourceLink {
  /** 显示名称见 i18n/locales/*.json 的 links.<type>，图标见 app.config.ts 的 site.linkIcons */
  type: string
  url: string
}

const props = withDefaults(defineProps<{
  links?: ResourceLink[]
  /** 有 DOI 时自动加一个 DOI 链接 */
  doi?: string
  size?: ButtonProps['size']
}>(), {
  links: () => [],
  doi: undefined,
  size: 'xs'
})

const appConfig = useAppConfig()
const label = useMessageLabel()
const resolveLink = useResolveLink()

const items = computed(() => {
  const all: ResourceLink[] = [...props.links]
  if (props.doi) {
    all.push({ type: 'doi', url: `https://doi.org/${props.doi}` })
  }
  return all.map(link => ({
    ...resolveLink(link.url),
    label: label('links', link.type),
    icon: appConfig.site.linkIcons[link.type] ?? 'i-lucide-link'
  }))
})
</script>

<template>
  <UButton
    v-for="(item, index) in items"
    :key="index"
    v-bind="item"
    :size="size"
    color="neutral"
    variant="outline"
  />
</template>
