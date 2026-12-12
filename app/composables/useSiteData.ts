/** content/profile.yml */
export function useProfile() {
  return useAsyncData('profile', () => queryCollection('profile').first())
}

/** content/collaborators.yml，返回 { id: { name, link? } } */
export function useCollaborators() {
  return useAsyncData('collaborators', () => queryCollection('collaborators').first(), {
    transform: data => data?.people ?? {}
  })
}

/** content/links.yml，返回友情链接列表 */
export function useFriendLinks() {
  return useAsyncData('friend-links', () => queryCollection('friendLinks').first(), {
    transform: data => data?.links ?? []
  })
}

export interface ResolvedAuthor {
  name: string
  link?: string
  /** 是否为站点主人本人（在作者列表里加粗） */
  me: boolean
  /** 是否有中日韩文字的姓名（GB/T 7714 据此把英文姓名当作汉语拼音，名用全称） */
  cjk: boolean
}

/** 多语言姓名里是否有一种含中日韩文字 */
function hasCjkName(name: LocalizedText | null | undefined): boolean {
  if (!name) {
    return false
  }
  return (typeof name === 'string' ? [name] : Object.values(name)).some(value => !!value && hasCjk(value))
}

/**
 * 把论文 authors 里的 ID 解析成当前语言的姓名和链接。
 * `me` 指本人（姓名取自 profile.yml）；不在名录里的 ID 原样当作姓名显示。
 * 传入 nameLocale 时按指定语言取姓名（APA 引用按文献本身的语言写作者名）。
 */
export function useAuthors() {
  const { locale } = useI18n()
  const { data: profile } = useProfile()
  const { data: people } = useCollaborators()

  function resolveAuthor(id: string, nameLocale?: string): ResolvedAuthor {
    const lt = (value: LocalizedText | null | undefined) => localize(value, nameLocale ?? locale.value)
    if (id === 'me') {
      return { name: lt(profile.value?.name) || id, me: true, cjk: hasCjkName(profile.value?.name) }
    }
    const person = people.value?.[id]
    if (!person) {
      return { name: id, me: false, cjk: hasCjk(id) }
    }
    return { name: lt(person.name) || id, link: person.link, me: false, cjk: hasCjkName(person.name) }
  }

  return { resolveAuthor }
}
