export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:3' | 'custom'

export type ThemeMode = 'dark' | 'light'

export interface ProjectSettings {
  gridColumns: number
  theme: ThemeMode
  showNotes: boolean
}

export interface Project {
  id: string
  title: string
  description: string
  aspectRatio: AspectRatio
  customWidth: number | null
  customHeight: number | null
  settings: ProjectSettings
  createdAt: string
  updatedAt: string
}

/** Project plus aggregate info used on the dashboard. */
export interface ProjectSummary extends Project {
  panelCount: number
  sceneCount: number
  coverThumbnail: string | null
}

export interface Scene {
  id: string
  projectId: string
  title: string
  description: string
  order: number
  collapsed: boolean
  createdAt: string
  updatedAt: string
}

export type Transition = 'cut' | 'fade' | 'dissolve' | 'wipe' | 'match-cut' | 'smash-cut'

export interface Panel {
  id: string
  sceneId: string
  projectId: string
  order: number
  title: string
  imagePath: string | null
  thumbnailPath: string | null
  drawingJson: string | null
  action: string
  dialogue: string
  shotType: string
  cameraAngle: string
  cameraMovement: string
  duration: number
  backgroundNotes: string
  characterNotes: string
  soundNotes: string
  transition: Transition
  createdAt: string
  updatedAt: string
}

/** A fully hydrated project tree returned for the editor. */
export interface ProjectBundle {
  project: Project
  scenes: Scene[]
  panels: Panel[]
}

export interface CreateProjectInput {
  title: string
  description?: string
  aspectRatio: AspectRatio
  customWidth?: number | null
  customHeight?: number | null
  theme?: ThemeMode
}

export interface StorageInfo {
  usedBytes: number
  projectCount: number
}

export type ExportRange = 'all' | 'scene' | 'selected'
export type ExportFormat = 'png' | 'pdf' | 'json' | 'zip'

export interface ExportOptions {
  projectId: string
  format: ExportFormat
  range: ExportRange
  sceneId?: string | null
  panelIds?: string[]
  includeNotes: boolean
  includeSceneTitles: boolean
  includeDurations: boolean
  panelsPerPage: 2 | 4 | 6
  highQuality: boolean
  /** Pre-rendered grid image (data URL) supplied by the renderer for PNG export. */
  gridImage?: string | null
}

export interface ExportResult {
  ok: boolean
  filePath?: string
  canceled?: boolean
  error?: string
}
