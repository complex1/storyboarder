import { useCallback, useEffect, useRef, useState, type JSX } from 'react'
import { aspectRatioValue, CAMERA_ANGLES, labelFor, SHOT_TYPES } from '@shared/constants'
import { useStore } from '../../store/useStore'
import { Icon } from '../ui/Icon'
import { IconButton } from '../ui/primitives'
import { mediaUrl } from '../../lib/format'
import { orderedPanels } from '../../lib/selectors'

export function PreviewMode(): JSX.Element {
  const bundle = useStore((s) => s.bundle)!
  const closePreview = useStore((s) => s.closePreview)
  const selectedPanelId = useStore((s) => s.selectedPanelId)
  const imageVersion = useStore((s) => s.imageVersion)

  const panels = orderedPanels(bundle)
  const scenesById = new Map(bundle.scenes.map((s) => [s.id, s]))
  const startIdx = Math.max(0, panels.findIndex((p) => p.id === selectedPanelId))

  const [index, setIndex] = useState(startIdx)
  const [playing, setPlaying] = useState(false)
  const [showNotes, setShowNotes] = useState(true)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const aspect = aspectRatioValue(
    bundle.project.aspectRatio,
    bundle.project.customWidth,
    bundle.project.customHeight
  )

  const panel = panels[index]

  const next = useCallback(() => setIndex((i) => Math.min(panels.length - 1, i + 1)), [panels.length])
  const prev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), [])

  // Auto-play by duration.
  useEffect(() => {
    if (!playing || !panel) return
    if (index >= panels.length - 1) {
      setPlaying(false)
      return
    }
    timer.current = setTimeout(() => setIndex((i) => i + 1), Math.max(400, panel.duration * 1000))
    return () => clearTimeout(timer.current)
  }, [playing, index, panel, panels.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') closePreview()
      else if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === ' ') {
        e.preventDefault()
        setPlaying((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, closePreview])

  if (!panel) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 text-white">
        <div className="text-center">
          <p>No panels to preview.</p>
          <button className="mt-3 rounded-md border border-white/30 px-3 py-1.5 text-sm" onClick={closePreview}>
            Close
          </button>
        </div>
      </div>
    )
  }

  const thumb = mediaUrl(
    panel.imagePath ?? panel.thumbnailPath,
    imageVersion[panel.id] ? String(imageVersion[panel.id]) : panel.updatedAt
  )
  const scene = scenesById.get(panel.sceneId)

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white">
      <div className="flex items-center justify-between px-5 py-3">
        <div className="text-sm font-medium">
          {bundle.project.title}
          {scene ? <span className="ml-2 text-white/50">- {scene.title}</span> : null}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNotes((v) => !v)}
            className="rounded-md border border-white/20 px-2.5 py-1 text-xs transition hover:bg-white/10"
          >
            {showNotes ? 'Hide Notes' : 'Show Notes'}
          </button>
          <button
            onClick={closePreview}
            className="rounded-md border border-white/20 p-1.5 transition hover:bg-white/10"
            title="Close (Esc)"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center gap-6 px-8 pb-2">
        <button
          onClick={prev}
          disabled={index === 0}
          className="rounded-full border border-white/20 p-3 transition hover:bg-white/10 disabled:opacity-20"
        >
          <Icon name="chevron-left" size={22} />
        </button>

        <div className="flex min-h-0 flex-1 items-center justify-center gap-6">
          <div
            className="flex max-h-full items-center justify-center overflow-hidden rounded-lg bg-white"
            style={{ aspectRatio: String(aspect), maxWidth: showNotes ? '64%' : '88%', width: '100%' }}
          >
            {thumb ? (
              <img src={thumb} alt="" className="h-full w-full object-contain" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-gray-300">
                <Icon name="image" size={48} />
              </div>
            )}
          </div>

          {showNotes && (
            <div className="max-h-full w-72 shrink-0 overflow-y-auto text-sm">
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-base font-semibold">
                  Panel {String(index + 1).padStart(2, '0')} / {panels.length}
                </span>
                <span className="text-white/60">{panel.duration} sec</span>
              </div>
              {panel.title && <p className="mb-2 font-medium">{panel.title}</p>}
              <NoteBlock label="Action" value={panel.action} />
              <NoteBlock label="Dialogue" value={panel.dialogue} />
              <div className="mt-3 space-y-1 border-t border-white/15 pt-3 text-xs text-white/70">
                <div>Shot Type: {labelFor(SHOT_TYPES, panel.shotType)}</div>
                <div>Camera Angle: {labelFor(CAMERA_ANGLES, panel.cameraAngle)}</div>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={next}
          disabled={index === panels.length - 1}
          className="rounded-full border border-white/20 p-3 transition hover:bg-white/10 disabled:opacity-20"
        >
          <Icon name="chevron-right" size={22} />
        </button>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 px-8 py-4">
        <IconButton
          icon={playing ? 'pause' : 'play'}
          label={playing ? 'Pause' : 'Play'}
          onClick={() => setPlaying((p) => !p)}
          className="!text-white hover:!bg-white/10"
        />
        <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-canvas-accent transition-all"
            style={{ width: `${((index + 1) / panels.length) * 100}%` }}
          />
        </div>
        <span className="text-xs text-white/60">
          {index + 1} / {panels.length}
        </span>
      </div>
    </div>
  )
}

function NoteBlock({ label, value }: { label: string; value: string }): JSX.Element | null {
  if (!value) return null
  return (
    <div className="mb-2">
      <div className="text-[11px] uppercase tracking-wide text-white/40">{label}</div>
      <p className="whitespace-pre-wrap text-sm text-white/90">{value}</p>
    </div>
  )
}
