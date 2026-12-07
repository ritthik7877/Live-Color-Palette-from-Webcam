import { useRef, useState, type MouseEvent, type MutableRefObject, type RefObject } from 'react'
import type { RGB } from '../utils/colorConvert'

type SourceElement = HTMLVideoElement | HTMLImageElement

interface VideoPaneProps {
  sourceRef: MutableRefObject<SourceElement | null>
  videoRef: RefObject<HTMLVideoElement | null>
  imageUrl: string | null
  cameraRunning: boolean
  mirrored: boolean
  facingMode: 'user' | 'environment'
  isStarting: boolean
  error: string | null
  onStart: () => void
  onStop: () => void
  onFacingModeChange: (mode: 'user' | 'environment') => void
  onMirrorChange: () => void
  onUpload: (file: File) => void
  onPick: (color: RGB) => void
}

export function VideoPane(props: VideoPaneProps) {
  const {
    sourceRef, videoRef, imageUrl, cameraRunning, mirrored, facingMode, isStarting, error,
    onStart, onStop, onFacingModeChange, onMirrorChange, onUpload, onPick,
  } = props
  const loupeRef = useRef<HTMLCanvasElement>(null)
  const [loupe, setLoupe] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false })

  const samplePointer = (event: MouseEvent<HTMLDivElement>, shouldPick: boolean) => {
    const source = event.currentTarget.querySelector('video, img')
    const canvas = loupeRef.current
    if (!(source instanceof HTMLVideoElement || source instanceof HTMLImageElement) || !canvas) return
    const sourceWidth = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth
    const sourceHeight = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight
    if (!sourceWidth || !sourceHeight) return

    const rect = source.getBoundingClientRect()
    const scale = Math.max(rect.width / sourceWidth, rect.height / sourceHeight)
    const shownWidth = sourceWidth * scale
    const shownHeight = sourceHeight * scale
    const shownX = event.clientX - rect.left + (shownWidth - rect.width) / 2
    const shownY = event.clientY - rect.top + (shownHeight - rect.height) / 2
    let x = Math.floor(shownX / scale)
    const y = Math.floor(shownY / scale)
    if (mirrored) x = sourceWidth - 1 - x
    x = Math.max(0, Math.min(sourceWidth - 1, x))
    const boundedY = Math.max(0, Math.min(sourceHeight - 1, y))
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return

    context.imageSmoothingEnabled = false
    context.clearRect(0, 0, canvas.width, canvas.height)
    const crop = 16
    const sx = Math.max(0, Math.min(sourceWidth - crop, x - crop / 2))
    const sy = Math.max(0, Math.min(sourceHeight - crop, boundedY - crop / 2))
    if (mirrored) {
      context.save()
      context.translate(canvas.width, 0)
      context.scale(-1, 1)
      context.drawImage(source, sx, sy, crop, crop, 0, 0, canvas.width, canvas.height)
      context.restore()
    } else {
      context.drawImage(source, sx, sy, crop, crop, 0, 0, canvas.width, canvas.height)
    }

    if (shouldPick) {
      const pixelCanvas = document.createElement('canvas')
      pixelCanvas.width = 1
      pixelCanvas.height = 1
      const pixelContext = pixelCanvas.getContext('2d', { willReadFrequently: true })
      if (!pixelContext) return
      pixelContext.drawImage(source, x, boundedY, 1, 1, 0, 0, 1, 1)
      const [r, g, b] = pixelContext.getImageData(0, 0, 1, 1).data
      onPick({ r, g, b })
    }
    setLoupe({
      x: Math.max(58, Math.min(event.clientX - rect.left, rect.width - 58)),
      y: Math.max(58, Math.min(event.clientY - rect.top - 58, rect.height - 116)),
      visible: true,
    })
  }

  const showSource = cameraRunning || imageUrl !== null

  return (
    <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#15171a]">
      <div
        className="relative aspect-[4/3] overflow-hidden bg-[#0d0f11] sm:aspect-video"
        onMouseMove={(event) => samplePointer(event, false)}
        onMouseLeave={() => setLoupe((current) => ({ ...current, visible: false }))}
        onClick={(event) => samplePointer(event, true)}
        aria-label="Camera or image preview. Click to sample a color."
      >
        {cameraRunning && !imageUrl && (
          <video ref={(element) => { sourceRef.current = element; videoRef.current = element }} autoPlay playsInline muted className={`h-full w-full object-cover ${mirrored ? '-scale-x-100' : ''}`} />
        )}
        {imageUrl && (
          <img ref={(element) => { sourceRef.current = element }} src={imageUrl} alt="Uploaded color sampling image" className={`h-full w-full object-cover ${mirrored ? '-scale-x-100' : ''}`} />
        )}
        {!showSource && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-lime-300">
              <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden="true">
                <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H8l1.5-2h5L16 6h1.5A2.5 2.5 0 0 1 20 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-9Z" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="12" cy="12.5" r="3.5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </div>
            <p className="text-sm font-medium text-white">Your live palette starts here</p>
            <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-500">Start your camera or upload an image to extract its colors.</p>
          </div>
        )}
        {showSource && (
          <>
            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-white/80 backdrop-blur">
              <span className={`h-1.5 w-1.5 rounded-full ${cameraRunning ? 'animate-pulse bg-lime-400' : 'bg-sky-300'}`} />
              {cameraRunning ? 'Live capture' : 'Image sampling'}
            </div>
            <div className="pointer-events-none absolute bottom-4 left-4 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-[10px] text-white/70 backdrop-blur">Click to sample · 8× loupe</div>
            <div className="pointer-events-none absolute z-10 overflow-hidden rounded-full border-2 border-white shadow-[0_4px_28px_#0009]" style={{ width: 116, height: 116, left: loupe.x - 58, top: loupe.y, opacity: loupe.visible ? 1 : 0 }}>
              <canvas ref={loupeRef} width={112} height={112} className="h-full w-full" />
              <span className="absolute inset-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 border border-white/80" />
            </div>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={cameraRunning ? onStop : onStart} disabled={isStarting} className="rounded-xl bg-lime-300 px-4 py-2.5 text-xs font-semibold text-[#16180f] transition hover:bg-lime-200 disabled:cursor-wait disabled:opacity-60">
            {isStarting ? 'Connecting…' : cameraRunning ? 'Stop camera' : imageUrl ? 'Switch to camera' : 'Start camera'}
          </button>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs text-zinc-300 transition hover:border-white/20">
            Upload image
            <input type="file" accept="image/*" className="sr-only" onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              if (file) onUpload(file)
              event.currentTarget.value = ''
            }} />
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs text-zinc-300">
            <span className="sr-only">Camera direction</span>
            <select value={facingMode} onChange={(event) => onFacingModeChange(event.target.value as 'user' | 'environment')} disabled={isStarting} className="bg-transparent outline-none">
              <option value="user" className="bg-[#15171a]">Front camera</option>
              <option value="environment" className="bg-[#15171a]">Back camera</option>
            </select>
          </label>
        </div>
        <div className="flex items-center gap-2">
          {imageUrl && <button type="button" onClick={onStop} className="rounded-xl border border-white/10 px-3 py-2.5 text-xs text-zinc-400 transition hover:text-white">Clear image</button>}
          <button type="button" onClick={onMirrorChange} aria-pressed={mirrored} className="rounded-xl border border-white/10 px-3 py-2.5 text-xs text-zinc-400 transition hover:border-white/20 hover:text-white">Mirror {mirrored ? 'on' : 'off'}</button>
        </div>
      </div>
      {error && <p role="alert" className="border-t border-rose-400/15 bg-rose-400/[0.06] px-5 py-3 text-xs leading-5 text-rose-200">{error}</p>}
    </section>
  )
}
