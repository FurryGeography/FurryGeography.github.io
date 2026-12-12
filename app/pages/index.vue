<script setup lang="ts">
const { t } = useI18n()
const { lt, language } = useLocalized()
const localePath = useLocalePath()
const resolveLink = useResolveLink()
const assetUrl = useAssetUrl()

const { data: profile } = await useProfile()
const { data: experience } = await useAsyncData('experience', () => queryCollection('experience').first())
const { data: publications } = await usePublicationList(5)

const cv = computed(() => lt(profile.value?.cv))

/** 地图上的点：履历里写了 map 的教育、工作经历 */
const mapPoints = computed<MapPoint[]>(() => {
  const period = (value: { start: string, end?: string }) => formatPeriod(value, language.value, t('common.present'), 'year')
  const education = (experience.value?.education ?? []).flatMap(item => item.map
    ? [{ ...item.map, name: lt(item.institution), subtitle: lt(item.degree), location: lt(item.map.location), period: period(item.period) }]
    : [])
  const work = (experience.value?.work ?? []).flatMap(item => item.map
    ? [{ ...item.map, name: lt(item.organization), subtitle: lt(item.position), location: lt(item.map.location), period: period(item.period) }]
    : [])
  return [...education, ...work] as MapPoint[]
})

useSeoMeta({
  title: () => lt(profile.value?.name),
  description: () => `${lt(profile.value?.name)} · ${lt(profile.value?.role)}`
})
</script>

<template>
  <div v-if="profile">
    <div class="relative isolate overflow-hidden">
      <TopoBackground />
      <UContainer class="py-12 sm:py-16">
        <div class="grid gap-10 lg:grid-cols-3">
          <aside class="flex flex-col items-center gap-4 text-center">
            <img
              v-if="profile.avatar"
              :src="assetUrl(profile.avatar)"
              :alt="lt(profile.name)"
              class="size-40 rounded-full object-cover ring-4 ring-default"
            >

            <div>
              <h1 class="text-3xl font-bold text-highlighted">
                {{ lt(profile.name) }}
              </h1>
              <p
                v-if="lt(profile.pronouns)"
                class="mt-1 text-sm text-muted"
              >
                {{ lt(profile.pronouns) }}
              </p>
            </div>

            <p class="text-lg text-toned">
              {{ lt(profile.role) }}
            </p>

            <ul class="flex flex-col gap-1 text-sm text-muted">
              <li
                v-for="(affiliation, index) in profile.affiliations"
                :key="index"
              >
                <ULink
                  v-if="affiliation.url"
                  :to="affiliation.url"
                  target="_blank"
                  class="hover:text-primary"
                >
                  {{ lt(affiliation.name) }}
                </ULink>
                <span v-else>{{ lt(affiliation.name) }}</span>
              </li>
            </ul>

            <div class="flex flex-wrap justify-center gap-1">
              <UButton
                v-for="link in profile.social"
                :key="link.url"
                v-bind="resolveLink(link.url)"
                :icon="link.icon"
                :aria-label="link.label"
                color="neutral"
                variant="ghost"
                size="lg"
              />
            </div>

            <UButton
              v-if="cv"
              v-bind="resolveLink(cv)"
              :label="t('home.downloadCv')"
              icon="i-lucide-download"
              variant="subtle"
            />
          </aside>

          <div class="flex flex-col gap-10 lg:col-span-2">
            <LocalizedMarkdown :value="profile.bio" />

            <div class="grid gap-8 sm:grid-cols-2">
              <section>
                <h2 class="mb-4 text-xl font-semibold text-highlighted">
                  {{ t('home.interests') }}
                </h2>
                <ul class="flex flex-col gap-2">
                  <li
                    v-for="(interest, index) in profile.interests"
                    :key="index"
                    class="flex items-center gap-2 text-toned"
                  >
                    <UIcon
                      name="i-lucide-book-open"
                      class="size-4 shrink-0 text-primary"
                    />
                    {{ lt(interest) }}
                  </li>
                </ul>
              </section>

              <section v-if="experience?.education?.length">
                <h2 class="mb-4 text-xl font-semibold text-highlighted">
                  {{ t('home.education') }}
                </h2>
                <ul class="flex flex-col gap-3">
                  <li
                    v-for="(item, index) in experience.education"
                    :key="index"
                    class="flex gap-2"
                  >
                    <UIcon
                      name="i-lucide-graduation-cap"
                      class="mt-0.5 size-4 shrink-0 text-primary"
                    />
                    <div>
                      <p class="font-medium text-highlighted">
                        {{ lt(item.degree) }}
                      </p>
                      <p class="text-sm text-muted">
                        {{ lt(item.institution) }} · {{ formatPeriod(item.period, language, t('common.present'), 'year') }}
                      </p>
                    </div>
                  </li>
                </ul>
              </section>
            </div>
          </div>
        </div>
      </UContainer>
    </div>

    <!-- 以下各分区白底、灰底交替 -->
    <HomeSection
      v-if="lt(profile.research) || profile.researchAreas?.length"
      :eyebrow="t('home.eyebrow.research')"
      :title="t('home.research')"
      muted
    >
      <LocalizedMarkdown
        :value="profile.research"
        class="max-w-3xl text-toned"
      />
      <ul
        v-if="profile.researchAreas?.length"
        class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <li
          v-for="(area, index) in profile.researchAreas"
          :key="index"
          class="rounded-lg border border-default bg-default p-5"
        >
          <div class="mb-4 flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
            <UIcon
              :name="area.icon"
              class="size-5"
            />
          </div>
          <h3 class="font-semibold text-highlighted">
            {{ lt(area.title) }}
          </h3>
          <p class="mt-1.5 text-sm leading-6 text-muted">
            {{ lt(area.description) }}
          </p>
        </li>
      </ul>
    </HomeSection>

    <HomeSection
      v-if="publications?.length"
      :eyebrow="t('home.eyebrow.publications')"
      :title="t('home.recentPublications')"
      :to="localePath('/publications')"
      :link-label="t('home.allPublications')"
    >
      <!-- 每条：状态、类型标记 + 引用格式；下一行是资源链接（引用里已有 DOI，这里不再重复 DOI 按钮） -->
      <ul class="flex flex-col gap-6">
        <li
          v-for="publication in publications"
          :key="publication.id"
          class="flex flex-col gap-2"
        >
          <PublicationCitation
            :publication="publication"
            class="leading-7 text-toned"
          >
            <template #before>
              <PublicationBadges
                :type="publication.type"
                :status="publication.status"
              />
            </template>
          </PublicationCitation>
          <div
            v-if="publication.links?.length"
            class="flex flex-wrap items-center gap-1.5"
          >
            <ResourceLinks :links="publication.links" />
          </div>
        </li>
      </ul>
    </HomeSection>

    <!-- 我的地理足迹：滚动到这里才加载地图 -->
    <HomeSection
      v-if="mapPoints.length"
      id="geography"
      :eyebrow="t('home.eyebrow.geography')"
      :title="t('home.geography')"
      muted
    >
      <LazyGeographyMap
        hydrate-on-visible
        :points="mapPoints"
      />
    </HomeSection>
  </div>
</template>
