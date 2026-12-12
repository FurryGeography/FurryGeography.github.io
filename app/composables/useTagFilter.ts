/**
 * 列表页按标签筛选：读取网址里的 `?tag=<键>`。
 *
 * 静态站点预渲染时没有查询参数，所以服务端和首次水合都先显示全部，
 * 页面挂载后再按标签筛选，避免水合不一致；站内跳转（不经过水合）会立即筛选。
 */
export function useTagFilter() {
  const route = useRoute()
  const nuxtApp = useNuxtApp()

  const ready = ref(import.meta.client && !nuxtApp.isHydrating)
  onMounted(() => {
    ready.value = true
  })

  return computed(() => {
    const value = route.query.tag
    return ready.value && typeof value === 'string' && value ? value : undefined
  })
}
