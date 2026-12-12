import type { PublicationsCollectionItem } from '@nuxt/content'

/** 成果列表里的一条：可能来自 content/publications/，也可能是写了 publication 的项目 */
export interface PublicationEntry {
  id: string
  /** 点击标题进入的页面：论文页或项目页 */
  path: string
  title: LocalizedText
  authors: string[]
  date: string
  type: PublicationsCollectionItem['type']
  status?: PublicationsCollectionItem['status']
  venue: LocalizedText
  details?: string
  doi?: string
  featured?: boolean
  tags?: string[]
  links?: PublicationsCollectionItem['links']
}

/** 合并论文和"列入成果"的项目，按日期从新到旧排序 */
export async function fetchPublicationEntries(): Promise<PublicationEntry[]> {
  const [papers, projects] = await Promise.all([
    queryCollection('publications')
      .select('id', 'path', 'title', 'authors', 'date', 'type', 'status', 'venue', 'details', 'doi', 'featured', 'tags', 'links')
      .all(),
    queryCollection('projects')
      .select('id', 'path', 'title', 'date', 'tags', 'links', 'publication')
      .all()
  ])

  const entries: PublicationEntry[] = [
    ...papers,
    ...projects.flatMap(project => project.publication
      ? [{
          ...project.publication,
          id: project.id,
          path: project.path,
          title: project.title,
          date: project.publication.date ?? project.date,
          tags: project.tags,
          links: project.links
        }]
      : [])
  ]

  return entries.sort((a, b) => String(b.date).localeCompare(String(a.date)))
}

/**
 * 成果列表。
 * @param limit 只取前几条（首页"近期成果"用）
 */
export function usePublicationList(limit?: number) {
  return useAsyncData(`publication-list-${limit ?? 'all'}`, async () => {
    const entries = await fetchPublicationEntries()
    return limit ? entries.slice(0, limit) : entries
  })
}
