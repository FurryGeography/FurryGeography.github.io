<script setup lang="ts">
import type { Map as LeafletMap } from 'leaflet'
import 'leaflet/dist/leaflet.css'

/**
 * "我的地理足迹"地图（Leaflet）。
 * 圆点 + 常驻名称标签，点击弹出学位、地点、时间；左上角缩放和"回到默认位置"，右上角切换普通地图 / 卫星影像。
 * 底图按 app.config.ts 的 site.geography 选择；只在浏览器里创建，切换语言时重建。
 */
const props = defineProps<{
  points: MapPoint[]
}>()

const { t, locale } = useI18n()
const appConfig = useAppConfig()

const container = ref<HTMLElement>()
let map: LeafletMap | undefined
/** 每次重建加一，丢弃过期的异步结果 */
let generation = 0

const LABEL_OFFSETS = {
  top: [0, -10],
  bottom: [0, 10],
  left: [-12, 0],
  right: [12, 0]
} as const

/** 访客是否在中国大陆（同一次访问只查一次） */
let chinaVisitor: Promise<boolean> | undefined
function isChinaVisitor() {
  chinaVisitor ??= (async () => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 2500)
    try {
      const response = await fetch('https://ipwho.is/', { signal: controller.signal })
      const data = await response.json() as { success?: boolean, country_code?: string }
      return !!data.success && data.country_code === 'CN'
    } catch {
      return false
    } finally {
      clearTimeout(timer)
    }
  })()
  return chinaVisitor
}

function el(tag: string, className: string, text: string) {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

async function create() {
  const id = ++generation
  const L = (await import('leaflet')).default
  if (id !== generation || !container.value) {
    return
  }

  const instance = L.map(container.value, {
    scrollWheelZoom: true,
    worldCopyJump: true,
    zoomSnap: 0,
    attributionControl: false,
    zoomControl: false
  })
  map = instance

  L.control.zoom({ position: 'topleft', zoomInTitle: t('map.zoomIn'), zoomOutTitle: t('map.zoomOut') }).addTo(instance)
  L.control.attribution({
    position: 'bottomright',
    prefix: '<a href="https://leafletjs.com/" target="_blank" rel="noopener noreferrer">Leaflet</a>'
  }).addTo(instance)

  // 回到默认位置：整个世界铺满地图宽度
  function resetView() {
    instance.invalidateSize({ pan: false })
    instance.closePopup()
    instance.setView([29, 0], Math.log2(instance.getSize().x * 1.03 / 256), { animate: false })
  }

  const home = new L.Control({ position: 'topleft' })
  home.onAdd = () => {
    const wrapper = L.DomUtil.create('div', 'leaflet-bar leaflet-control')
    const button = L.DomUtil.create('button', 'map-home-button', wrapper)
    button.type = 'button'
    button.innerHTML = '&#8962;'
    button.title = t('map.resetView')
    button.setAttribute('aria-label', button.title)
    L.DomEvent.disableClickPropagation(wrapper)
    L.DomEvent.disableScrollPropagation(wrapper)
    button.addEventListener('click', resetView)
    return wrapper
  }
  home.addTo(instance)

  for (const point of props.points) {
    const marker = L.circleMarker(point.coordinates, {
      radius: 9,
      color: '#ffffff',
      weight: 2,
      fillColor: point.color ?? '#6366f1',
      fillOpacity: 0.95
    }).addTo(instance)

    const direction = point.label ?? 'top'
    marker.bindTooltip(el('span', '', point.name), {
      permanent: true,
      direction,
      offset: [...LABEL_OFFSETS[direction]],
      className: 'map-label',
      opacity: 1
    })

    const popup = document.createElement('div')
    popup.append(
      el('div', 'map-popup-title', point.name),
      el('div', 'map-popup-subtitle', point.subtitle)
    )
    if (point.location) {
      popup.append(el('div', 'map-popup-detail', `${t('map.location')}: ${point.location}`))
    }
    popup.append(el('div', 'map-popup-detail', `${t('map.period')}: ${point.period}`))
    marker.bindPopup(popup)
  }

  resetView()

  // 底图：中国大陆用中科星图，其他地区用 OpenStreetMap / Esri
  const provider = appConfig.site.geography.provider[locale.value] ?? 'auto'
  const china = provider === 'china' || (provider === 'auto' && await isChinaVisitor())
  if (id !== generation) {
    return
  }

  const token = appConfig.site.geography.geovisToken
  const geovis = `&copy; ${t('map.geovis')}`
  const street = L.tileLayer(
    china
      ? `https://api.open.geovisearth.com/map/v1/vec/{z}/{x}/{y}?token=${token}&tmsIds=w&format=png`
      : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
      maxZoom: 17,
      minNativeZoom: china ? 1 : 0,
      noWrap: true,
      attribution: china ? geovis : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }
  )
  const satellite = L.tileLayer(
    china
      ? `https://api.open.geovisearth.com/pj/base/v1/2025/{z}/{x}/{y}?token=${token}&tmsIds=w&format=webp`
      : 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {
      maxZoom: 16,
      noWrap: true,
      attribution: china ? geovis : 'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community'
    }
  )
  street.addTo(instance)
  L.control.layers({ [t('map.streetMap')]: street, [t('map.satellite')]: satellite }, undefined, {
    position: 'topright',
    collapsed: false
  }).addTo(instance)
}

function destroy() {
  generation++
  map?.remove()
  map = undefined
}

onMounted(create)
onBeforeUnmount(destroy)

watch([locale, () => props.points], () => {
  destroy()
  create()
})
</script>

<template>
  <!-- isolate：让地图控件的层级只在地图内部生效，不盖住吸顶的导航栏 -->
  <div
    ref="container"
    class="isolate h-75 w-full overflow-hidden rounded-xl border border-default bg-elevated sm:h-130"
  />
</template>

<style>
.leaflet-container {
  font-family: inherit;
}

.leaflet-tooltip.map-label {
  padding: 4px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 6px;
  background: var(--ui-bg);
  color: var(--ui-text-highlighted);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.12);
  pointer-events: none;
}

.leaflet-tooltip.map-label::before {
  display: none;
}

.leaflet-popup-content-wrapper,
.leaflet-popup-tip {
  background: var(--ui-bg);
  color: var(--ui-text);
}

.leaflet-popup-content {
  min-width: 210px;
  font-size: 14px;
  line-height: 1.6;
}

.map-popup-title {
  margin-bottom: 6px;
  color: var(--ui-text-highlighted);
  font-size: 16px;
  font-weight: 700;
}

.map-popup-subtitle {
  margin-bottom: 4px;
  font-weight: 600;
}

.map-popup-detail {
  color: var(--ui-text-muted);
}

.map-home-button {
  display: block;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 2px;
  background: #fff;
  color: #333;
  font-size: 22px;
  line-height: 30px;
  text-align: center;
  cursor: pointer;
}

.map-home-button:hover {
  background: #f4f4f4;
}
</style>
