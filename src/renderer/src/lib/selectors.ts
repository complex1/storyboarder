import type { Panel, ProjectBundle, Scene } from '@shared/types'

export function orderedScenes(bundle: ProjectBundle): Scene[] {
  return bundle.scenes.slice().sort((a, b) => a.order - b.order)
}

export function panelsForScene(bundle: ProjectBundle, sceneId: string): Panel[] {
  return bundle.panels
    .filter((p) => p.sceneId === sceneId)
    .sort((a, b) => a.order - b.order)
}

/** All panels in global order: scene order, then panel order. */
export function orderedPanels(bundle: ProjectBundle): Panel[] {
  const sceneOrder = new Map(bundle.scenes.map((s) => [s.id, s.order]))
  return bundle.panels.slice().sort((a, b) => {
    const sa = sceneOrder.get(a.sceneId) ?? 0
    const sb = sceneOrder.get(b.sceneId) ?? 0
    if (sa !== sb) return sa - sb
    return a.order - b.order
  })
}

export function globalPanelNumber(bundle: ProjectBundle, panelId: string): number {
  return orderedPanels(bundle).findIndex((p) => p.id === panelId) + 1
}

export function totalDuration(bundle: ProjectBundle): number {
  return bundle.panels.reduce((sum, p) => sum + (p.duration || 0), 0)
}
