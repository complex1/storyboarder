import { type JSX } from 'react'
import { Icon, type IconName } from '../ui/Icon'
import type { Tool } from './types'

const TOOLS: { id: Tool; icon: IconName; label: string }[] = [
  { id: 'select', icon: 'select', label: 'Select (V)' },
  { id: 'pan', icon: 'hand', label: 'Pan (H / hold Space)' },
  { id: 'pencil', icon: 'pencil', label: 'Pencil (P)' },
  { id: 'brush', icon: 'brush', label: 'Brush (B)' },
  { id: 'eraser', icon: 'eraser', label: 'Eraser (E)' },
  { id: 'line', icon: 'line', label: 'Line (L)' },
  { id: 'rectangle', icon: 'rectangle', label: 'Rectangle (R)' },
  { id: 'circle', icon: 'circle', label: 'Circle (O)' },
  { id: 'arrow', icon: 'arrow', label: 'Arrow (A)' },
  { id: 'text', icon: 'text', label: 'Text (T)' },
  { id: 'image', icon: 'image', label: 'Image (I)' }
]

export function DrawingToolbar({
  tool,
  setTool,
  onUndo,
  onRedo,
  onClear,
  canUndo,
  canRedo
}: {
  tool: Tool
  setTool: (t: Tool) => void
  onUndo: () => void
  onRedo: () => void
  onClear: () => void
  canUndo: boolean
  canRedo: boolean
}): JSX.Element {
  return (
    <div className="flex w-14 shrink-0 flex-col items-center gap-1 border-r border-canvas-border bg-canvas-surface py-3">
      {TOOLS.map((t) => (
        <button
          key={t.id}
          title={t.label}
          onClick={() => setTool(t.id)}
          className={`flex h-9 w-9 items-center justify-center rounded-md transition ${
            tool === t.id
              ? 'bg-canvas-accent text-canvas-accent-fg'
              : 'text-canvas-muted hover:bg-canvas-surface-2 hover:text-canvas-text'
          }`}
        >
          <Icon name={t.icon} size={18} />
        </button>
      ))}
      <div className="my-1 h-px w-7 bg-canvas-border" />
      <button
        title="Undo (Cmd/Ctrl+Z)"
        onClick={onUndo}
        disabled={!canUndo}
        className="flex h-9 w-9 items-center justify-center rounded-md text-canvas-muted transition hover:bg-canvas-surface-2 hover:text-canvas-text disabled:opacity-30"
      >
        <Icon name="undo" size={18} />
      </button>
      <button
        title="Redo (Cmd/Ctrl+Shift+Z)"
        onClick={onRedo}
        disabled={!canRedo}
        className="flex h-9 w-9 items-center justify-center rounded-md text-canvas-muted transition hover:bg-canvas-surface-2 hover:text-canvas-text disabled:opacity-30"
      >
        <Icon name="redo" size={18} />
      </button>
      <button
        title="Clear"
        onClick={onClear}
        className="flex h-9 w-9 items-center justify-center rounded-md text-canvas-muted transition hover:bg-red-500/10 hover:text-red-500"
      >
        <Icon name="clear" size={18} />
      </button>
    </div>
  )
}
