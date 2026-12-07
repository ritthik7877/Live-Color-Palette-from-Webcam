import { describe, expect, it } from 'vitest'
import { contrastRatio, nearestAccessibleColor, relativeLuminance } from './contrast'

describe('WCAG contrast', () => {
  it('computes luminance and known contrast ratio', () => {
    const black = { r: 0, g: 0, b: 0 }
    const white = { r: 255, g: 255, b: 255 }
    expect(relativeLuminance(black)).toBe(0)
    expect(relativeLuminance(white)).toBe(1)
    expect(contrastRatio(black, white)).toBeCloseTo(21, 5)
  })

  it('returns the nearest black-or-white-mixed color meeting the threshold', () => {
    const background = { r: 255, g: 255, b: 255 }
    const foreground = { r: 180, g: 180, b: 180 }
    const alternative = nearestAccessibleColor(foreground, background, 4.5)
    expect(alternative).not.toBeNull()
    expect(contrastRatio(alternative!, background)).toBeGreaterThanOrEqual(4.5)
    expect(nearestAccessibleColor({ r: 0, g: 0, b: 0 }, background, 4.5)).toEqual({ r: 0, g: 0, b: 0 })
  })

  it('returns no suggestion when neither extreme can reach the requested ratio', () => {
    expect(nearestAccessibleColor({ r: 80, g: 80, b: 80 }, { r: 100, g: 100, b: 100 }, 22)).toBeNull()
  })
})
