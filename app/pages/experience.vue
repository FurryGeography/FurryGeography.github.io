<script setup lang="ts">
const { t } = useI18n()
const { lt, language } = useLocalized()
const assetUrl = useAssetUrl()

const { data: experience } = await useAsyncData('experience', () => queryCollection('experience').first())

interface Period {
  start: string
  end?: string | null
}

/** 一条经历（一个学位或一个职位） */
interface Entry {
  title: LocalizedText
  organization: LocalizedText
  url?: string | null
  logo?: string | null
  period: Period
  summary?: LocalizedText | null
}

interface Role {
  /** 展开状态用的键 */
  id: string
  title: string
  period: string
  /** 仍在进行（没有结束日期）：时间线上的圆点用主色 */
  current: boolean
  url?: string
  summary?: LocalizedText | null
}

/** 同一单位、在列表里相邻的经历合并成一组，像领英那样：一个 logo + 单位名，下面列出各个职位 */
interface Group {
  key: string
  organization: string
  url?: string
  logo?: string
  period: string
  roles: Role[]
}

const formatRange = (period: Period) => formatPeriod({ start: period.start, end: period.end ?? undefined }, language.value, t('common.present'))

/** 教育背景里某个学校的 logo 和网址（工作单位和学校同名时，组的 logo 优先用它） */
function institutionOf(name: string) {
  const item = experience.value?.education.find(education => lt(education.institution) === name)
  return item ? { logo: item.logo ?? undefined, url: item.url ?? undefined } : undefined
}

function groupEntries(entries: Entry[], prefix: string): Group[] {
  const groups: { organization: string, entries: Entry[] }[] = []
  for (const entry of entries) {
    const organization = lt(entry.organization)
    const last = groups.at(-1)
    if (last && last.organization === organization) {
      last.entries.push(entry)
    } else {
      groups.push({ organization, entries: [entry] })
    }
  }

  let index = 0
  return groups.map(({ organization, entries: items }, groupIndex) => {
    // logo：各职位相同就用它；不同时（如实验室 logo 和学校 logo）优先用教育背景里同一学校的 logo，否则用第一个
    const logos = [...new Set(items.map(item => item.logo).filter(Boolean))] as string[]
    const urls = [...new Set(items.map(item => item.url).filter(Boolean))] as string[]
    const institution = logos.length > 1 || urls.length > 1 ? institutionOf(organization) : undefined
    const logo = logos.length > 1 ? (institution?.logo ?? logos[0]) : logos[0]
    const url = urls.length > 1 ? (institution?.url ?? urls[0]) : urls[0]

    // 整组的时间：最早的开始到最晚的结束（有一个职位仍在进行就是"至今"）
    const start = items.map(item => item.period.start).sort()[0]!
    const ends = items.map(item => item.period.end)
    const end = ends.some(value => !value) ? undefined : (ends as string[]).sort().at(-1)

    return {
      key: `${prefix}-${groupIndex}`,
      organization,
      url,
      logo: logo ? assetUrl(logo) : undefined,
      period: formatRange({ start, end }),
      roles: items.map(item => ({
        id: `${prefix}-${index++}`,
        title: lt(item.title),
        period: formatRange(item.period),
        current: !item.period.end,
        url: item.url ?? undefined,
        summary: item.summary
      }))
    }
  })
}

/** 教育背景、工作经历：详细介绍默认收起，点击展开 */
const timelines = computed(() => [
  {
    key: 'education',
    title: t('experience.education'),
    eyebrow: t('experience.eyebrow.education'),
    icon: 'i-lucide-graduation-cap',
    groups: groupEntries((experience.value?.education ?? []).map(item => ({ ...item, title: item.degree, organization: item.institution })), 'education')
  },
  {
    key: 'work',
    title: t('experience.work'),
    eyebrow: t('experience.eyebrow.work'),
    icon: 'i-lucide-briefcase',
    groups: groupEntries((experience.value?.work ?? []).map(item => ({ ...item, title: item.position })), 'work')
  }
].filter(section => section.groups.length))

/** 各条经历的展开状态 */
const expanded = reactive<Record<string, boolean>>({})

/** 资格证书、获奖情况：按日期倒序，最新的在前 */
const newestFirst = <T extends { date: string }>(items: T[] | undefined) =>
  [...(items ?? [])].sort((a, b) => String(b.date).localeCompare(String(a.date)))

const honors = computed(() => [
  { key: 'qualifications', title: t('experience.qualifications'), eyebrow: t('experience.eyebrow.qualifications'), icon: 'i-lucide-badge-check', items: newestFirst(experience.value?.qualifications) },
  { key: 'awards', title: t('experience.awards'), eyebrow: t('experience.eyebrow.awards'), icon: 'i-lucide-award', items: newestFirst(experience.value?.awards) }
].filter(section => section.items.length))

/** 右侧目录：跳到各个小标题（只列出有内容的部分） */
const tocLinks = computed(() => [
  ...timelines.value.map(section => ({ id: section.key, text: section.title, depth: 2 })),
  ...honors.value.map(section => ({ id: section.key, text: section.title, depth: 2 })),
  ...(experience.value?.skills.length ? [{ id: 'skills', text: t('experience.skills'), depth: 2 }] : []),
  ...(experience.value?.languages.length ? [{ id: 'languages', text: t('experience.languages'), depth: 2 }] : [])
])

useSeoMeta({
  title: () => t('experience.title'),
  description: () => t('experience.description')
})
</script>

<template>
  <UContainer v-if="experience">
    <UPage>
      <UPageHeader
        :title="t('experience.title')"
        :description="t('experience.description')"
      />

      <!-- 各分区之间用细线分隔 -->
      <UPageBody class="flex flex-col gap-12 *:not-first:border-t *:not-first:border-default *:not-first:pt-12">
        <section
          v-for="section in timelines"
          :key="section.key"
        >
          <SectionHeading
            :id="section.key"
            :eyebrow="section.eyebrow"
            :title="section.title"
          />

          <ol>
            <li
              v-for="(group, groupIndex) in section.groups"
              :key="group.key"
              class="relative flex gap-4 pb-10 last:pb-0"
            >
              <!-- 时间线竖线：从 logo 下方连到下一组的 logo；多个职位的组，竖线还要穿过各职位的圆点 -->
              <span
                v-if="groupIndex < section.groups.length - 1 || group.roles.length > 1"
                class="absolute top-14 bottom-2 left-6 border-l border-default"
                aria-hidden="true"
              />
              <LogoTile
                :src="group.logo"
                :alt="group.organization"
                :icon="section.icon"
              />

              <div class="min-w-0 flex-1 pt-0.5">
                <!-- 只有一个职位：时间、职位、单位 -->
                <template v-if="group.roles.length === 1">
                  <p class="text-sm text-dimmed">
                    {{ group.roles[0]!.period }}
                  </p>
                  <p class="font-semibold text-highlighted">
                    {{ group.roles[0]!.title }}
                  </p>
                  <ULink
                    v-if="group.url"
                    :to="group.url"
                    target="_blank"
                    class="text-sm text-toned hover:text-primary"
                  >
                    {{ group.organization }}
                  </ULink>
                  <p
                    v-else
                    class="text-sm text-toned"
                  >
                    {{ group.organization }}
                  </p>
                  <ExperienceDetails
                    v-model:open="expanded[group.roles[0]!.id]"
                    :summary="group.roles[0]!.summary"
                  />
                </template>

                <!-- 同一单位多个职位：单位和总时间在上，各职位列在下面 -->
                <template v-else>
                  <ULink
                    v-if="group.url"
                    :to="group.url"
                    target="_blank"
                    class="font-semibold text-highlighted hover:text-primary"
                  >
                    {{ group.organization }}
                  </ULink>
                  <p
                    v-else
                    class="font-semibold text-highlighted"
                  >
                    {{ group.organization }}
                  </p>
                  <p class="text-sm text-dimmed">
                    {{ group.period }}
                  </p>
                  <!-- 各职位：在 logo 下方那条时间线上各有一个圆点（领英式），进行中的职位圆点用主色 -->
                  <ul class="mt-4 flex flex-col gap-5">
                    <li
                      v-for="(role, roleIndex) in group.roles"
                      :key="role.id"
                      class="relative"
                    >
                      <span
                        class="absolute top-[7px] -left-[44.5px] size-2.5 rounded-full ring-4 ring-(--ui-bg)"
                        :class="role.current ? 'bg-primary' : 'bg-accented'"
                        aria-hidden="true"
                      />
                      <!-- 最后一组的最后一个职位：遮住圆点以下多出来的竖线 -->
                      <span
                        v-if="groupIndex === section.groups.length - 1 && roleIndex === group.roles.length - 1"
                        class="absolute top-[17px] bottom-0 -left-[41px] w-1 bg-default"
                        aria-hidden="true"
                      />
                      <ULink
                        v-if="role.url && role.url !== group.url"
                        :to="role.url"
                        target="_blank"
                        class="font-medium text-highlighted hover:text-primary"
                      >
                        {{ role.title }}
                      </ULink>
                      <p
                        v-else
                        class="font-medium text-highlighted"
                      >
                        {{ role.title }}
                      </p>
                      <p class="text-sm text-dimmed">
                        {{ role.period }}
                      </p>
                      <ExperienceDetails
                        v-model:open="expanded[role.id]"
                        :summary="role.summary"
                      />
                    </li>
                  </ul>
                </template>
              </div>
            </li>
          </ol>
        </section>

        <section
          v-for="section in honors"
          :key="section.key"
        >
          <SectionHeading
            :id="section.key"
            :eyebrow="section.eyebrow"
            :title="section.title"
          />
          <!-- 获奖情况：两列卡片；资格证书：一行一条 -->
          <ul :class="section.key === 'awards' ? 'grid gap-4 sm:grid-cols-2' : 'flex flex-col gap-6'">
            <HonorItem
              v-for="(item, index) in section.items"
              :key="index"
              :item="item"
              :icon="section.icon"
              :card="section.key === 'awards'"
            />
          </ul>
        </section>

        <div class="grid gap-10 md:grid-cols-2">
          <section v-if="experience.skills.length">
            <SectionHeading
              id="skills"
              :eyebrow="t('experience.eyebrow.skills')"
              :title="t('experience.skills')"
            />
            <div class="flex flex-col gap-5">
              <div
                v-for="(group, index) in experience.skills"
                :key="index"
              >
                <p class="mb-2 font-medium text-toned">
                  {{ lt(group.group) }}
                </p>
                <div class="flex flex-wrap gap-2">
                  <UBadge
                    v-for="(skill, i) in group.items"
                    :key="i"
                    :label="lt(skill)"
                    color="neutral"
                    variant="subtle"
                  />
                </div>
              </div>
            </div>
          </section>

          <section v-if="experience.languages.length">
            <SectionHeading
              id="languages"
              :eyebrow="t('experience.eyebrow.languages')"
              :title="t('experience.languages')"
            />
            <div class="flex flex-col gap-4">
              <div
                v-for="(spoken, index) in experience.languages"
                :key="index"
              >
                <div class="mb-1 flex justify-between text-sm">
                  <span class="text-toned">{{ lt(spoken.name) }}</span>
                  <span class="text-muted">{{ spoken.percent }}%</span>
                </div>
                <UProgress
                  :model-value="spoken.percent"
                  size="sm"
                />
              </div>
            </div>
          </section>
        </div>
      </UPageBody>

      <template
        v-if="tocLinks.length"
        #right
      >
        <UContentToc :links="tocLinks" />
      </template>
    </UPage>
  </UContainer>
</template>
