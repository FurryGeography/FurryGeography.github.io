import { joinURL } from 'ufo'

/** public/ 下的文件路径（如 /images/avatar.jpg）加上站点 baseURL，用于 <img :src> */
export function useAssetUrl() {
  const baseURL = useRuntimeConfig().app.baseURL

  return (path: string | undefined) => {
    if (!path) {
      return undefined
    }
    return path.startsWith('/') && !path.startsWith('//') ? joinURL(baseURL, path) : path
  }
}

/**
 * 把内容里写的链接转换成 UButton / ULink 的属性：
 * - `https://...`、`mailto:...`：外部链接，http(s) 在新标签页打开
 * - `/uploads/xxx.pdf`、`/publications/<名称>/cite.bib` 这类带扩展名的路径：静态文件（public/ 或 content/ 里的附件），新标签页打开
 * - `/toolkit/...` 这类站内页面：自动加上当前语言前缀
 */
export function useResolveLink() {
  const localePath = useLocalePath()
  const baseURL = useRuntimeConfig().app.baseURL

  return (url: string): { to: string, target?: '_blank', external?: boolean } => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(url)) {
      return /^https?:/i.test(url) ? { to: url, target: '_blank', external: true } : { to: url, external: true }
    }
    if (url.startsWith('/')) {
      const pathname = url.split(/[?#]/)[0] ?? url
      if (/\.[a-z0-9]+$/i.test(pathname)) {
        return { to: joinURL(baseURL, url), target: '_blank', external: true }
      }
      return { to: localePath(url) }
    }
    return { to: url }
  }
}
