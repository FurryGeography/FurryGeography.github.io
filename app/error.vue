<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{
  error: NuxtError
}>()

const { t } = useI18n()
const localePath = useLocalePath()

await useProfile()
await useCollaborators()

const i18nHead = useLocaleHead()

useHead({
  htmlAttrs: {
    lang: () => i18nHead.value.htmlAttrs.lang,
    dir: () => i18nHead.value.htmlAttrs.dir
  }
})

const isNotFound = computed(() => props.error.statusCode === 404)

useSeoMeta({
  title: () => (isNotFound.value ? t('error.notFound') : props.error.statusMessage)
})

const uiLocale = useUiLocale()
</script>

<template>
  <UApp :locale="uiLocale">
    <SiteSearch />

    <AppHeader />

    <UMain>
      <UContainer>
        <UPage>
          <UError
            :error="isNotFound ? { statusCode: 404, statusMessage: t('error.notFound'), message: t('error.notFoundDescription') } : error"
            :clear="{ label: t('error.backHome') }"
            :redirect="localePath('/')"
          />
        </UPage>
      </UContainer>
    </UMain>

    <AppFooter />
  </UApp>
</template>
