import { toHsl, type HSL, type RGB } from './colorConvert'

function hueToRgb(p: number, q: number, hue: number): number {
  let adjusted = hue
  if (adjusted < 0) adjusted += 1
  if (adjusted > 1) adjusted -= 1
  if (adjusted < 1 / 6) return p + (q - p) * 6 * adjusted
  if (adjusted < 1 / 2) return q
  if (adjusted < 2 / 3) return p + (q - p) * (2 / 3 - adjusted) * 6
  return p
}

function fromHsl({ h, s, l }: HSL): RGB {
  const saturation = s / 100
  const lightness = l / 100
  if (saturation === 0) {
    const channel = Math.round(lightness * 255)
    return { r: channel, g: channel, b: channel }
  }
  const q = lightness < 0.5 ? lightness * (1 + saturation) : lightness + saturation - lightness * saturation
  const p = 2 * lightness - q
  const hue = h / 360
  return {
    r: Math.round(hueToRgb(p, q, hue + 1 / 3) * 255),
    g: Math.round(hueToRgb(p, q, hue) * 255),
    b: Math.round(hueToRgb(p, q, hue - 1 / 3) * 255),
  }
}

export function colorHarmony(color: RGB): { complementary: RGB; analogous: [RGB, RGB]; triadic: [RGB, RGB] } {
  const hsl = toHsl(color)
  const rotate = (hue: number) => fromHsl({ ...hsl, h: (hsl.h + hue + 360) % 360 })
  return {
    complementary: rotate(180),
    analogous: [rotate(-30), rotate(30)],
    triadic: [rotate(120), rotate(240)],
  }
}
