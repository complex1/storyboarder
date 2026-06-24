import type { ExportOptions, Panel, Scene } from '@shared/types'
import { getProjectBundle } from '../db/projects'

export interface SelectedPanel {
  panel: Panel
  scene: Scene
  globalIndex: number
}

export interface SelectionResult {
  projectTitle: string
  panels: SelectedPanel[]
}

export function selectPanels(options: ExportOptions): SelectionResult {
  const bundle = getProjectBundle(options.projectId)
  if (!bundle) return { projectTitle: 'Storyboard', panels: [] }

  const sceneById = new Map(bundle.scenes.map((s) => [s.id, s]))
  const sceneOrder = new Map(bundle.scenes.map((s) => [s.id, s.order]))

  // Global ordering: by scene order, then panel order.
  const ordered = bundle.panels.slice().sort((a, b) => {
    const sa = sceneOrder.get(a.sceneId) ?? 0
    const sb = sceneOrder.get(b.sceneId) ?? 0
    if (sa !== sb) return sa - sb
    return a.order - b.order
  })

  let filtered = ordered
  if (options.range === 'scene' && options.sceneId) {
    filtered = ordered.filter((p) => p.sceneId === options.sceneId)
  } else if (options.range === 'selected' && options.panelIds?.length) {
    const set = new Set(options.panelIds)
    filtered = ordered.filter((p) => set.has(p.id))
  }

  return {
    projectTitle: bundle.project.title,
    panels: filtered.map((panel, i) => ({
      panel,
      scene: sceneById.get(panel.sceneId)!,
      globalIndex: i
    }))
  }
}
