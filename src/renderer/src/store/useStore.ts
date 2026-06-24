import { create } from 'zustand'
import type {
  CreateProjectInput,
  ExportOptions,
  Panel,
  ProjectBundle,
  ProjectSummary,
  Scene,
  StorageInfo,
  ThemeMode
} from '@shared/types'

type View = 'dashboard' | 'editor'
type EditorView = 'grid' | 'draw' | 'timeline'
type SaveStatus = 'saved' | 'saving' | 'unsaved'

interface StoreState {
  view: View
  editorView: EditorView
  theme: ThemeMode
  loading: boolean

  projects: ProjectSummary[]
  storage: StorageInfo | null

  bundle: ProjectBundle | null
  selectedSceneId: string | null
  selectedPanelId: string | null
  saveStatus: SaveStatus
  /** Bumped whenever a panel image is re-saved, to bust media:// cache. */
  imageVersion: Record<string, number>

  previewOpen: boolean
  exportOpen: boolean

  init: () => Promise<void>
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void

  refreshDashboard: () => Promise<void>
  createProject: (input: CreateProjectInput) => Promise<void>
  importProject: () => Promise<void>
  openProject: (id: string) => Promise<void>
  duplicateProject: (id: string) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  closeEditor: () => Promise<void>

  setEditorView: (v: EditorView) => void
  setGridColumns: (cols: number) => void
  setShowNotes: (show: boolean) => void
  renameProject: (title: string) => void

  addScene: () => Promise<void>
  renameScene: (id: string, title: string) => Promise<void>
  deleteScene: (id: string) => Promise<void>
  toggleSceneCollapsed: (id: string) => Promise<void>
  reorderScenes: (orderedIds: string[]) => Promise<void>
  selectScene: (id: string) => void

  addPanel: (sceneId?: string, afterPanelId?: string | null) => Promise<void>
  duplicatePanel: (id: string) => Promise<void>
  deletePanel: (id: string) => Promise<void>
  clearPanel: (id: string) => Promise<void>
  reorderPanels: (sceneId: string, orderedIds: string[]) => Promise<void>
  movePanel: (panelId: string, toSceneId: string, toIndex: number) => Promise<void>
  selectPanel: (id: string | null) => void
  updatePanelField: (id: string, patch: Partial<Panel>) => void
  savePanelImage: (id: string, imageDataUrl: string, thumbDataUrl: string) => Promise<void>

  openPreview: () => void
  closePreview: () => void
  openExport: () => void
  closeExport: () => void
  runExport: (options: Omit<ExportOptions, 'projectId'>) => Promise<{ ok: boolean; filePath?: string; error?: string; canceled?: boolean }>
}

const debounceTimers = new Map<string, ReturnType<typeof setTimeout>>()

function applyTheme(theme: ThemeMode): void {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

function sortByOrder<T extends { order: number }>(items: T[]): T[] {
  return items.slice().sort((a, b) => a.order - b.order)
}

export const useStore = create<StoreState>((set, get) => ({
  view: 'dashboard',
  editorView: 'grid',
  theme: (localStorage.getItem('theme') as ThemeMode) || 'dark',
  loading: true,

  projects: [],
  storage: null,

  bundle: null,
  selectedSceneId: null,
  selectedPanelId: null,
  saveStatus: 'saved',
  imageVersion: {},

  previewOpen: false,
  exportOpen: false,

  init: async () => {
    applyTheme(get().theme)
    await get().refreshDashboard()
    set({ loading: false })
  },

  setTheme: (theme) => {
    localStorage.setItem('theme', theme)
    applyTheme(theme)
    set({ theme })
    const bundle = get().bundle
    if (bundle) {
      window.api.projects.update(bundle.project.id, {
        settings: { ...bundle.project.settings, theme }
      } as never)
    }
  },
  toggleTheme: () => get().setTheme(get().theme === 'dark' ? 'light' : 'dark'),

  refreshDashboard: async () => {
    const [projects, storage] = await Promise.all([
      window.api.projects.list(),
      window.api.storage.info()
    ])
    set({ projects, storage })
  },

  createProject: async (input) => {
    const bundle = await window.api.projects.create(input)
    const firstScene = sortByOrder(bundle.scenes)[0] ?? null
    const firstPanel = sortByOrder(bundle.panels)[0] ?? null
    if (input.theme) get().setTheme(input.theme)
    set({
      bundle,
      view: 'editor',
      editorView: 'grid',
      selectedSceneId: firstScene?.id ?? null,
      selectedPanelId: firstPanel?.id ?? null,
      saveStatus: 'saved'
    })
  },

  importProject: async () => {
    const bundle = await window.api.projects.importJson()
    if (!bundle) return
    await get().refreshDashboard()
    const firstScene = sortByOrder(bundle.scenes)[0] ?? null
    set({
      bundle,
      view: 'editor',
      editorView: 'grid',
      selectedSceneId: firstScene?.id ?? null,
      selectedPanelId: sortByOrder(bundle.panels)[0]?.id ?? null,
      saveStatus: 'saved'
    })
  },

  openProject: async (id) => {
    const bundle = await window.api.projects.get(id)
    if (!bundle) return
    const firstScene = sortByOrder(bundle.scenes)[0] ?? null
    if (bundle.project.settings.theme) {
      localStorage.setItem('theme', bundle.project.settings.theme)
      applyTheme(bundle.project.settings.theme)
    }
    set({
      bundle,
      view: 'editor',
      editorView: 'grid',
      theme: bundle.project.settings.theme,
      selectedSceneId: firstScene?.id ?? null,
      selectedPanelId: sortByOrder(bundle.panels)[0]?.id ?? null,
      saveStatus: 'saved'
    })
  },

  duplicateProject: async (id) => {
    await window.api.projects.duplicate(id)
    await get().refreshDashboard()
  },

  deleteProject: async (id) => {
    await window.api.projects.delete(id)
    await get().refreshDashboard()
  },

  closeEditor: async () => {
    set({ bundle: null, view: 'dashboard', previewOpen: false, exportOpen: false })
    await get().refreshDashboard()
  },

  setEditorView: (v) => set({ editorView: v }),

  setGridColumns: (cols) => {
    const bundle = get().bundle
    if (!bundle) return
    const settings = { ...bundle.project.settings, gridColumns: cols }
    set({ bundle: { ...bundle, project: { ...bundle.project, settings } } })
    window.api.projects.update(bundle.project.id, { settings } as never)
  },

  setShowNotes: (show) => {
    const bundle = get().bundle
    if (!bundle) return
    const settings = { ...bundle.project.settings, showNotes: show }
    set({ bundle: { ...bundle, project: { ...bundle.project, settings } } })
    window.api.projects.update(bundle.project.id, { settings } as never)
  },

  renameProject: (title) => {
    const bundle = get().bundle
    if (!bundle) return
    set({
      bundle: { ...bundle, project: { ...bundle.project, title } },
      saveStatus: 'saving'
    })
    const key = `project_title_${bundle.project.id}`
    const existing = debounceTimers.get(key)
    if (existing) clearTimeout(existing)
    debounceTimers.set(
      key,
      setTimeout(async () => {
        await window.api.projects.update(bundle.project.id, { title })
        set({ saveStatus: 'saved' })
      }, 600)
    )
  },

  addScene: async () => {
    const bundle = get().bundle
    if (!bundle) return
    const count = bundle.scenes.length + 1
    const scene = await window.api.scenes.create(bundle.project.id, `Scene ${count}`)
    set({
      bundle: { ...get().bundle!, scenes: [...get().bundle!.scenes, scene] },
      selectedSceneId: scene.id
    })
  },

  renameScene: async (id, title) => {
    const bundle = get().bundle
    if (!bundle) return
    set({
      bundle: {
        ...bundle,
        scenes: bundle.scenes.map((s) => (s.id === id ? { ...s, title } : s))
      }
    })
    const key = `scene_title_${id}`
    const existing = debounceTimers.get(key)
    if (existing) clearTimeout(existing)
    debounceTimers.set(
      key,
      setTimeout(() => window.api.scenes.update(id, { title }), 500)
    )
  },

  deleteScene: async (id) => {
    const bundle = get().bundle
    if (!bundle) return
    if (bundle.scenes.length <= 1) return
    await window.api.scenes.delete(id)
    const scenes = bundle.scenes.filter((s) => s.id !== id)
    const panels = bundle.panels.filter((p) => p.sceneId !== id)
    const nextScene = sortByOrder(scenes)[0] ?? null
    set({
      bundle: { ...bundle, scenes, panels },
      selectedSceneId: get().selectedSceneId === id ? nextScene?.id ?? null : get().selectedSceneId,
      selectedPanelId: panels.find((p) => p.id === get().selectedPanelId)?.id ?? null
    })
  },

  toggleSceneCollapsed: async (id) => {
    const bundle = get().bundle
    if (!bundle) return
    const scene = bundle.scenes.find((s) => s.id === id)
    if (!scene) return
    const collapsed = !scene.collapsed
    set({
      bundle: {
        ...bundle,
        scenes: bundle.scenes.map((s) => (s.id === id ? { ...s, collapsed } : s))
      }
    })
    window.api.scenes.update(id, { collapsed })
  },

  reorderScenes: async (orderedIds) => {
    const bundle = get().bundle
    if (!bundle) return
    const map = new Map(bundle.scenes.map((s) => [s.id, s]))
    const scenes = orderedIds.map((id, i) => ({ ...map.get(id)!, order: i }))
    set({ bundle: { ...bundle, scenes } })
    await window.api.scenes.reorder(bundle.project.id, orderedIds)
  },

  selectScene: (id) => set({ selectedSceneId: id }),

  addPanel: async (sceneId, afterPanelId) => {
    const bundle = get().bundle
    if (!bundle) return
    const targetScene = sceneId ?? get().selectedSceneId ?? sortByOrder(bundle.scenes)[0]?.id
    if (!targetScene) return
    const panel = await window.api.panels.create(targetScene, { afterPanelId })
    // Refetch to keep order indices consistent after insert-shift.
    const fresh = await window.api.projects.get(bundle.project.id)
    if (fresh) {
      set({
        bundle: fresh,
        selectedSceneId: targetScene,
        selectedPanelId: panel.id
      })
    }
  },

  duplicatePanel: async (id) => {
    const bundle = get().bundle
    if (!bundle) return
    const panel = await window.api.panels.duplicate(id)
    const fresh = await window.api.projects.get(bundle.project.id)
    if (fresh) set({ bundle: fresh, selectedPanelId: panel?.id ?? get().selectedPanelId })
  },

  deletePanel: async (id) => {
    const bundle = get().bundle
    if (!bundle) return
    await window.api.panels.delete(id)
    const panels = bundle.panels.filter((p) => p.id !== id)
    let selectedPanelId = get().selectedPanelId
    if (selectedPanelId === id) {
      selectedPanelId = sortByOrder(panels)[0]?.id ?? null
    }
    set({ bundle: { ...bundle, panels }, selectedPanelId })
  },

  clearPanel: async (id) => {
    const bundle = get().bundle
    if (!bundle) return
    const panel = bundle.panels.find((p) => p.id === id)
    if (panel) {
      window.api.images.delete(panel.imagePath, panel.thumbnailPath)
    }
    const patch: Partial<Panel> = {
      title: '',
      action: '',
      dialogue: '',
      backgroundNotes: '',
      characterNotes: '',
      soundNotes: '',
      imagePath: null,
      thumbnailPath: null,
      drawingJson: null
    }
    set({
      bundle: {
        ...bundle,
        panels: bundle.panels.map((p) => (p.id === id ? { ...p, ...patch } : p))
      }
    })
    await window.api.panels.update(id, patch)
  },

  reorderPanels: async (sceneId, orderedIds) => {
    const bundle = get().bundle
    if (!bundle) return
    const map = new Map(bundle.panels.map((p) => [p.id, p]))
    const reordered = orderedIds.map((id, i) => ({ ...map.get(id)!, order: i }))
    const others = bundle.panels.filter((p) => p.sceneId !== sceneId)
    set({ bundle: { ...bundle, panels: [...others, ...reordered] } })
    await window.api.panels.reorder(sceneId, orderedIds)
  },

  movePanel: async (panelId, toSceneId, toIndex) => {
    const bundle = get().bundle
    if (!bundle) return
    await window.api.panels.move(panelId, toSceneId, toIndex)
    const fresh = await window.api.projects.get(bundle.project.id)
    if (fresh) set({ bundle: fresh })
  },

  selectPanel: (id) => set({ selectedPanelId: id }),

  updatePanelField: (id, patch) => {
    const bundle = get().bundle
    if (!bundle) return
    set({
      bundle: {
        ...bundle,
        panels: bundle.panels.map((p) => (p.id === id ? { ...p, ...patch } : p))
      },
      saveStatus: 'unsaved'
    })
    const key = `panel_${id}`
    const existing = debounceTimers.get(key)
    if (existing) clearTimeout(existing)
    set({ saveStatus: 'saving' })
    debounceTimers.set(
      key,
      setTimeout(async () => {
        await window.api.panels.update(id, patch)
        set({ saveStatus: 'saved' })
      }, 700)
    )
  },

  savePanelImage: async (id, imageDataUrl, thumbDataUrl) => {
    const bundle = get().bundle
    if (!bundle) return
    set({ saveStatus: 'saving' })
    const saved = await window.api.images.savePanelImage(id, imageDataUrl, thumbDataUrl)
    const version = (get().imageVersion[id] ?? 0) + 1
    set({
      bundle: {
        ...get().bundle!,
        panels: get().bundle!.panels.map((p) =>
          p.id === id
            ? { ...p, imagePath: saved.imagePath, thumbnailPath: saved.thumbnailPath }
            : p
        )
      },
      imageVersion: { ...get().imageVersion, [id]: version },
      saveStatus: 'saved'
    })
  },

  openPreview: () => set({ previewOpen: true }),
  closePreview: () => set({ previewOpen: false }),
  openExport: () => set({ exportOpen: true }),
  closeExport: () => set({ exportOpen: false }),

  runExport: async (options) => {
    const bundle = get().bundle
    if (!bundle) return { ok: false, error: 'No project open' }
    return window.api.export.run({ ...options, projectId: bundle.project.id })
  }
}))

export type { View, EditorView, SaveStatus }
