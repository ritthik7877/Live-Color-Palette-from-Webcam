import { describe, expect, it } from 'vitest'
import { hexToRgb, toHex, toHsl, toHslString, toRgbString } from './colorConvert'

describe('color conversions', () => {
  it('converts RGB to hex, RGB and HSL strings', () => {
    const color = { r: 255, g: 0, b: 128 }
    expect(toHex(color)).toBe('#FF0080')
    expect(toRgbString(color)).toBe('rgb(255, 0, 128)')
    expect(toHsl(color)).toEqual({ h: 330, s: 100, l: 50 })
    expect(toHslString(color)).toBe('hsl(330, 100%, 50%)')
  })

  it('parses short and long hex values and rejects malformed input', () => {
    expect(hexToRgb('#abc')).toEqual({ r: 170, g: 187, b: 204 })
    expect(hexToRgb('00ff80')).toEqual({ r: 0, g: 255, b: 128 })
    expect(hexToRgb('#xyz')).toBeNull()
  })

  it('handles grayscale HSL values', () => {
    expect(toHsl({ r: 128, g: 128, b: 128 })).toEqual({ h: 0, s: 0, l: 50 })
  })
})
