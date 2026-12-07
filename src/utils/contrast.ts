import type { RGB } from './colorConvert'

function linearize(channel: number): number {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

export function relativeLuminance({ r, g, b }: RGB): number {
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
}

export function contrastRatio(first: RGB, second: RGB): number {
  const luminances = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a)
  return (luminances[0] + 0.05) / (luminances[1] + 0.05)
}

function mix(color: RGB, target: RGB, amount: number): RGB {
  return {
    r: color.r + (target.r - color.r) * amount,
    g: color.g + (target.g - color.g) * amount,
    b: color.b + (target.b - color.b) * amount,
  }
}

function colorDistance(first: RGB, second: RGB): number {
  return (first.r - second.r) ** 2 + (first.g - second.g) ** 2 + (first.b - second.b) ** 2
}

export function nearestAccessibleColor(foreground: RGB, background: RGB, minimumRatio = 4.5): RGB | null {
  if (contrastRatio(foreground, background) >= minimumRatio) return foreground
  const extremes: RGB[] = [{ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }]
  const candidates = extremes.flatMap((extreme) => {
    let low = 0
    let high = 1
    if (contrastRatio(extreme, background) < minimumRatio) return []
    for (let iteration = 0; iteration < 16; iteration += 1) {
      const middle = (low + high) / 2
      if (contrastRatio(mix(foreground, extreme, middle), background) >= minimumRatio) high = middle
      else low = middle
    }
    return [mix(foreground, extreme, high)]
  })

  if (!candidates.length) return null
  return candidates.reduce((nearest, candidate) =>
    colorDistance(foreground, candidate) < colorDistance(foreground, nearest) ? candidate : nearest,
  )
}
