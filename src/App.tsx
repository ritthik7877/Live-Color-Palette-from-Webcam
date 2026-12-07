import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ContrastChecker } from './components/ContrastChecker'
import { ExportMenu } from './components/ExportMenu'
import { History, type PaletteSnapshot } from './components/History'
import { SwatchList } from './components/SwatchList'
import { VideoPane } from './components/VideoPane'
import { usePalette } from './hooks/usePalette'
import { useWebcam } from './hooks/useWebcam'
import { colorHarmony } from './utils/harmony'
import { toHex, type RGB } from './utils/colorConvert'
import type { ColorCluster } from './utils/kmeans'

const HISTORY_KEY = 'chromalens.palette-history'
type SourceElement = HTMLVideoElement | HTMLImageElement

function readHistory(): PaletteSnapshot[] {
  try {
    const saved = localStorage.getItem(HISTORY_KEY)
    if (!saved) return []
    const parsed: unknown = JSON.parse(saved)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is PaletteSnapshot =>
      typeof item?.id === 'string' &&
      typeof item?.name === 'string' &&
      typeof item?.createdAt === 'number' &&
      Array.isArray(item?.colors) &&
      item.colors.every((color: ColorCluster) =>
        Number.isFinite(color?.r) && Number.isFinite(color?.g) && Number.isFinite(color?.b) && Number.isFinite(color?.percentage),
      ),
    ).slice(0, 20)
  } catch {
    return []
  }
}

function Panel({ title, eyebrow, children, action }: { title: string; eyebrow?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-3xl border border-white/10 bg-[#15171a] p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          {eyebrow && <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-500">{eyebrow}</p>}
          <h2 className="mt-1 text-lg font-medium text-white">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function App() {
  const sourceRef = useRef<SourceElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const imageUrlRef = useRef<string | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [mirrored, setMirrored] = useState(true)
  const [clusterCount, setClusterCount] = useState(5)
  const [frozen, setFrozen] = useState(false)
  const [pickedColor, setPickedColor] = useState<RGB | null>(null)
  const [loadedPalette, setLoadedPalette] = useState<ColorCluster[] | null>(null)
  const [foreground, setForeground] = useState(0)
  const [background, setBackground] = useState(1)
  const [history, setHistory] = useState<PaletteSnapshot[]>(readHistory)
  const [notice, setNotice] = useState('')
  const noticeTimer = useRef<number | undefined>(undefined)
  const { error, facingMode, isRunning, isStarting, setFacingMode, start, stop } = useWebcam(videoRef)
  const { canvasRef, palette } = usePalette(sourceRef, isRunning || imageUrl !== null, clusterCount, frozen)
  const colors = loadedPalette ?? palette
  const dominant = colors[0]

  const notify = useCallback((message: string) => {
    setNotice(message)
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(''), 2600)
  }, [])

  const removeImage = useCallback(() => {
    if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current)
    imageUrlRef.current = null
    setImageUrl(null)
  }, [])

  const handleStop = useCallback(() => {
    stop()
    removeImage()
    setLoadedPalette(null)
    setFrozen(false)
  }, [removeImage, stop])

  const handleStart = useCallback(() => {
    removeImage()
    setLoadedPalette(null)
    setFrozen(false)
    void start()
  }, [removeImage, start])

  const handleUpload = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      notify('Choose a valid image file.')
      return
    }
    if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current)
    stop()
    const nextUrl = URL.createObjectURL(file)
    imageUrlRef.current = nextUrl
    setImageUrl(nextUrl)
    setLoadedPalette(null)
    setFrozen(false)
    notify('Image loaded. Extracting its colors…')
  }, [notify, stop])

  const copyText = useCallback(async (value: string, label: string) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable.')
      await navigator.clipboard.writeText(value)
      notify(`${label} copied`)
    } catch {
      notify(`Could not copy ${label.toLowerCase()}. Clipboard access requires permission or HTTPS.`)
    }
  }, [notify])

  const saveHistory = useCallback(() => {
    if (!colors.length) return
    const createdAt = Date.now()
    const snapshot: PaletteSnapshot = {
      id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${createdAt}-${Math.random().toString(16).slice(2)}`,
      name: `Palette ${new Date(createdAt).toLocaleDateString()}`,
      colors: colors.map((color) => ({ ...color })),
      createdAt,
    }
    const next = [snapshot, ...history].slice(0, 20)
    setHistory(next)
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
      notify('Palette saved')
    } catch {
      notify('Could not save this palette. Check browser storage settings.')
    }
  }, [colors, history, notify])

  const updateHistory = useCallback((next: PaletteSnapshot[]) => {
    setHistory(next)
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
    } catch {
      notify('Could not update saved palettes. Check browser storage settings.')
    }
  }, [notify])

  useEffect(() => {
    const shortcut = (event: globalThis.KeyboardEvent) => {
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(event.target.tagName))) return
      if (event.code === 'Space') {
        event.preventDefault()
        setFrozen((wasFrozen) => {
          const nextFrozen = !wasFrozen
          if (!nextFrozen) setLoadedPalette(null)
          return nextFrozen
        })
      } else if (event.key.toLowerCase() === 'c' && dominant) {
        void copyText(toHex(dominant), 'Dominant color')
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('keydown', shortcut)
      window.clearTimeout(noticeTimer.current)
      if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current)
    }
  }, [copyText, dominant])

  const harmony = dominant ? colorHarmony(dominant) : null
  const harmonyRows = harmony ? [
    ['Complementary', [harmony.complementary]],
    ['Analogous', harmony.analogous],
    ['Triadic', harmony.triadic],
  ] as const : []

  return (
    <main className="min-h-screen px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-9 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.3em] text-lime-300">Live color studio</p>
            <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">Chroma<span className="text-lime-300">Lens</span></h1>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs text-zinc-400">
            <span className={`h-2 w-2 rounded-full ${isRunning || imageUrl ? 'bg-lime-400 shadow-[0_0_10px_#a3e635]' : 'bg-zinc-600'}`} />
            {isRunning ? `LIVE · ${clusterCount} colors` : imageUrl ? `IMAGE · ${clusterCount} colors` : 'CAMERA OFF'}
            {frozen && <span className="ml-1 text-amber-200">· FROZEN</span>}
          </div>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(340px,0.8fr)]">
          <div className="space-y-5">
            <VideoPane
              sourceRef={sourceRef}
              videoRef={videoRef}
              imageUrl={imageUrl}
              cameraRunning={isRunning}
              mirrored={mirrored}
              facingMode={facingMode}
              isStarting={isStarting}
              error={error}
              onStart={handleStart}
              onStop={handleStop}
              onFacingModeChange={(mode) => {
                if (isRunning) void start(mode)
                else setFacingMode(mode)
              }}
              onMirrorChange={() => setMirrored((value) => !value)}
              onUpload={handleUpload}
              onPick={(color) => {
                setPickedColor(color)
                notify(`Picked ${toHex(color)}`)
              }}
            />
            {pickedColor && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#15171a] p-3">
                <div className="flex items-center gap-3">
                  <span className="h-9 w-9 rounded-lg border border-white/10" style={{ backgroundColor: toHex(pickedColor) }} />
                  <div><p className="text-[10px] uppercase tracking-wider text-zinc-500">Eyedropper pick</p><p className="font-mono text-sm text-white">{toHex(pickedColor)}</p></div>
                </div>
                <button type="button" onClick={() => void copyText(toHex(pickedColor), 'Picked color')} className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-zinc-300 hover:text-white">Copy HEX</button>
              </div>
            )}
          </div>

          <div className="space-y-5">
            <Panel title="Colors in frame" eyebrow="Extracted palette" action={
              <div className="flex items-center gap-2">
                <label className="sr-only" htmlFor="cluster-count">Number of palette colors</label>
                <select id="cluster-count" aria-label="Number of palette colors" value={clusterCount} onChange={(event) => {
                  setClusterCount(Number(event.target.value))
                  setLoadedPalette(null)
                }} className="rounded-lg border border-white/10 bg-[#101214] px-2.5 py-1.5 font-mono text-[10px] text-zinc-300">
                  {[3, 4, 5, 6, 7, 8].map((count) => <option key={count} value={count} className="bg-[#15171a]">{count} colors</option>)}
                </select>
                <button type="button" onClick={() => {
                  setFrozen((value) => !value)
                  if (frozen) setLoadedPalette(null)
                }} aria-pressed={frozen} className={`rounded-lg px-2.5 py-1.5 text-[10px] font-medium ${frozen ? 'bg-amber-300/10 text-amber-100' : 'bg-white/[0.05] text-zinc-400 hover:text-white'}`}>
                  {frozen ? 'Resume' : 'Freeze'}
                </button>
              </div>
            }>
              <SwatchList colors={colors} onCopy={(value, format) => void copyText(value, format)} />
              <p className="mt-4 border-t border-white/[0.07] pt-4 text-[11px] leading-5 text-zinc-500">
                {isRunning || imageUrl ? `Sampling a ${64}×${64} preview at about 5 frames per second.` : 'Start the camera or upload an image to extract its colors.'}
              </p>
            </Panel>

            <Panel title="Color harmony" eyebrow="Based on the dominant color">
              {!harmony && <p className="text-xs text-zinc-500">A palette is needed to explore color harmony.</p>}
              <div className="space-y-3">
                {harmonyRows.map(([label, row]) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <span className="w-24 shrink-0 text-[10px] text-zinc-500">{label}</span>
                    <div className="flex flex-1 justify-end gap-2">
                      {row.map((color, index) => (
                        <button key={`${label}-${index}`} type="button" title={`Copy ${toHex(color)}`} onClick={() => void copyText(toHex(color), 'Harmony color')} className="h-8 flex-1 rounded-lg border border-white/[0.06] transition hover:scale-[1.03]" style={{ backgroundColor: toHex(color) }} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Contrast checker" eyebrow="WCAG 2.2">
              <ContrastChecker colors={colors} foreground={foreground} background={background} onForegroundChange={setForeground} onBackgroundChange={setBackground} />
            </Panel>

            <Panel title="Export palette" eyebrow="Copy or download">
              <ExportMenu colors={colors} onCopy={(value, label) => void copyText(value, label)} onError={notify} />
            </Panel>

            <Panel title="Palette history" eyebrow="Saved in this browser" action={<span className="rounded-md bg-white/[0.05] px-2 py-1 font-mono text-[10px] text-zinc-500">{history.length}/20</span>}>
              <History
                history={history}
                disabled={!colors.length}
                onSave={saveHistory}
                onLoad={(saved) => {
                  setLoadedPalette(saved.map((color) => ({ ...color })))
                  setFrozen(true)
                  notify('Saved palette loaded')
                }}
                onRename={(id, name) => {
                  const trimmed = name.trim()
                  if (!trimmed) return
                  updateHistory(history.map((item) => item.id === id ? { ...item, name: trimmed } : item))
                }}
                onDelete={(id) => updateHistory(history.filter((item) => item.id !== id))}
              />
            </Panel>
          </div>
        </div>

        <footer className="mt-7 flex flex-wrap items-center justify-between gap-2 text-[10px] tracking-wide text-zinc-600">
          <span>CHROMALENS · COLOR, IN REAL TIME</span>
          <span>Space · {frozen ? 'resume' : 'freeze'} &nbsp;·&nbsp; C · copy dominant &nbsp;·&nbsp; Processing stays in your browser</span>
        </footer>
        {notice && <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/10 bg-[#202226] px-4 py-3 text-xs text-white shadow-xl">{notice}</div>}
        <canvas ref={canvasRef} width={64} height={64} className="hidden" aria-hidden="true" />
      </div>
    </main>
  )
}

export default App
