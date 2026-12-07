import { useState } from 'react'
import { toHex } from '../utils/colorConvert'
import type { ColorCluster } from '../utils/kmeans'

export interface PaletteSnapshot {
  id: string
  name: string
  colors: ColorCluster[]
  createdAt: number
}

interface HistoryProps {
  history: PaletteSnapshot[]
  onSave: () => void
  onLoad: (colors: ColorCluster[]) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
  disabled: boolean
}

export function History({ history, onSave, onLoad, onRename, onDelete, disabled }: HistoryProps) {
  const [editing, setEditing] = useState<string | null>(null)
  const [name, setName] = useState('')

  return (
    <div className="space-y-3">
      <button type="button" disabled={disabled} onClick={onSave} className="w-full rounded-xl border border-lime-300/20 bg-lime-300/[0.06] px-3 py-2.5 text-xs font-medium text-lime-200 transition hover:bg-lime-300/10 disabled:cursor-not-allowed disabled:opacity-40">
        + Save current palette
      </button>
      {!history.length && <p className="py-2 text-center text-xs text-zinc-500">Saved palettes stay in this browser.</p>}
      {history.map((item) => (
        <article key={item.id} className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#101214] p-2.5">
          <button type="button" onClick={() => onLoad(item.colors)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
            <span className="flex shrink-0 -space-x-1.5">
              {item.colors.slice(0, 5).map((color, index) => <span key={index} className="h-5 w-5 rounded-full border border-[#101214]" style={{ backgroundColor: toHex(color) }} />)}
            </span>
            <span className="truncate text-xs text-zinc-300">{item.name}</span>
          </button>
          {editing === item.id && (
            <input autoFocus value={name} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => {
              if (event.key === 'Enter') { onRename(item.id, name); setEditing(null) }
              if (event.key === 'Escape') setEditing(null)
            }} onBlur={() => { if (editing === item.id) { onRename(item.id, name); setEditing(null) } }} className="min-w-0 flex-1 rounded bg-white/5 px-2 py-1 text-xs text-white outline-none" aria-label="Palette name" />
          )}
          <button type="button" aria-label={`Rename ${item.name}`} onClick={() => { setEditing(item.id); setName(item.name) }} className="rounded px-1.5 py-1 text-[10px] text-zinc-500 hover:text-white">Rename</button>
          <button type="button" aria-label={`Delete ${item.name}`} onClick={() => onDelete(item.id)} className="rounded px-1.5 py-1 text-[10px] text-zinc-500 hover:text-rose-200">Delete</button>
        </article>
      ))}
    </div>
  )
}
