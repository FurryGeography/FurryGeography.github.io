<script setup lang="ts">
const { lt } = useLocalized()
const colorMode = useColorMode()
const assetUrl = useAssetUrl()

const { data: profile } = await useProfile()
await useCollaborators()

const color = computed(() => colorMode.value === 'dark' ? '#020618' : 'white')
const siteName = computed(() => lt(profile.value?.name))

// html lang、dir（从右往左书写的语言）、hreflang 等多语言 SEO 标签
const i18nHead = useLocaleHead()

useHead({
  htmlAttrs: {
    lang: () => i18nHead.value.htmlAttrs.lang,
    dir: () => i18nHead.value.htmlAttrs.dir
  },
  link: () => [
    { rel: 'icon', type: 'image/png', href: assetUrl('/icon.png') },
    ...(i18nHead.value.link ?? [])
  ],
  meta: () => [
    { charset: 'utf-8' },
    { name: 'viewport', content: 'width=device-width, initial-scale=1' },
    { key: 'theme-color', name: 'theme-color', content: color.value },
    ...(i18nHead.value.meta ?? [])
  ],
  titleTemplate: (title?: string) => (title && title !== siteName.value ? `${title} - ${siteName.value}` : siteName.value)
})

useSeoMeta({
  twitterCard: 'summary_large_image'
})

/** Nuxt UI 组件自带文字（如按钮的无障碍标签）跟随当前语言，见 modules/ui-locales.ts */
const uiLocale = useUiLocale()
</script>

<template>
  <UApp :locale="uiLocale">
    <NuxtLoadingIndicator />

    <!-- 全站搜索弹窗，由导航栏的搜索按钮或 Ctrl/⌘ + K 打开 -->
    <SiteSearch />

    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
