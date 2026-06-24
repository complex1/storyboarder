import { useState, type JSX } from 'react'
import type { DrawLayer } from './types'
import { Icon } from '../ui/Icon'

export function LayersPanel({
  layers,
  activeLayerId,
  transformingLayerId,
  onSelect,
  onAdd,
  onDelete,
  onDuplicate,
  onToggleVisible,
  onToggleLock,
  onRename,
  onOpacity,
  onMove,
  onToggleTransform
}: {
  layers: DrawLayer[]
  activeLayerId: string
  transformingLayerId: string | null
  onSelect: (id: string) => void
  onAdd: () => void
  onDelete: (id: string) => void
  onDuplicate: (id: string) => void
  onToggleVisible: (id: string) => void
  onToggleLock: (id: string) => void
  onRename: (id: string, name: string) => void
  onOpacity: (id: string, value: number) => void
  onMove: (id: string, dir: 'up' | 'down') => void
  onToggleTransform: (id: string) => void
}): JSX.Element {
  // Display top layer first (render order is bottom-first).
  const ordered = layers.slice().reverse()

  return (
    <aside className="flex w-56 shrink-0 flex-col border-l border-canvas-border bg-canvas-surface">
      <div className="flex items-center justify-between border-b border-canvas-border px-3 py-2.5">
        <span className="flex items-center gap-1.5 text-sm font-semibold">
          <Icon name="layers" size={15} /> Layers
        </span>
        <button
          onClick={onAdd}
          title="Add layer"
          className="rounded-md p-1 text-canvas-muted transition hover:bg-canvas-surface-2 hover:text-canvas-text"
        >
          <Icon name="plus" size={17} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <div className="flex flex-col gap-1.5">
          {ordered.map((layer, i) => {
            const realIndex = layers.length - 1 - i
            return (
              <LayerRow
                key={layer.id}
                layer={layer}
                active={layer.id === activeLayerId}
                transforming={layer.id === transformingLayerId}
                canMoveUp={realIndex < layers.length - 1}
                canMoveDown={realIndex > 0}
                canDelete={layers.length > 1}
                onSelect={() => onSelect(layer.id)}
                onDelete={() => onDelete(layer.id)}
                onDuplicate={() => onDuplicate(layer.id)}
                onToggleVisible={() => onToggleVisible(layer.id)}
                onToggleLock={() => onToggleLock(layer.id)}
                onRename={(name) => onRename(layer.id, name)}
                onOpacity={(v) => onOpacity(layer.id, v)}
                onMove={(dir) => onMove(layer.id, dir)}
                onToggleTransform={() => onToggleTransform(layer.id)}
              />
            )
          })}
        </div>
      </div>
    </aside>
  )
}

function LayerRow({
  layer,
  active,
  transforming,
  canMoveUp,
  canMoveDown,
  canDelete,
  onSelect,
  onDelete,
  onDuplicate,
  onToggleVisible,
  onToggleLock,
  onRename,
  onOpacity,
  onMove,
  onToggleTransform
}: {
  layer: DrawLayer
  active: boolean
  transforming: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  canDelete: boolean
  onSelect: () => void
  onDelete: () => void
  onDuplicate: () => void
  onToggleVisible: () => void
  onToggleLock: () => void
  onRename: (name: string) => void
  onOpacity: (v: number) => void
  onMove: (dir: 'up' | 'down') => void
  onToggleTransform: () => void
}): JSX.Element {
  const [editing, setEditing] = useState(false)

  return (
    <div
      onClick={onSelect}
      className={`rounded-lg border px-2 py-2 transition ${
        active ? 'border-canvas-accent/60 bg-canvas-accent/10' : 'border-canvas-border hover:bg-canvas-surface-2'
      }`}
    >
      <div className="flex items-center gap-1.5">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onToggleVisible()
          }}
          title={layer.visible ? 'Hide' : 'Show'}
          className="text-canvas-muted transition hover:text-canvas-text"
        >
          <Icon name={layer.visible ? 'eye' : 'eye-off'} size={15} />
        </button>

        {editing ? (
          <input
            autoFocus
            defaultValue={layer.name}
            onClick={(e) => e.stopPropagation()}
            onBlur={(e) => {
              onRename(e.target.value || layer.name)
              setEditing(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onRename((e.target as HTMLInputElement).value || layer.name)
                setEditing(false)
              }
            }}
            className="min-w-0 flex-1 rounded border border-canvas-border bg-canvas-bg px-1.5 py-0.5 text-xs outline-none"
          />
        ) : (
          <span
            className="min-w-0 flex-1 truncate text-xs font-medium"
            onDoubleClick={(e) => {
              e.stopPropagation()
              setEditing(true)
            }}
          >
            {layer.name}
          </span>
        )}

        <button
          onClick={(e) => {
            e.stopPropagation()
            onToggleLock()
          }}
          title={layer.locked ? 'Unlock' : 'Lock'}
          className={`transition ${layer.locked ? 'text-canvas-accent' : 'text-canvas-muted hover:text-canvas-text'}`}
        >
          <Icon name={layer.locked ? 'lock' : 'unlock'} size={14} />
        </button>
      </div>

      {active && (
        <>
          <div className="mt-2 flex items-center gap-1.5">
            <Icon name="eye" size={12} className="text-canvas-muted" />
            <input
              type="range"
              min={10}
              max={100}
              value={Math.round(layer.opacity * 100)}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => onOpacity(Number(e.target.value) / 100)}
              className="h-1 flex-1 accent-canvas-accent"
            />
            <span className="w-8 text-right text-[10px] text-canvas-muted">
              {Math.round(layer.opacity * 100)}%
            </span>
          </div>

          <div className="mt-2 flex items-center gap-1">
            <RowBtn
              icon="arrow-up"
              label="Move up"
              disabled={!canMoveUp}
              onClick={() => onMove('up')}
            />
            <RowBtn
              icon="arrow-down"
              label="Move down"
              disabled={!canMoveDown}
              onClick={() => onMove('down')}
            />
            <RowBtn
              icon="select"
              label="Transform layer"
              active={transforming}
              onClick={onToggleTransform}
            />
            <RowBtn icon="duplicate" label="Duplicate" onClick={onDuplicate} />
            <RowBtn
              icon="trash"
              label="Delete"
              disabled={!canDelete}
              danger
              onClick={onDelete}
            />
          </div>
        </>
      )}
    </div>
  )
}

function RowBtn({
  icon,
  label,
  onClick,
  disabled,
  active,
  danger
}: {
  icon: Parameters<typeof Icon>[0]['name']
  label: string
  onClick: () => void
  disabled?: boolean
  active?: boolean
  danger?: boolean
}): JSX.Element {
  return (
    <button
      title={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className={`flex h-6 w-6 items-center justify-center rounded transition disabled:opacity-30 ${
        active
          ? 'bg-canvas-accent text-canvas-accent-fg'
          : danger
            ? 'text-canvas-muted hover:bg-red-500/10 hover:text-red-500'
            : 'text-canvas-muted hover:bg-canvas-surface-2 hover:text-canvas-text'
      }`}
    >
      <Icon name={icon} size={13} />
    </button>
  )
}
