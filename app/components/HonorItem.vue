<script setup lang="ts">
/**
 * 一条资格证书或奖项。card 为 true 时显示成卡片（获奖情况两列排列），否则是一行（图标在左）。
 */
interface Honor {
  title: LocalizedText
  issuer: LocalizedText
  issuerUrl?: string | null
  date: string
  url?: string | null
  summary?: LocalizedText | null
}

defineProps<{
  item: Honor
  icon: string
  card?: boolean
}>()

const { lt, language } = useLocalized()
const resolveLink = useResolveLink()
</script>

<template>
  <li :class="card ? 'flex flex-col rounded-lg border border-default bg-default p-5' : 'flex gap-4'">
    <div :class="card ? 'mb-4 flex items-start justify-between gap-3' : 'shrink-0'">
      <div class="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <UIcon
          :name="icon"
          class="size-5"
        />
      </div>
      <span
        v-if="card"
        class="text-sm text-muted"
      >{{ formatDate(item.date, language, 'month') }}</span>
    </div>

    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4">
        <ULink
          v-if="item.url"
          v-bind="resolveLink(item.url)"
          class="font-semibold text-highlighted hover:text-primary"
        >
          {{ lt(item.title) }}
        </ULink>
        <span
          v-else
          class="font-semibold text-highlighted"
        >{{ lt(item.title) }}</span>
        <span
          v-if="!card"
          class="text-sm text-muted"
        >{{ formatDate(item.date, language, 'month') }}</span>
      </div>
      <p class="mt-0.5 text-sm text-toned">
        <ULink
          v-if="item.issuerUrl"
          v-bind="resolveLink(item.issuerUrl)"
          class="inline-flex items-center gap-1 hover:text-primary"
        >
          {{ lt(item.issuer) }}
          <UIcon
            name="i-lucide-external-link"
            class="size-3.5 shrink-0"
          />
        </ULink>
        <template v-else>
          {{ lt(item.issuer) }}
        </template>
      </p>
      <LocalizedMarkdown
        :value="item.summary"
        class="mt-2 text-sm text-muted"
      />
    </div>
  </li>
</template>
