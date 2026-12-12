<script setup lang="ts">
const appConfig = useAppConfig()
const { t } = useI18n()
const { lt } = useLocalized()
const { data: profile } = useProfile()
const { data: friendLinks } = useFriendLinks()
const assetUrl = useAssetUrl()

const year = new Date().getFullYear()
</script>

<template>
  <USeparator class="h-px" />

  <UFooter :ui="{ top: 'pt-8 pb-0 lg:pt-6 lg:pb-0' }">
    <!-- 友情链接：content/links.yml，没有链接时不显示 -->
    <template
      v-if="friendLinks?.length"
      #top
    >
      <UContainer>
        <nav
          :aria-label="t('footer.friendLinks')"
          class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm lg:justify-start"
        >
          <span class="font-medium text-highlighted">{{ t('footer.friendLinks') }}</span>
          <ULink
            v-for="link in friendLinks"
            :key="link.url"
            :to="link.url"
            :title="lt(link.description) || undefined"
            target="_blank"
            class="inline-flex items-center gap-1.5 text-muted hover:text-primary"
          >
            <template v-if="link.icon">
              <UIcon
                v-if="link.icon.startsWith('i-')"
                :name="link.icon"
                class="size-4 shrink-0"
              />
              <img
                v-else
                :src="assetUrl(link.icon)"
                alt=""
                loading="lazy"
                class="h-4 w-auto shrink-0"
              >
            </template>
            {{ lt(link.name) }}
          </ULink>
        </nav>
      </UContainer>
    </template>

    <template #left>
      <p class="text-muted text-sm">
        © {{ year }} {{ lt(profile?.name) }}.
        <i18n-t
          keypath="footer.license"
          scope="global"
        >
          <template #license>
            <UButton
              :to="appConfig.site.license.url"
              :label="appConfig.site.license.label"
              target="_blank"
              color="neutral"
              variant="link"
              class="p-0 align-baseline underline"
            />
          </template>
        </i18n-t>
      </p>
    </template>

    <template #right>
      <UButton
        v-for="link in profile?.social"
        :key="link.url"
        :to="link.url"
        :target="link.url.startsWith('http') ? '_blank' : undefined"
        :icon="link.icon"
        :aria-label="link.label"
        color="neutral"
        variant="ghost"
      />
    </template>
  </UFooter>
</template>
