import { useEffect, useRef, useState, type RefObject } from 'react'
import { kMeans, type ColorCluster } from '../utils/kmeans'

const FRAME_INTERVAL = 200
const SMOOTHING = 0.35

type PaletteSource = HTMLVideoElement | HTMLImageElement

export function usePalette(sourceRef: RefObject<PaletteSource | null>, enabled: boolean, k: number, frozen: boolean) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const previousRef = useRef<ColorCluster[]>([])
  const [palette, setPalette] = useState<ColorCluster[]>([])

  useEffect(() => {
    if (!enabled || frozen) {
      if (!enabled) previousRef.current = []
      return
    }
    let animationFrame = 0
    let lastProcessedAt = 0
    let active = true
    const context = canvasRef.current?.getContext('2d', { willReadFrequently: true })

    const processFrame = (time: number) => {
      if (!active) return
      if (document.hidden) return

      const source = sourceRef.current
      const canvas = canvasRef.current
      const ready = source instanceof HTMLVideoElement
        ? source.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
        : Boolean(source?.complete && source.naturalWidth > 0)
      if (context && canvas && source && ready && time - lastProcessedAt >= FRAME_INTERVAL) {
        lastProcessedAt = time
        context.drawImage(source, 0, 0, canvas.width, canvas.height)
        const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
        const pixels: number[][] = []
        for (let index = 0; index < data.length; index += 4) {
          if (data[index + 3] > 0) pixels.push([data[index], data[index + 1], data[index + 2]])
        }

        const next = kMeans(pixels, k)
        const previous = previousRef.current
        const smoothed = next.map((color, index) => {
          const before = previous[index]
          if (!before) return color
          return {
            ...color,
            r: before.r + (color.r - before.r) * SMOOTHING,
            g: before.g + (color.g - before.g) * SMOOTHING,
            b: before.b + (color.b - before.b) * SMOOTHING,
          }
        })
        previousRef.current = smoothed
        setPalette(smoothed)
      }
      animationFrame = requestAnimationFrame(processFrame)
    }

    const onVisibilityChange = () => {
      if (document.hidden) cancelAnimationFrame(animationFrame)
      else if (active) animationFrame = requestAnimationFrame(processFrame)
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    animationFrame = requestAnimationFrame(processFrame)
    return () => {
      active = false
      cancelAnimationFrame(animationFrame)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [enabled, frozen, k, sourceRef])

  return { canvasRef, palette: enabled ? palette : [] }
}
