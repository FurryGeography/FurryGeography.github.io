<script setup lang="ts">
/**
 * 等高线背景（首页顶部）：围绕几个"山头"画一圈圈起伏的闭合曲线，每第 4 条加粗，像地形图上的计曲线。
 * 线条颜色跟随主色，透明度很低，并向下渐隐，不影响阅读。
 * 曲线由固定参数算出，每次渲染结果相同（服务端和浏览器一致）。
 */

interface Peak {
  x: number
  y: number
  /** 圈数 */
  levels: number
  /** 相邻两圈的间距 */
  step: number
  /** 起伏形状的相位，不同山头取不同值 */
  seed: number
}

const WIDTH = 1200
const HEIGHT = 600
const SAMPLES = 120

const peaks: Peak[] = [
  { x: 1020, y: 110, levels: 11, step: 30, seed: 1.7 },
  { x: 130, y: 560, levels: 8, step: 34, seed: 4.2 },
  { x: 620, y: -40, levels: 5, step: 32, seed: 2.9 }
]

/** 一圈等高线的点：半径叠加几组正弦起伏，越往外起伏越大；横向略拉长 */
function ring(peak: Peak, level: number): [number, number][] {
  const base = peak.step * (level + 1)
  const amplitude = 0.7 + level * 0.05
  const points: [number, number][] = []
  for (let i = 0; i < SAMPLES; i++) {
    const angle = (i / SAMPLES) * Math.PI * 2
    const wobble = 0.16 * Math.sin(2 * angle + peak.seed * 1.3)
      + 0.09 * Math.sin(3 * angle + peak.seed * 2.1 + level * 0.18)
      + 0.05 * Math.sin(5 * angle + peak.seed * 0.7 - level * 0.25)
    const radius = base * (1 + wobble * amplitude)
    points.push([peak.x + radius * Math.cos(angle) * 1.3, peak.y + radius * Math.sin(angle)])
  }
  return points
}

/** 闭合的 Catmull-Rom 曲线转成三次贝塞尔路径，让线条平滑 */
function smoothPath(points: [number, number][]): string {
  const n = points.length
  const at = (i: number) => points[(i + n) % n]!
  const f = (value: number) => value.toFixed(1)
  let d = `M${f(at(0)[0])},${f(at(0)[1])}`
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${f(c1[0]!)},${f(c1[1]!)} ${f(c2[0]!)},${f(c2[1]!)} ${f(p2[0])},${f(p2[1])}`
  }
  return `${d}Z`
}

const lines = peaks.flatMap(peak => Array.from({ length: peak.levels }, (_, level) => ({
  d: smoothPath(ring(peak, level)),
  index: level % 4 === 3
})))
</script>

<template>
  <div
    class="pointer-events-none absolute inset-0 -z-10 text-primary opacity-15 dark:opacity-20"
    style="mask-image: linear-gradient(to bottom, #000 50%, transparent); -webkit-mask-image: linear-gradient(to bottom, #000 50%, transparent);"
    aria-hidden="true"
  >
    <svg
      class="size-full"
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      preserveAspectRatio="xMidYMid slice"
    >
      <g
        fill="none"
        stroke="currentColor"
      >
        <path
          v-for="(line, i) in lines"
          :key="i"
          :d="line.d"
          :stroke-width="line.index ? 1.6 : 0.8"
          vector-effect="non-scaling-stroke"
        />
      </g>
    </svg>
  </div>
</template>
