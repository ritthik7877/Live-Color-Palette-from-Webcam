import { toHex, toHslString, toRgbString } from '../utils/colorConvert'
import type { ColorCluster } from '../utils/kmeans'

interface SwatchListProps {
  colors: ColorCluster[]
  onCopy: (value: string, label: string) => void
}

export function SwatchList({ colors, onCopy }: SwatchListProps) {
  return (
    <div className="space-y-2.5" aria-live="polite" aria-label="Live color palette">
      {colors.map((color, index) => {
        const formats = [
          ['HEX', toHex(color)],
          ['RGB', toRgbString(color)],
          ['HSL', toHslString(color)],
        ]
        return (
          <article key={`${toHex(color)}-${index}`} className="rounded-2xl border border-white/[0.06] bg-[#101214] p-3 transition hover:border-white/[0.12]">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 rounded-xl shadow-inner transition-colors duration-300" style={{ backgroundColor: toHex(color) }} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-medium text-zinc-100">{toHex(color)}</span>
                  <span className="font-mono text-[10px] text-zinc-500">{color.percentage.toFixed(1)}%</span>
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-lime-300/70 transition-all duration-300" style={{ width: `${color.percentage}%` }} />
                </div>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {formats.map(([format, value]) => (
                <button
                  type="button"
                  key={format}
                  onClick={() => onCopy(value, format)}
                  title={`Copy ${format}`}
                  className="rounded-md border border-white/[0.06] px-2 py-1 font-mono text-[9px] text-zinc-500 transition hover:border-lime-300/30 hover:text-lime-200"
                >
                  {format} <span className="text-zinc-400">{value}</span>
                </button>
              ))}
            </div>
          </article>
        )
      })}
      {!colors.length && (
        <div className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-zinc-500">
          Start the camera or upload an image to extract colors.
        </div>
      )}
    </div>
  )
}
