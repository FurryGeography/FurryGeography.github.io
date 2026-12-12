<script setup lang="ts">
import type { DropdownMenuItem, NavigationMenuItem } from '@nuxt/ui'

const route = useRoute()
const { t, locale, locales } = useI18n()
const { lt } = useLocalized()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()
const { data: profile } = useProfile()

const open = ref(false)

/** 当前页面是否在某个栏目下（含详情页） */
function inSection(path: string) {
  const base = localePath(path)
  return route.path === base || route.path.startsWith(`${base}/`)
}

const items = computed<NavigationMenuItem[]>(() => [{
  label: t('nav.home'),
  to: localePath('/'),
  active: route.path === localePath('/')
}, {
  label: t('nav.experience'),
  to: localePath('/experience'),
  active: inSection('/experience')
}, {
  label: t('nav.publications'),
  to: localePath('/publications'),
  active: inSection('/publications')
}, {
  label: t('nav.projects'),
  to: localePath('/projects'),
  active: inSection('/projects')
}, {
  label: t('nav.toolkit'),
  to: localePath('/toolkit'),
  active: inSection('/toolkit')
}])

/** 语言列表来自 nuxt.config.ts 的 locales */
const otherLocales = computed(() => locales.value.filter(item => item.code !== locale.value))
const currentLocaleName = computed(() => locales.value.find(item => item.code === locale.value)?.name ?? locale.value)

/** 三种及以上语言时用下拉菜单 */
const localeItems = computed<DropdownMenuItem[]>(() => locales.value.map(item => ({
  label: item.name ?? item.code,
  to: switchLocalePath(item.code),
  // 切换语言的链接已经带好目标语言，不让 ULink 再加当前语言前缀
  locale: false,
  active: item.code === locale.value
})))
</script>

<template>
  <UHeader
    v-model:open="open"
    :to="localePath('/')"
  >
    <template #title>
      <span class="font-serif text-lg font-semibold text-highlighted">{{ lt(profile?.name) }}</span>
    </template>

    <UNavigationMenu
      :items="items"
      variant="link"
    />

    <template #right>
      <!-- 搜索：大屏显示输入框样式，小屏只显示图标；弹窗见 components/SiteSearch.vue -->
      <UContentSearchButton
        :collapsed="false"
        class="hidden lg:inline-flex"
      />
      <UContentSearchButton class="lg:hidden" />

      <!-- 只有两种语言：一键切换到另一种 -->
      <UButton
        v-if="otherLocales.length === 1"
        :to="switchLocalePath(otherLocales[0]!.code)"
        :locale="false"
        :label="otherLocales[0]!.name ?? otherLocales[0]!.code"
        :lang="otherLocales[0]!.language"
        :aria-label="t('language.switchLabel')"
        icon="i-lucide-languages"
        color="neutral"
        variant="ghost"
      />

      <UDropdownMenu
        v-else-if="otherLocales.length > 1"
        :items="localeItems"
        :content="{ align: 'end' }"
      >
        <UButton
          :label="currentLocaleName"
          :aria-label="t('language.switchLabel')"
          icon="i-lucide-languages"
          trailing-icon="i-lucide-chevron-down"
          color="neutral"
          variant="ghost"
        />
      </UDropdownMenu>

      <UColorModeButton />
    </template>

    <template #body>
      <UNavigationMenu
        :items="items"
        orientation="vertical"
        class="-mx-2.5"
      />
    </template>
  </UHeader>
</template>
