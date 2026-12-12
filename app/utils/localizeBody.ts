import type { MinimarkElement, MinimarkNode } from '@nuxt/content'

/** Markdown 正文里的语言块组件名：::lang{code="en"} ... :: */
const LANG_TAG = 'lang'

interface TocLink {
  id: string
  depth: number
  text: string
  children?: TocLink[]
}

interface Toc {
  title: string
  searchDepth: number
  depth: number
  links: TocLink[]
}

interface Body {
  type: string
  value: MinimarkNode[]
  toc?: Toc
}

function isElement(node: MinimarkNode): node is MinimarkElement {
  return Array.isArray(node)
}

function collectCodes(nodes: MinimarkNode[], codes: Set<string>) {
  for (const node of nodes) {
    if (!isElement(node)) {
      continue
    }
    const [tag, props, ...children] = node
    if (tag === LANG_TAG && typeof props?.code === 'string') {
      codes.add(props.code)
    }
    collectCodes(children, codes)
  }
}

type LinkResolver = (url: string) => { to: string, target?: string }

/** 链接属性：Markdown 链接是 href，::card 等组件是 to */
const LINK_PROPS = ['href', 'to'] as const

function resolveProps(props: Record<string, unknown>, resolveLink?: LinkResolver) {
  if (!resolveLink) {
    return props
  }
  let result = props
  for (const key of LINK_PROPS) {
    const url = props[key]
    // 只处理站内绝对路径；锚点、相对路径和外部链接保持原样
    if (typeof url !== 'string' || !url.startsWith('/') || url.startsWith('//')) {
      continue
    }
    const { to, target } = resolveLink(url)
    result = { ...result, [key]: to, ...(target && !result.target ? { target } : {}) }
  }
  return result
}

function transformNodes(nodes: MinimarkNode[], target: string | undefined, resolveLink?: LinkResolver): MinimarkNode[] {
  const result: MinimarkNode[] = []
  for (const node of nodes) {
    if (!isElement(node)) {
      result.push(node)
      continue
    }
    const [tag, props, ...children] = node
    if (tag === LANG_TAG && target) {
      if (props?.code === target) {
        result.push(...transformNodes(children, target, resolveLink))
      }
      continue
    }
    result.push([tag, resolveProps(props ?? {}, resolveLink), ...transformNodes(children, target, resolveLink)] as MinimarkElement)
  }
  return result
}

function textOf(nodes: MinimarkNode[]): string {
  return nodes.map(node => (isElement(node) ? textOf(node.slice(2) as MinimarkNode[]) : node)).join('')
}

function buildToc(nodes: MinimarkNode[], base?: Toc): Toc {
  const links: TocLink[] = []
  for (const node of nodes) {
    if (!isElement(node)) {
      continue
    }
    const [tag, props, ...children] = node
    const depth = tag === 'h2' ? 2 : tag === 'h3' ? 3 : 0
    const id = props?.id
    if (!depth || typeof id !== 'string') {
      continue
    }
    const link: TocLink = { id, depth, text: textOf(children) }
    const parent = links.at(-1)
    if (depth === 3 && parent) {
      parent.children = [...(parent.children ?? []), link]
    } else {
      links.push(link)
    }
  }
  return {
    title: base?.title ?? '',
    searchDepth: base?.searchDepth ?? 2,
    depth: base?.depth ?? 2,
    links
  }
}

/**
 * 按语言处理 Markdown 正文（单文件多语言）。
 * - `::lang{code="xx"}` 块只在对应语言下显示，块外的内容所有语言共用；
 * - 文档里没有当前语言的块时，回退显示英文块；
 * - 目录（toc）按过滤后的标题重新生成；
 * - 传入 resolveLink 时，正文里的站内链接（`/toolkit/...`）会加上语言前缀，
 *   指向 public/ 下文件的链接会在新标签页打开。
 */
export function localizeBody<T extends Body>(body: T, locale: string, resolveLink?: LinkResolver): T {
  const codes = new Set<string>()
  collectCodes(body.value, codes)
  if (!codes.size && !resolveLink) {
    return body
  }
  const target = !codes.size ? undefined : codes.has(locale) ? locale : codes.has(FALLBACK_LOCALE) ? FALLBACK_LOCALE : [...codes][0]
  const value = transformNodes(body.value, target, resolveLink)
  return { ...body, value, toc: target ? buildToc(value, body.toc) : body.toc }
}
