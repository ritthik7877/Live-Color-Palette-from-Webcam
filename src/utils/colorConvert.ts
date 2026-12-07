import type { ColorCluster } from './kmeans'

export type RGB = Pick<ColorCluster, 'r' | 'g' | 'b'>
export type HSL = { h: number; s: number; l: number }

export function toHex({ r, g, b }: RGB): string {
  return `#${[r, g, b]
    .map((channel) => Math.round(channel).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`
}

export function toRgbString({ r, g, b }: RGB): string {
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`
}

export function toHsl({ r, g, b }: RGB): HSL {
  const red = r / 255
  const green = g / 255
  const blue = b / 255
  const maximum = Math.max(red, green, blue)
  const minimum = Math.min(red, green, blue)
  const delta = maximum - minimum
  let hue = 0
  let saturation = 0
  const lightness = (maximum + minimum) / 2

  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1))
    switch (maximum) {
      case red:
        hue = ((green - blue) / delta) % 6
        break
      case green:
        hue = (blue - red) / delta + 2
        break
      default:
        hue = (red - green) / delta + 4
    }
    hue *= 60
    if (hue < 0) hue += 360
  }

  return { h: Math.round(hue), s: Math.round(saturation * 100), l: Math.round(lightness * 100) }
}

export function toHslString(color: RGB): string {
  const { h, s, l } = toHsl(color)
  return `hsl(${h}, ${s}%, ${l}%)`
}

export function hexToRgb(hex: string): RGB | null {
  const normalized = hex.trim().replace(/^#/, '')
  if (!/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(normalized)) return null
  const expanded = normalized.length === 3 ? [...normalized].map((part) => part + part).join('') : normalized
  return {
    r: Number.parseInt(expanded.slice(0, 2), 16),
    g: Number.parseInt(expanded.slice(2, 4), 16),
    b: Number.parseInt(expanded.slice(4, 6), 16),
  }
}
