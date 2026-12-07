import { describe, expect, it } from 'vitest'
import { kMeans } from './kmeans'

describe('kMeans', () => {
  it('clusters RGB samples and sorts by dominance', () => {
    const result = kMeans([
      [250, 10, 10],
      [240, 20, 20],
      [10, 20, 240],
      [20, 30, 230],
      [20, 40, 220],
      [20, 50, 210],
    ], 2)

    expect(result).toHaveLength(2)
    expect(result[0].percentage).toBeCloseTo(66.67, 1)
    expect(result[0].b).toBeGreaterThan(result[0].r)
    expect(result[1].r).toBeGreaterThan(result[1].b)
  })

  it('returns an empty result for no pixels and caps clusters at pixel count', () => {
    expect(kMeans([], 3)).toEqual([])
    expect(kMeans([[1, 2, 3], [4, 5, 6]], 8)).toHaveLength(2)
  })

  it('rejects invalid k and malformed pixels', () => {
    expect(() => kMeans([[0, 0, 0]], 0)).toThrow(RangeError)
    expect(() => kMeans([[0, Number.NaN, 0]], 1)).toThrow(TypeError)
  })
})
