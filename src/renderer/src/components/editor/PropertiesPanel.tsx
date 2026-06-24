import { useState, type JSX } from 'react'
import {
  CAMERA_ANGLES,
  CAMERA_MOVEMENTS,
  SHOT_TYPES,
  TRANSITIONS
} from '@shared/constants'
import type { Panel } from '@shared/types'
import { useStore } from '../../store/useStore'
import { Icon } from '../ui/Icon'
import { Field, IconButton, Select, TextArea, TextInput } from '../ui/primitives'
import { globalPanelNumber, orderedPanels } from '../../lib/selectors'

export function PropertiesPanel(): JSX.Element {
  const bundle = useStore((s) => s.bundle)!
  const selectedPanelId = useStore((s) => s.selectedPanelId)
  const selectPanel = useStore((s) => s.selectPanel)
  const updatePanelField = useStore((s) => s.updatePanelField)
  const setEditorView = useStore((s) => s.setEditorView)
  const [showMore, setShowMore] = useState(false)

  const panel = bundle.panels.find((p) => p.id === selectedPanelId) ?? null
  const all = orderedPanels(bundle)
  const idx = panel ? all.findIndex((p) => p.id === panel.id) : -1

  if (!panel) {
    return (
      <aside className="flex w-72 shrink-0 flex-col items-center justify-center border-l border-canvas-border bg-canvas-surface p-6 text-center text-sm text-canvas-muted">
        <Icon name="select" size={28} className="mb-2 opacity-50" />
        Select a panel to edit its details.
      </aside>
    )
  }

  const set = (patch: Partial<Panel>): void => updatePanelField(panel.id, patch)

  return (
    <aside className="flex w-72 shrink-0 flex-col border-l border-canvas-border bg-canvas-surface">
      <div className="flex items-center justify-between border-b border-canvas-border px-4 py-3">
        <span className="text-sm font-semibold">Panel Details</span>
      </div>

      <div className="flex items-center justify-between border-b border-canvas-border px-4 py-2">
        <span className="text-xs font-medium text-canvas-muted">
          Panel {String(globalPanelNumber(bundle, panel.id)).padStart(2, '0')}
        </span>
        <div className="flex items-center gap-1">
          <IconButton
            icon="chevron-left"
            label="Previous panel"
            size={15}
            disabled={idx <= 0}
            onClick={() => idx > 0 && selectPanel(all[idx - 1].id)}
          />
          <IconButton
            icon="chevron-right"
            label="Next panel"
            size={15}
            disabled={idx >= all.length - 1}
            onClick={() => idx < all.length - 1 && selectPanel(all[idx + 1].id)}
          />
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        <button
          onClick={() => setEditorView('draw')}
          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-canvas-border py-2 text-xs font-medium transition hover:bg-canvas-surface-2"
        >
          <Icon name="pencil" size={15} /> Open Drawing Canvas
        </button>

        <Field label="Shot Title">
          <TextInput
            value={panel.title}
            placeholder="e.g. Girl enters classroom"
            onChange={(e) => set({ title: e.target.value })}
          />
        </Field>

        <Field label="Shot Type">
          <Select value={panel.shotType} onChange={(v) => set({ shotType: v })} options={SHOT_TYPES} />
        </Field>

        <Field label="Camera Angle">
          <Select
            value={panel.cameraAngle}
            onChange={(v) => set({ cameraAngle: v })}
            options={CAMERA_ANGLES}
          />
        </Field>

        <Field label="Duration (sec)">
          <TextInput
            type="number"
            min={0}
            value={panel.duration}
            onChange={(e) => set({ duration: Math.max(0, Number(e.target.value)) })}
          />
        </Field>

        <Field label="Action">
          <TextArea
            rows={3}
            value={panel.action}
            placeholder="Describe what happens..."
            onChange={(e) => set({ action: e.target.value })}
          />
        </Field>

        <Field label="Dialogue">
          <TextArea
            rows={2}
            value={panel.dialogue}
            placeholder="Write dialogue here..."
            onChange={(e) => set({ dialogue: e.target.value })}
          />
        </Field>

        <button
          onClick={() => setShowMore((v) => !v)}
          className="flex items-center gap-1 text-xs font-medium text-canvas-accent"
        >
          {showMore ? 'Less Notes' : 'More Notes'}
          <Icon name="chevron-down" size={14} className={showMore ? 'rotate-180' : ''} />
        </button>

        {showMore && (
          <div className="space-y-3 border-t border-canvas-border pt-3">
            <Field label="Camera Movement">
              <Select
                value={panel.cameraMovement}
                onChange={(v) => set({ cameraMovement: v })}
                options={CAMERA_MOVEMENTS}
              />
            </Field>
            <Field label="Transition">
              <Select
                value={panel.transition}
                onChange={(v) => set({ transition: v as Panel['transition'] })}
                options={TRANSITIONS}
              />
            </Field>
            <Field label="Background Notes">
              <TextArea
                rows={2}
                value={panel.backgroundNotes}
                placeholder="Location, lighting..."
                onChange={(e) => set({ backgroundNotes: e.target.value })}
              />
            </Field>
            <Field label="Character Notes">
              <TextArea
                rows={2}
                value={panel.characterNotes}
                placeholder="Expressions, positioning..."
                onChange={(e) => set({ characterNotes: e.target.value })}
              />
            </Field>
            <Field label="Sound / Music Notes">
              <TextArea
                rows={2}
                value={panel.soundNotes}
                placeholder="Music, SFX, ambience..."
                onChange={(e) => set({ soundNotes: e.target.value })}
              />
            </Field>
          </div>
        )}
      </div>
    </aside>
  )
}
