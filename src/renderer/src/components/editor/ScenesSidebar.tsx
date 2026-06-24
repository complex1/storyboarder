import { useState, type JSX } from 'react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Scene } from '@shared/types'
import { useStore } from '../../store/useStore'
import { Icon } from '../ui/Icon'
import { Menu, MenuItem } from '../ui/primitives'
import { orderedScenes, panelsForScene } from '../../lib/selectors'

export function ScenesSidebar(): JSX.Element {
  const bundle = useStore((s) => s.bundle)!
  const selectedSceneId = useStore((s) => s.selectedSceneId)
  const selectScene = useStore((s) => s.selectScene)
  const addScene = useStore((s) => s.addScene)
  const reorderScenes = useStore((s) => s.reorderScenes)

  const scenes = orderedScenes(bundle)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const onDragEnd = (e: DragEndEvent): void => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const ids = scenes.map((s) => s.id)
    const next = arrayMove(ids, ids.indexOf(active.id as string), ids.indexOf(over.id as string))
    reorderScenes(next)
  }

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-canvas-border bg-canvas-surface">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-sm font-semibold">Scenes</span>
        <button
          onClick={addScene}
          title="Add scene"
          className="rounded-md p-1 text-canvas-muted transition hover:bg-canvas-surface-2 hover:text-canvas-text"
        >
          <Icon name="plus" size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-2">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={scenes.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-1">
              {scenes.map((scene, i) => (
                <SceneItem
                  key={scene.id}
                  scene={scene}
                  index={i}
                  selected={scene.id === selectedSceneId}
                  panelCount={panelsForScene(bundle, scene.id).length}
                  onSelect={() => selectScene(scene.id)}
                  canDelete={scenes.length > 1}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      <div className="p-2">
        <button
          onClick={addScene}
          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-canvas-border py-2 text-xs text-canvas-muted transition hover:border-canvas-accent/60 hover:text-canvas-text"
        >
          <Icon name="plus" size={15} /> Add Scene
        </button>
      </div>
    </aside>
  )
}

function SceneItem({
  scene,
  index,
  selected,
  panelCount,
  onSelect,
  canDelete
}: {
  scene: Scene
  index: number
  selected: boolean
  panelCount: number
  onSelect: () => void
  canDelete: boolean
}): JSX.Element {
  const renameScene = useStore((s) => s.renameScene)
  const deleteScene = useStore((s) => s.deleteScene)
  const [editing, setEditing] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: scene.id
  })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group relative rounded-lg border px-2.5 py-2 transition ${
        selected
          ? 'border-canvas-accent/60 bg-canvas-accent/10'
          : 'border-transparent hover:bg-canvas-surface-2'
      } ${isDragging ? 'z-10 opacity-80' : ''}`}
      onClick={onSelect}
    >
      <div className="flex items-center gap-1.5">
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab text-canvas-muted/60 opacity-0 transition group-hover:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          <Icon name="drag" size={14} />
        </button>
        <div className="min-w-0 flex-1">
          {editing ? (
            <input
              autoFocus
              defaultValue={scene.title}
              onClick={(e) => e.stopPropagation()}
              onBlur={(e) => {
                renameScene(scene.id, e.target.value)
                setEditing(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  renameScene(scene.id, (e.target as HTMLInputElement).value)
                  setEditing(false)
                }
              }}
              className="w-full rounded border border-canvas-border bg-canvas-bg px-1.5 py-0.5 text-xs outline-none"
            />
          ) : (
            <div
              className="truncate text-xs font-medium"
              onDoubleClick={() => setEditing(true)}
            >
              {scene.title || `Scene ${index + 1}`}
            </div>
          )}
          <div className="mt-0.5 text-[10px] text-canvas-muted">
            {panelCount} Panel{panelCount === 1 ? '' : 's'}
          </div>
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
        <Menu open={menuOpen} onClose={() => setMenuOpen(false)} className="right-1 top-8">
          <MenuItem icon="pencil" onClick={() => { setMenuOpen(false); setEditing(true) }}>
            Rename
          </MenuItem>
          {canDelete && (
            <MenuItem
              icon="trash"
              danger
              onClick={() => {
                setMenuOpen(false)
                deleteScene(scene.id)
              }}
            >
              Delete Scene
            </MenuItem>
          )}
        </Menu>
      </div>
    </div>
  )
}
