export interface ColorCluster {
  r: number
  g: number
  b: number
  percentage: number
}

type Centroid = [number, number, number]

function distanceSquared(pixel: readonly number[], centroid: Centroid): number {
  const red = pixel[0] - centroid[0]
  const green = pixel[1] - centroid[1]
  const blue = pixel[2] - centroid[2]
  return red * red + green * green + blue * blue
}

export function kMeans(pixels: readonly (readonly number[])[], k: number, maxIterations = 12): ColorCluster[] {
  if (!Number.isInteger(k) || k < 1) throw new RangeError('k must be a positive integer')
  if (!Number.isInteger(maxIterations) || maxIterations < 1) throw new RangeError('maxIterations must be a positive integer')
  if (pixels.some((pixel) => pixel.length < 3 || pixel.slice(0, 3).some((channel) => !Number.isFinite(channel)))) {
    throw new TypeError('Each pixel must contain three finite RGB channels')
  }
  if (pixels.length === 0) return []

  const count = Math.min(k, pixels.length)
  const firstPixel = pixels[0]
  const centroids: Centroid[] = [[firstPixel[0], firstPixel[1], firstPixel[2]]]
  while (centroids.length < count) {
    let farthestPixel = pixels[0]
    let farthestDistance = -1
    for (const pixel of pixels) {
      let nearestDistance = Number.POSITIVE_INFINITY
      for (const centroid of centroids) {
        nearestDistance = Math.min(nearestDistance, distanceSquared(pixel, centroid))
      }
      if (nearestDistance > farthestDistance) {
        farthestDistance = nearestDistance
        farthestPixel = pixel
      }
    }
    centroids.push([farthestPixel[0], farthestPixel[1], farthestPixel[2]])
  }
  let assignments = new Array<number>(pixels.length).fill(-1)
  let sizes = new Array<number>(count).fill(0)

  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    const sums = Array.from({ length: count }, () => [0, 0, 0])
    sizes = new Array<number>(count).fill(0)
    let changed = false

    pixels.forEach((pixel, pixelIndex) => {
      let closest = 0
      let nearestDistance = distanceSquared(pixel, centroids[0])
      for (let cluster = 1; cluster < count; cluster += 1) {
        const distance = distanceSquared(pixel, centroids[cluster])
        if (distance < nearestDistance) {
          closest = cluster
          nearestDistance = distance
        }
      }
      if (assignments[pixelIndex] !== closest) changed = true
      assignments[pixelIndex] = closest
      sizes[closest] += 1
      sums[closest][0] += pixel[0]
      sums[closest][1] += pixel[1]
      sums[closest][2] += pixel[2]
    })

    for (let cluster = 0; cluster < count; cluster += 1) {
      if (sizes[cluster] > 0) {
        centroids[cluster] = [
          sums[cluster][0] / sizes[cluster],
          sums[cluster][1] / sizes[cluster],
          sums[cluster][2] / sizes[cluster],
        ]
      } else {
        const largestCluster = sizes.indexOf(Math.max(...sizes))
        centroids[cluster] = [...centroids[largestCluster]]
      }
    }
    if (!changed) break
  }

  return centroids
    .map(([r, g, b], index) => ({ r, g, b, percentage: (sizes[index] / pixels.length) * 100 }))
    .filter((cluster) => cluster.percentage > 0)
    .sort((left, right) => right.percentage - left.percentage)
}
