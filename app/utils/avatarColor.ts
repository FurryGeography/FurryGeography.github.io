// Picks a representative colour from a member's avatar, for their map marker.
//
// The avatar is drawn onto a small canvas in the browser and its pixels are
// grouped by hue. Vivid pixels count for more than greyish ones, and pixels
// near the centre (where the subject usually is) count for more than the edges.
// The winning hue is then nudged into a lightness and saturation range that
// stays readable as a small dot on a street or satellite map.

const SAMPLE_SIZE = 64
const HUE_BINS = 36

// Pixels below this chroma are treated as grey and ignored.
const MIN_CHROMA = 0.1

// If fewer than this share of the avatar's pixels are colourful,
// the avatar is considered greyscale and no colour is returned.
const MIN_COLOURFUL_SHARE = 0.02

const cache = new Map<string, Promise<string | undefined>>()

/**
 * Resolves to a hex colour such as `#b8473d`, or `undefined`
 * if the image cannot be read or has no clear colour.
 */
export function getAvatarColor(src: string): Promise<string | undefined> {
  let pending = cache.get(src)

  if (!pending) {
    pending = readAvatarColor(src).catch(() => undefined)
    cache.set(src, pending)
  }

  return pending
}

async function readAvatarColor(src: string) {
  const image = new Image()
  image.decoding = 'async'
  image.src = src
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = SAMPLE_SIZE
  canvas.height = SAMPLE_SIZE

  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return

  context.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE)
  const { data } = context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE)

  return pickDominantColor(data, SAMPLE_SIZE, SAMPLE_SIZE)
}

export function pickDominantColor(
  data: Uint8ClampedArray,
  width: number,
  height: number
): string | undefined {
  const weights = new Float64Array(HUE_BINS)
  const sums = new Float64Array(HUE_BINS * 3)
  let opaque = 0
  let colourful = 0

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      if ((data[i + 3] ?? 0) < 128) continue
      opaque++

      const r = (data[i] ?? 0) / 255
      const g = (data[i + 1] ?? 0) / 255
      const b = (data[i + 2] ?? 0) / 255
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const chroma = max - min
      const lightness = (max + min) / 2

      if (chroma < MIN_CHROMA || lightness < 0.08 || lightness > 0.94) continue
      colourful++

      const bin = Math.floor(hueOf(r, g, b, max, chroma) / 360 * HUE_BINS) % HUE_BINS

      // 1 at the centre, falling to 0.5 in the corners.
      const distance = Math.hypot((x + 0.5) / width - 0.5, (y + 0.5) / height - 0.5)
      const centre = 1 - Math.min(distance / Math.SQRT1_2, 1) * 0.5

      const weight = chroma * chroma * centre
      weights[bin]! += weight
      sums[bin * 3]! += r * weight
      sums[bin * 3 + 1]! += g * weight
      sums[bin * 3 + 2]! += b * weight
    }
  }

  if (!opaque || colourful / opaque < MIN_COLOURFUL_SHARE) return

  // Score each hue together with its neighbours,
  // so a colour that straddles two bins is not split in half.
  let best = 0
  let bestScore = -1

  for (let bin = 0; bin < HUE_BINS; bin++) {
    const score = weights[bin]!
      + 0.5 * weights[(bin + HUE_BINS - 1) % HUE_BINS]!
      + 0.5 * weights[(bin + 1) % HUE_BINS]!

    if (score > bestScore) {
      best = bin
      bestScore = score
    }
  }

  let weight = 0
  let r = 0
  let g = 0
  let b = 0

  for (const offset of [-1, 0, 1]) {
    const bin = (best + offset + HUE_BINS) % HUE_BINS
    weight += weights[bin]!
    r += sums[bin * 3]!
    g += sums[bin * 3 + 1]!
    b += sums[bin * 3 + 2]!
  }

  if (!weight) return

  return toMarkerColor(r / weight, g / weight, b / weight)
}

function hueOf(r: number, g: number, b: number, max: number, chroma: number) {
  let hue: number

  if (max === r) hue = ((g - b) / chroma + 6) % 6
  else if (max === g) hue = (b - r) / chroma + 2
  else hue = (r - g) / chroma + 4

  return hue * 60
}

// Keeps the hue but clamps saturation and lightness,
// so the dot is neither washed out nor lost against dark imagery.
function toMarkerColor(r: number, g: number, b: number) {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const chroma = max - min
  const lightness = (max + min) / 2
  const saturation = chroma === 0 ? 0 : chroma / (1 - Math.abs(2 * lightness - 1))
  const hue = chroma === 0 ? 0 : hueOf(r, g, b, max, chroma)

  return hslToHex(
    hue,
    clamp(saturation, 0.45, 0.85),
    clamp(lightness, 0.38, 0.58)
  )
}

function hslToHex(hue: number, saturation: number, lightness: number) {
  const a = saturation * Math.min(lightness, 1 - lightness)

  const channel = (n: number) => {
    const k = (n + hue / 30) % 12
    const value = lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(value * 255).toString(16).padStart(2, '0')
  }

  return `#${channel(0)}${channel(8)}${channel(4)}`
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}
