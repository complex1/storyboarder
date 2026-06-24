import { useMemo, useState, type JSX } from 'react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable'
import { aspectRatioValue } from '@shared/constants'
import { useStore } from '../../store/useStore'
import { Icon } from '../ui/Icon'
import { Button, IconButton, Select, TextInput } from '../ui/primitives'
import { orderedScenes, panelsForScene } from '../../lib/selectors'
import { PanelCard } from './PanelCard'

const COLUMN_OPTIONS = [
  { value: '2', label: 'Grid: 2 Columns' },
  { value: '3', label: 'Grid: 3 Columns' },
  { value: '4', label: 'Grid: 4 Columns' }
]

export function PanelGrid(): JSX.Element {
  const bundle = useStore((s) => s.bundle)!
  const selectedSceneId = useStore((s) => s.selectedSceneId)
  const addScene = useStore((s) => s.addScene)
  const addPanel = useStore((s) => s.addPanel)
  const reorderPanels = useStore((s) => s.reorderPanels)
  const setGridColumns = useStore((s) => s.setGridColumns)

  const [search, setSearch] = useState('')
  const [detailed, setDetailed] = useState(false)

  const scenes = orderedScenes(bundle)
  const activeScene = scenes.find((s) => s.id === selectedSceneId) ?? scenes[0]
  const cols = bundle.project.settings.gridColumns
  const aspect = aspectRatioValue(
    bundle.project.aspectRatio,
    bundle.project.customWidth,
    bundle.project.customHeight
  )

  const panels = useMemo(() => {
    if (!activeScene) return []
    const list = panelsForScene(bundle, activeScene.id)
    const q = search.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.action.toLowerCase().includes(q) ||
        p.dialogue.toLowerCase().includes(q)
    )
  }, [bundle, activeScene, search])

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const onDragEnd = (e: DragEndEvent): void => {
    const { active, over } = e
    if (!over || active.id === over.id || !activeScene) return
    const ids = panelsForScene(bundle, activeScene.id).map((p) => p.id)
    const next = arrayMove(ids, ids.indexOf(active.id as string), ids.indexOf(over.id as string))
    reorderPanels(activeScene.id, next)
  }

  const gridColsClass: Record<number, string> = {
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4'
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-2 border-b border-canvas-border bg-canvas-surface px-4 py-2.5">
        <Button variant="outline" onClick={addScene}>
          <Icon name="plus" size={15} /> Add Scene
        </Button>
        <Button variant="outline" onClick={() => activeScene && addPanel(activeScene.id)}>
          <Icon name="plus" size={15} /> Add Panel
        </Button>

        <div className="ml-2">
          <Select
            value={String(cols)}
            onChange={(v) => setGridColumns(Number(v))}
            options={COLUMN_OPTIONS}
            className="w-40"
          />
        </div>

        <div className="relative ml-2">
          <Icon
            name="search"
            size={15}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-canvas-muted"
          />
          <TextInput
            placeholder="Search panels..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-52 pl-8"
          />
        </div>

        <div className="ml-auto flex items-center gap-1">
          <IconButton
            icon="list"
            label="Detailed view"
            active={detailed}
            onClick={() => setDetailed((v) => !v)}
            size={16}
          />
          <div className="flex items-center rounded-md border border-canvas-border">
            <IconButton
              icon="chevron-left"
              label="Fewer columns"
              size={14}
              onClick={() => setGridColumns(Math.max(2, cols - 1))}
            />
            <span className="px-1 text-xs text-canvas-muted">{cols}</span>
            <IconButton
              icon="chevron-right"
              label="More columns"
              size={14}
              onClick={() => setGridColumns(Math.min(4, cols + 1))}
            />
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeScene && (
          <div className="mb-3 flex items-baseline gap-2">
            <h3 className="text-sm font-semibold">{activeScene.title}</h3>
            <span className="text-xs text-canvas-muted">{panels.length} panels</span>
          </div>
        )}

        {panels.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-canvas-border py-16 text-center">
            <Icon name="grid" size={36} className="text-canvas-muted/50" />
            <p className="mt-3 text-sm font-medium">
              {search ? 'No panels match your search' : 'No panels in this scene yet'}
            </p>
            {!search && activeScene && (
              <Button variant="primary" className="mt-4" onClick={() => addPanel(activeScene.id)}>
                <Icon name="plus" size={16} /> Add Panel
              </Button>
            )}
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={panels.map((p) => p.id)} strategy={rectSortingStrategy}>
              <div className={`grid gap-4 ${gridColsClass[cols] ?? 'grid-cols-3'}`}>
                {panels.map((panel) => (
                  <PanelCard
                    key={panel.id}
                    panel={panel}
                    number={panel.order + 1}
                    aspect={aspect}
                    detailed={detailed}
                  />
                ))}
                {activeScene && (
                  <button
                    onClick={() => addPanel(activeScene.id)}
                    className="flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-canvas-border text-canvas-muted transition hover:border-canvas-accent/60 hover:text-canvas-text"
                  >
                    <Icon name="plus" size={24} />
                    <span className="text-xs">Add Panel</span>
                  </button>
                )}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  )
}
