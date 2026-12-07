import { contrastRatio, nearestAccessibleColor } from '../utils/contrast'
import { toHex } from '../utils/colorConvert'
import type { ColorCluster } from '../utils/kmeans'

interface ContrastCheckerProps {
  colors: ColorCluster[]
  foreground: number
  background: number
  onForegroundChange: (index: number) => void
  onBackgroundChange: (index: number) => void
}

function Standard({ label, minimum, ratio }: { label: string; minimum: number; ratio: number }) {
  const passes = ratio >= minimum
  return (
    <div className="flex items-center justify-between gap-2 text-[11px]">
      <span className="text-zinc-400">{label} <span className="font-mono text-zinc-600">{minimum}:1</span></span>
      <span className={`rounded-md px-2 py-1 font-semibold ${passes ? 'bg-lime-300/10 text-lime-200' : 'bg-rose-300/10 text-rose-200'}`}>{passes ? 'PASS' : 'FAIL'}</span>
    </div>
  )
}

export function ContrastChecker({ colors, foreground, background, onForegroundChange, onBackgroundChange }: ContrastCheckerProps) {
  if (!colors.length) return <p className="text-xs text-zinc-500">A palette is needed to check contrast.</p>
  const fg = colors[Math.min(foreground, colors.length - 1)]
  const bg = colors[Math.min(background, colors.length - 1)]
  const ratio = contrastRatio(fg, bg)
  const suggestion = nearestAccessibleColor(fg, bg)
  const options = colors.map((color, index) => <option key={`${toHex(color)}-${index}`} value={index} className="bg-[#15171a]">{toHex(color)}</option>)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1.5 text-[10px] uppercase tracking-wider text-zinc-500">
          Text
          <select value={Math.min(foreground, colors.length - 1)} onChange={(event) => onForegroundChange(Number(event.target.value))} className="w-full rounded-lg border border-white/10 bg-[#101214] px-2.5 py-2 font-mono text-xs tracking-normal text-zinc-200">
            {options}
          </select>
        </label>
        <label className="space-y-1.5 text-[10px] uppercase tracking-wider text-zinc-500">
          Background
          <select value={Math.min(background, colors.length - 1)} onChange={(event) => onBackgroundChange(Number(event.target.value))} className="w-full rounded-lg border border-white/10 bg-[#101214] px-2.5 py-2 font-mono text-xs tracking-normal text-zinc-200">
            {options}
          </select>
        </label>
      </div>

      <div className="rounded-xl border border-white/[0.07] p-4" style={{ backgroundColor: toHex(bg) }}>
        <p className="text-lg font-semibold" style={{ color: toHex(fg) }}>Readable by design.</p>
        <p className="mt-1 text-[11px]" style={{ color: toHex(fg) }}>Preview text at normal size against your selected background.</p>
        <div className="mt-4 flex items-baseline gap-2">
          <span className="font-mono text-3xl font-semibold tracking-tight" style={{ color: toHex(fg) }}>{ratio.toFixed(2)}</span>
          <span className="text-xs" style={{ color: toHex(fg) }}>: 1 contrast ratio</span>
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-white/[0.06] bg-[#101214] p-3">
        <Standard label="AA · Normal text" minimum={4.5} ratio={ratio} />
        <Standard label="AAA · Normal text" minimum={7} ratio={ratio} />
        <Standard label="AA · Large text" minimum={3} ratio={ratio} />
        <Standard label="AAA · Large text" minimum={4.5} ratio={ratio} />
      </div>

      {ratio < 4.5 && suggestion && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300/10 bg-amber-200/[0.04] p-3">
          <span className="h-7 w-7 rounded-lg border border-white/10" style={{ backgroundColor: toHex(suggestion) }} />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-medium text-amber-100">Accessible text alternative</p>
            <p className="font-mono text-xs text-zinc-400">{toHex(suggestion)} · {contrastRatio(suggestion, bg).toFixed(2)}:1</p>
          </div>
        </div>
      )}
    </div>
  )
}
