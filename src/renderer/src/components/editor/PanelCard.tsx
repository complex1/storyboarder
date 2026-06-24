import { useState, type JSX } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Panel } from '@shared/types'
import { labelFor, SHOT_TYPES } from '@shared/constants'
import { useStore } from '../../store/useStore'
import { Icon } from '../ui/Icon'
import { Menu, MenuItem } from '../ui/primitives'
import { mediaUrl } from '../../lib/format'

export function PanelCard({
  panel,
  number,
  aspect,
  detailed
}: {
  panel: Panel
  number: number
  aspect: number
  detailed: boolean
}): JSX.Element {
  const selectedPanelId = useStore((s) => s.selectedPanelId)
  const selectPanel = useStore((s) => s.selectPanel)
  const setEditorView = useStore((s) => s.setEditorView)
  const imageVersion = useStore((s) => s.imageVersion[panel.id])
  const duplicatePanel = useStore((s) => s.duplicatePanel)
  const deletePanel = useStore((s) => s.deletePanel)
  const clearPanel = useStore((s) => s.clearPanel)
  const addPanel = useStore((s) => s.addPanel)

  const [menuOpen, setMenuOpen] = useState(false)
  const selected = panel.id === selectedPanelId

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: panel.id
  })

  const thumb = mediaUrl(panel.thumbnailPath, imageVersion ? String(imageVersion) : panel.updatedAt)

  const openDrawing = (): void => {
    selectPanel(panel.id)
    setEditorView('draw')
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group relative flex flex-col overflow-hidden rounded-lg border bg-canvas-surface transition ${
        selected ? 'border-canvas-accent ring-1 ring-canvas-accent' : 'border-canvas-border hover:border-canvas-accent/50'
      } ${isDragging ? 'z-10 opacity-80 shadow-xl' : ''}`}
      onClick={() => selectPanel(panel.id)}
    >
      <div className="flex items-center justify-between border-b border-canvas-border px-2.5 py-1.5">
        <div className="flex items-center gap-1.5">
          <button
            {...attributes}
            {...listeners}
            className="cursor-grab text-canvas-muted/60 transition hover:text-canvas-text"
            onClick={(e) => e.stopPropagation()}
            title="Drag to reorder"
          >
            <Icon name="drag" size={14} />
          </button>
          <span className="text-xs font-semibold">{String(number).padStart(2, '0')}</span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            setMenuOpen((v) => !v)
          }}
          className="rounded p-0.5 text-canvas-muted opacity-0 transition hover:text-canvas-text group-hover:opacity-100"
        >
          <Icon name="more" size={16} />
        </button>
        <Menu open={menuOpen} onClose={() => setMenuOpen(false)} className="right-1 top-7">
          <MenuItem icon="pencil" onClick={() => { setMenuOpen(false); openDrawing() }}>
            Edit Drawing
          </MenuItem>
          <MenuItem icon="duplicate" onClick={() => { setMenuOpen(false); duplicatePanel(panel.id) }}>
            Duplicate
          </MenuItem>
          <MenuItem icon="plus" onClick={() => { setMenuOpen(false); addPanel(panel.sceneId, panel.id) }}>
            Insert After
          </MenuItem>
          <MenuItem icon="clear" onClick={() => { setMenuOpen(false); clearPanel(panel.id) }}>
            Clear Content
          </MenuItem>
          <MenuItem icon="trash" danger onClick={() => { setMenuOpen(false); deletePanel(panel.id) }}>
            Delete
          </MenuItem>
        </Menu>
      </div>

      <div
        className="relative flex items-center justify-center bg-white"
        style={{ aspectRatio: String(aspect) }}
        onDoubleClick={openDrawing}
      >
        {thumb ? (
          <img src={thumb} alt="" className="h-full w-full object-contain" />
        ) : (
          <button
            onClick={(e) => { e.stopPropagation(); openDrawing() }}
            className="flex flex-col items-center gap-1 text-canvas-muted/50"
          >
            <Icon name="pencil" size={26} />
            <span className="text-[10px]">Sketch</span>
          </button>
        )}
        <span className="absolute bottom-1 right-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
          {panel.duration}s
        </span>
      </div>

      <div className="flex flex-col gap-0.5 p-2.5">
        {panel.title && <div className="truncate text-xs font-medium">{panel.title}</div>}
        <p className="line-clamp-2 text-[11px] leading-snug text-canvas-muted">
          {panel.action || 'No action described'}
        </p>
        {detailed && (
          <div className="mt-1 space-y-0.5 border-t border-canvas-border pt-1.5 text-[10px] text-canvas-muted">
            <div>Shot: {labelFor(SHOT_TYPES, panel.shotType)}</div>
            {panel.dialogue && <div className="line-clamp-1">"{panel.dialogue}"</div>}
          </div>
        )}
      </div>
    </div>
  )
}
