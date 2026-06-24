import { useEffect, useMemo, useRef, useState, type JSX } from 'react'
import * as htmlToImage from 'html-to-image'
import type { ExportFormat, ExportRange, Panel } from '@shared/types'
import { aspectRatioValue, labelFor, SHOT_TYPES } from '@shared/constants'
import { useStore } from '../../store/useStore'
import { Icon, type IconName } from '../ui/Icon'
import { Button, Modal, Select } from '../ui/primitives'
import { orderedPanels } from '../../lib/selectors'

const FORMATS: { id: ExportFormat; label: string; icon: IconName; hint: string }[] = [
  { id: 'png', label: 'PNG', icon: 'image', hint: 'Image' },
  { id: 'pdf', label: 'PDF', icon: 'export', hint: 'Document' },
  { id: 'json', label: 'JSON', icon: 'save', hint: 'Project File' },
  { id: 'zip', label: 'ZIP', icon: 'templates', hint: 'With Images' }
]

export function ExportDialog(): JSX.Element {
  const bundle = useStore((s) => s.bundle)!
  const exportOpen = useStore((s) => s.exportOpen)
  const closeExport = useStore((s) => s.closeExport)
  const runExport = useStore((s) => s.runExport)
  const selectedSceneId = useStore((s) => s.selectedSceneId)
  const selectedPanelId = useStore((s) => s.selectedPanelId)

  const [format, setFormat] = useState<ExportFormat>('pdf')
  const [range, setRange] = useState<ExportRange>('all')
  const [includeNotes, setIncludeNotes] = useState(true)
  const [includeSceneTitles, setIncludeSceneTitles] = useState(true)
  const [includeDurations, setIncludeDurations] = useState(false)
  const [panelsPerPage, setPanelsPerPage] = useState<2 | 4 | 6>(2)
  const [highQuality, setHighQuality] = useState(true)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [images, setImages] = useState<Record<string, string | null>>({})

  const gridRef = useRef<HTMLDivElement>(null)

  const aspect = aspectRatioValue(
    bundle.project.aspectRatio,
    bundle.project.customWidth,
    bundle.project.customHeight
  )
  const scenesById = useMemo(() => new Map(bundle.scenes.map((s) => [s.id, s])), [bundle.scenes])

  const selectedPanels: Panel[] = useMemo(() => {
    const all = orderedPanels(bundle)
    if (range === 'scene' && selectedSceneId) return all.filter((p) => p.sceneId === selectedSceneId)
    if (range === 'selected' && selectedPanelId) return all.filter((p) => p.id === selectedPanelId)
    return all
  }, [bundle, range, selectedSceneId, selectedPanelId])

  // Prefetch image data URLs for the PNG grid preview/capture.
  useEffect(() => {
    if (!exportOpen) return
    let active = true
    ;(async () => {
      const entries = await Promise.all(
        selectedPanels.map(async (p) => {
          const key = p.id
          const src = await window.api.images.load(p.imagePath ?? p.thumbnailPath)
          return [key, src] as const
        })
      )
      if (active) setImages(Object.fromEntries(entries))
    })()
    return () => {
      active = false
    }
  }, [exportOpen, selectedPanels])

  const doExport = async (): Promise<void> => {
    setBusy(true)
    setResult(null)
    let gridImage: string | null = null
    if (format === 'png' && gridRef.current) {
      gridImage = await htmlToImage.toPng(gridRef.current, {
        pixelRatio: highQuality ? 2 : 1,
        backgroundColor: '#ffffff'
      })
    }
    const res = await runExport({
      format,
      range,
      sceneId: selectedSceneId,
      panelIds: range === 'selected' && selectedPanelId ? [selectedPanelId] : undefined,
      includeNotes,
      includeSceneTitles,
      includeDurations,
      panelsPerPage,
      highQuality,
      gridImage
    })
    setBusy(false)
    if (res.ok) setResult(`Exported to ${res.filePath}`)
    else if (!res.canceled) setResult(res.error || 'Export failed')
  }

  const cols = selectedPanels.length >= 9 ? 3 : selectedPanels.length >= 4 ? 2 : 1

  return (
    <Modal open={exportOpen} onClose={closeExport} title="Export Project" width="max-w-md">
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-canvas-muted">
            Select Range
          </p>
          <div className="flex gap-2">
            {(
              [
                { id: 'all', label: 'All Panels' },
                { id: 'scene', label: 'Current Scene' },
                { id: 'selected', label: 'Selected Panel' }
              ] as { id: ExportRange; label: string }[]
            ).map((r) => (
              <button
                key={r.id}
                onClick={() => setRange(r.id)}
                className={`flex-1 rounded-md border px-2 py-1.5 text-xs font-medium transition ${
                  range === r.id
                    ? 'border-canvas-accent bg-canvas-accent/10'
                    : 'border-canvas-border hover:bg-canvas-surface-2'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-canvas-muted">{selectedPanels.length} panel(s) selected</p>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-canvas-muted">
            Export Format
          </p>
          <div className="grid grid-cols-4 gap-2">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFormat(f.id)}
                className={`flex flex-col items-center gap-1 rounded-lg border p-2.5 text-center transition ${
                  format === f.id
                    ? 'border-canvas-accent bg-canvas-accent/10'
                    : 'border-canvas-border hover:bg-canvas-surface-2'
                }`}
              >
                <Icon name={f.icon} size={20} />
                <span className="text-xs font-semibold">{f.label}</span>
                <span className="text-[10px] text-canvas-muted">{f.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-canvas-muted">Options</p>
          <div className="space-y-2">
            <Check label="Include Notes" checked={includeNotes} onChange={setIncludeNotes} />
            <Check
              label="Include Scene Titles"
              checked={includeSceneTitles}
              onChange={setIncludeSceneTitles}
            />
            <Check label="Include Durations" checked={includeDurations} onChange={setIncludeDurations} />

            {format === 'pdf' && (
              <div className="flex items-center justify-between pt-1">
                <span className="text-sm text-canvas-text">Panels per page</span>
                <Select
                  value={String(panelsPerPage)}
                  onChange={(v) => setPanelsPerPage(Number(v) as 2 | 4 | 6)}
                  options={[
                    { value: '2', label: '2 per page' },
                    { value: '4', label: '4 per page' },
                    { value: '6', label: '6 per page' }
                  ]}
                  className="w-36"
                />
              </div>
            )}
            {(format === 'png' || format === 'zip') && (
              <Check label="High Quality" checked={highQuality} onChange={setHighQuality} />
            )}
          </div>
        </div>

        {result && (
          <div className="rounded-md border border-canvas-border bg-canvas-surface-2 px-3 py-2 text-xs text-canvas-muted">
            {result}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={closeExport}>
            Cancel
          </Button>
          <Button variant="primary" onClick={doExport} disabled={busy || selectedPanels.length === 0}>
            <Icon name="export" size={16} /> {busy ? 'Exporting...' : 'Export'}
          </Button>
        </div>
      </div>

      {/* Offscreen grid used to rasterize PNG exports */}
      <div className="pointer-events-none fixed -left-[9999px] top-0">
        <div ref={gridRef} style={{ width: 1200, background: '#ffffff', padding: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', marginBottom: 16 }}>
            {bundle.project.title}
          </h1>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${cols}, 1fr)`,
              gap: 16
            }}
          >
            {selectedPanels.map((panel, i) => (
              <div
                key={panel.id}
                style={{ border: '1px solid #d1d5db', borderRadius: 6, overflow: 'hidden' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#111827',
                    borderBottom: '1px solid #e5e7eb'
                  }}
                >
                  <span>Panel {String(i + 1).padStart(2, '0')}</span>
                  {includeSceneTitles && (
                    <span style={{ color: '#6b7280', fontWeight: 400 }}>
                      {scenesById.get(panel.sceneId)?.title}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    aspectRatio: String(aspect),
                    background: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {images[panel.id] ? (
                    <img
                      src={images[panel.id] as string}
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  ) : (
                    <span style={{ color: '#9ca3af', fontSize: 12 }}>No sketch</span>
                  )}
                </div>
                <div style={{ padding: '8px 10px', fontSize: 11, color: '#374151' }}>
                  <div style={{ color: '#6b7280', marginBottom: 4 }}>
                    {labelFor(SHOT_TYPES, panel.shotType)}
                    {includeDurations ? ` - ${panel.duration}s` : ''}
                  </div>
                  {includeNotes && panel.action && <div>{panel.action}</div>}
                  {includeNotes && panel.dialogue && (
                    <div style={{ marginTop: 2, fontStyle: 'italic' }}>"{panel.dialogue}"</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}

function Check({
  label,
  checked,
  onChange
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}): JSX.Element {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-canvas-text">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-canvas-accent"
      />
      {label}
    </label>
  )
}
