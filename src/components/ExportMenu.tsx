import { toHex } from '../utils/colorConvert'
import type { ColorCluster } from '../utils/kmeans'

interface ExportMenuProps {
  colors: ColorCluster[]
  onCopy: (value: string, label: string) => void
  onError: (message: string) => void
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export function ExportMenu({ colors, onCopy, onError }: ExportMenuProps) {
  const entries = colors.map((color, index) => [`color-${index + 1}`, toHex(color)] as const)
  const css = `:root {\n${entries.map(([name, value]) => `  --${name}: ${value};`).join('\n')}\n}`
  const tailwind = `// tailwind.config.js\nexport default {\n  theme: {\n    extend: {\n      colors: {\n${entries.map(([name, value]) => `        '${name}': '${value}',`).join('\n')}\n      },\n    },\n  },\n}`
  const json = JSON.stringify(colors.map((color) => ({
    hex: toHex(color),
    rgb: { r: Math.round(color.r), g: Math.round(color.g), b: Math.round(color.b) },
    percentage: Number(color.percentage.toFixed(2)),
  })), null, 2)

  const exportPng = () => {
    if (!colors.length) return
    const canvas = document.createElement('canvas')
    canvas.width = 1000
    canvas.height = 180
    const context = canvas.getContext('2d')
    if (!context) {
      onError('Could not create a canvas for the PNG export.')
      return
    }
    const swatchWidth = canvas.width / colors.length
    colors.forEach((color, index) => {
      context.fillStyle = toHex(color)
      context.fillRect(index * swatchWidth, 0, swatchWidth, canvas.height)
      context.fillStyle = color.r * 0.299 + color.g * 0.587 + color.b * 0.114 > 150 ? '#111111' : '#ffffff'
      context.font = 'bold 20px sans-serif'
      context.fillText(toHex(color), index * swatchWidth + 18, canvas.height - 24)
    })
    canvas.toBlob((blob) => {
      if (blob) download(blob, 'chromalens-palette.png')
      else onError('The PNG palette could not be generated.')
    }, 'image/png')
  }

  const actions = [
    { label: 'CSS variables', text: css },
    { label: 'Tailwind config', text: tailwind },
    { label: 'JSON palette', text: json },
  ]

  return (
    <div className="grid grid-cols-2 gap-2">
      {actions.map(({ label, text }) => (
        <button type="button" key={label} disabled={!colors.length} onClick={() => onCopy(text, label)} className="rounded-xl border border-white/[0.07] bg-[#101214] px-3 py-2.5 text-left text-[11px] text-zinc-300 transition hover:border-white/20 disabled:opacity-40">
          <span className="mr-2 text-lime-300">↗</span>{label}
        </button>
      ))}
      <button type="button" disabled={!colors.length} onClick={exportPng} className="rounded-xl border border-white/[0.07] bg-[#101214] px-3 py-2.5 text-left text-[11px] text-zinc-300 transition hover:border-white/20 disabled:opacity-40">
        <span className="mr-2 text-lime-300">↓</span>PNG strip
      </button>
    </div>
  )
}
