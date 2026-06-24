import { type JSX } from 'react'
import { aspectRatioValue, labelFor, SHOT_TYPES } from '@shared/constants'
import { useStore } from '../../store/useStore'
import { Icon } from '../ui/Icon'
import { mediaUrl, formatDuration } from '../../lib/format'
import { orderedScenes, panelsForScene, totalDuration } from '../../lib/selectors'

export function TimelineView(): JSX.Element {
  const bundle = useStore((s) => s.bundle)!
  const selectPanel = useStore((s) => s.selectPanel)
  const selectScene = useStore((s) => s.selectScene)
  const setEditorView = useStore((s) => s.setEditorView)
  const openPreview = useStore((s) => s.openPreview)
  const imageVersion = useStore((s) => s.imageVersion)

  const scenes = orderedScenes(bundle)
  const aspect = aspectRatioValue(
    bundle.project.aspectRatio,
    bundle.project.customWidth,
    bundle.project.customHeight
  )
  const total = totalDuration(bundle)

  const openPanel = (panelId: string, sceneId: string): void => {
    selectScene(sceneId)
    selectPanel(panelId)
    setEditorView('grid')
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-canvas-border bg-canvas-surface px-4 py-2.5">
        <span className="text-sm font-semibold">Timeline</span>
        <button
          onClick={openPreview}
          className="flex items-center gap-1.5 rounded-md border border-canvas-border px-2.5 py-1 text-xs transition hover:bg-canvas-surface-2"
        >
          <Icon name="play" size={13} /> Play
        </button>
        <span className="ml-auto text-xs text-canvas-muted">
          Total runtime: {formatDuration(total)} ({total}s)
        </span>
      </div>

      <div className="flex-1 overflow-auto p-5">
        <div className="flex flex-col gap-6">
          {scenes.map((scene) => {
            const panels = panelsForScene(bundle, scene.id)
            const sceneDur = panels.reduce((a, p) => a + p.duration, 0)
            return (
              <div key={scene.id}>
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-canvas-accent" />
                  <span className="text-sm font-medium">{scene.title}</span>
                  <span className="text-xs text-canvas-muted">
                    {panels.length} panels - {sceneDur}s
                  </span>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {panels.length === 0 && (
                    <div className="text-xs text-canvas-muted">No panels</div>
                  )}
                  {panels.map((panel, i) => {
                    const thumb = mediaUrl(
                      panel.thumbnailPath,
                      imageVersion[panel.id] ? String(imageVersion[panel.id]) : panel.updatedAt
                    )
                    return (
                      <button
                        key={panel.id}
                        onClick={() => openPanel(panel.id, scene.id)}
                        className="group relative shrink-0"
                        style={{ width: 150 }}
                      >
                        <div
                          className="flex items-center justify-center overflow-hidden rounded-md border border-canvas-border bg-white transition group-hover:border-canvas-accent"
                          style={{ aspectRatio: String(aspect) }}
                        >
                          {thumb ? (
                            <img src={thumb} alt="" className="h-full w-full object-contain" />
                          ) : (
                            <Icon name="image" size={22} className="text-canvas-muted/40" />
                          )}
                        </div>
                        <div className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          {i + 1}
                        </div>
                        <div className="absolute bottom-1 right-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          {panel.duration}s
                        </div>
                        <div className="mt-1 truncate text-left text-[11px] text-canvas-muted">
                          {labelFor(SHOT_TYPES, panel.shotType)}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
