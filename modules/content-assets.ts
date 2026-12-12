import type { FSWatcher } from 'node:fs'
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, watch } from 'node:fs'
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import type { FileAfterParseHook } from '@nuxt/content'
import { defineNuxtModule } from 'nuxt/kit'

/** 这些是 Nuxt Content 的内容文件，不当作附件 */
const SOURCE_EXTENSIONS = new Set(['.md', '.yml', '.yaml', '.json', '.csv'])

/**
 * 附件和内容放在一起：content/ 里的图片、PDF、cite.bib 等文件，按所在位置发布成网址。
 *
 *   content/publications/metro-evcs-integration/index.md
 *   content/publications/metro-evcs-integration/featured.jpg  →  /publications/metro-evcs-integration/featured.jpg
 *
 * 在 index.md 里直接写同文件夹里的文件名（如 `src: featured.jpg`、`url: cite.bib`、正文 `![](map.png)`），
 * 解析时自动换成上面的网址。只替换真实存在的文件，其他文字不受影响。
 * 文件夹的排序前缀（如 `2.guide`）会去掉，和页面网址一致。
 */
export default defineNuxtModule({
  meta: { name: 'content-assets' },
  setup(_options, nuxt) {
    const contentDir = resolve(nuxt.options.rootDir, 'content')
    // 不放在 .nuxt 里：构建开始时 .nuxt 会被清空
    const outputDir = resolve(nuxt.options.rootDir, 'node_modules/.cache/content-assets')

    /** 是否是附件：只看 content/ 里面的部分，跳过隐藏文件（夹）和内容文件 */
    const isAsset = (file: string) => {
      const path = isAbsolute(file) ? relative(contentDir, file) : file
      return !path.split(/[\\/]/).some(part => part.startsWith('.'))
        && !SOURCE_EXTENSIONS.has(extname(path).toLowerCase())
    }

    /** content 里的文件 → 网址路径（不含 baseURL） */
    const toUrl = (file: string) => {
      const parts = relative(contentDir, file).split(sep)
      const name = parts.pop()!
      return `/${[...parts.map(part => part.replace(/^\d+\./, '')), name].join('/')}`
    }

    const walk = (dir: string): string[] => existsSync(dir)
      ? readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
          entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)])
      : []

    /** 把所有附件复制到 outputDir，按网址路径排好 */
    const sync = () => {
      rmSync(outputDir, { recursive: true, force: true })
      for (const file of walk(contentDir).filter(isAsset)) {
        const target = join(outputDir, toUrl(file))
        mkdirSync(dirname(target), { recursive: true })
        copyFileSync(file, target)
      }
    }
    sync()

    nuxt.options.nitro.publicAssets ||= []
    nuxt.options.nitro.publicAssets.push({ dir: outputDir, baseURL: '/', maxAge: 0 })

    // 正文里的图片经过 Nuxt Image（/_ipx/...）处理，它只在自己登记的文件夹里找原图：把 outputDir 也加进去。
    // 这个钩子注册在 @nuxt/image 之后，所以在它配置好 IPX 之后运行。
    // （正式部署时 IPX 从构建输出的 public 目录读取，附件已经复制在那里，不用额外处理）
    nuxt.hook('nitro:init', (nitro) => {
      for (const config of [nitro.options.runtimeConfig, nitro.options._config.runtimeConfig]) {
        const fs = (config?.ipx as { fs?: { dir?: string | string[] } } | undefined)?.fs
        if (fs && Array.isArray(fs.dir) && !fs.dir.includes(outputDir)) {
          fs.dir.push(outputDir)
        }
      }
    })

    // 开发时：附件增删改后重新复制
    if (nuxt.options.dev) {
      let watcher: FSWatcher | undefined
      let timer: ReturnType<typeof setTimeout> | undefined
      try {
        watcher = watch(contentDir, { recursive: true }, (_event, filename) => {
          if (filename && !isAsset(filename) && extname(filename)) {
            return
          }
          clearTimeout(timer)
          timer = setTimeout(sync, 100)
        })
      } catch {
        // 不支持递归监听时，重启开发服务器后生效
      }
      nuxt.hook('close', () => watcher?.close())
    }

    /** 同文件夹里的相对路径 → 网址；不是现有附件就返回 undefined */
    const resolveAsset = (value: string, dir: string) => {
      if (!value || /^(?:[a-z][a-z0-9+.-]*:|[/#?])/i.test(value)) {
        return undefined
      }
      const [path = '', suffix = ''] = value.split(/(?=[?#])/, 2)
      const file = resolve(dir, decodeURI(path))
      if (!file.startsWith(contentDir + sep) || !isAsset(file) || !existsSync(file) || !statSync(file).isFile()) {
        return undefined
      }
      return encodeURI(toUrl(file)) + suffix
    }

    /** Nuxt Content 自己生成的字段和正文，不在元数据里处理 */
    const SKIP_KEYS = new Set(['id', 'path', 'stem', 'extension', '__metadata', 'body', 'excerpt'])

    /** 元数据（frontmatter / YAML）里任何位置的字符串 */
    const rewriteData = (value: unknown, dir: string): unknown => {
      if (typeof value === 'string') {
        return resolveAsset(value, dir) ?? value
      }
      if (Array.isArray(value)) {
        return value.map(item => rewriteData(item, dir))
      }
      if (value && typeof value === 'object') {
        for (const [key, item] of Object.entries(value)) {
          if (!SKIP_KEYS.has(key)) {
            (value as Record<string, unknown>)[key] = rewriteData(item, dir)
          }
        }
      }
      return value
    }

    /** 正文（minimark：[标签, 属性, ...子节点]）里元素的属性，如 img 的 src、a 的 href；正文文字不动 */
    const rewriteBody = (node: unknown, dir: string) => {
      if (!Array.isArray(node)) {
        return
      }
      const [, props, ...children] = node as [string, Record<string, unknown> | undefined, ...unknown[]]
      for (const [key, item] of Object.entries(props ?? {})) {
        if (typeof item === 'string') {
          props![key] = resolveAsset(item, dir) ?? item
        }
      }
      children.forEach(child => rewriteBody(child, dir))
    }

    nuxt.hook('content:file:afterParse', (ctx: FileAfterParseHook) => {
      const path = ctx.file.path
      if (!path) {
        return
      }
      const dir = dirname(resolve(path))
      rewriteData(ctx.content, dir)
      const body = ctx.content.body as { value?: unknown[] } | undefined
      body?.value?.forEach(node => rewriteBody(node, dir))
    })
  }
})
