import { nanoid } from 'nanoid'
import type {
  CreateProjectInput,
  Project,
  ProjectBundle,
  ProjectSummary
} from '@shared/types'
import { getDb } from './connection'
import { mapPanel, mapProject, mapScene, type PanelRow, type ProjectRow, type SceneRow } from './mappers'
import { createScene } from './scenes'
import { createPanel } from './panels'
import { copyPanelMedia } from '../storage/images'
import { nowIso as now, touchProject } from './helpers'

export { touchProject }

export function listProjects(): ProjectSummary[] {
  const db = getDb()
  const rows = db
    .prepare('SELECT * FROM projects ORDER BY updated_at DESC')
    .all() as ProjectRow[]

  const panelCountStmt = db.prepare(
    'SELECT COUNT(*) as c FROM panels WHERE project_id = ?'
  )
  const sceneCountStmt = db.prepare(
    'SELECT COUNT(*) as c FROM scenes WHERE project_id = ?'
  )
  const coverStmt = db.prepare(
    `SELECT p.thumbnail_path as thumb FROM panels p
     JOIN scenes s ON s.id = p.scene_id
     WHERE p.project_id = ? AND p.thumbnail_path IS NOT NULL
     ORDER BY s.order_index ASC, p.order_index ASC LIMIT 1`
  )

  return rows.map((row) => {
    const panelCount = (panelCountStmt.get(row.id) as { c: number }).c
    const sceneCount = (sceneCountStmt.get(row.id) as { c: number }).c
    const cover = coverStmt.get(row.id) as { thumb: string } | undefined
    return {
      ...mapProject(row),
      panelCount,
      sceneCount,
      coverThumbnail: cover?.thumb ?? null
    }
  })
}

export function getProject(id: string): Project | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as
    | ProjectRow
    | undefined
  return row ? mapProject(row) : null
}

export function getProjectBundle(id: string): ProjectBundle | null {
  const db = getDb()
  const project = getProject(id)
  if (!project) return null
  const scenes = (
    db
      .prepare('SELECT * FROM scenes WHERE project_id = ? ORDER BY order_index ASC')
      .all(id) as SceneRow[]
  ).map(mapScene)
  const panels = (
    db
      .prepare('SELECT * FROM panels WHERE project_id = ? ORDER BY order_index ASC')
      .all(id) as PanelRow[]
  ).map(mapPanel)
  return { project, scenes, panels }
}

export function createProject(input: CreateProjectInput): ProjectBundle {
  const db = getDb()
  const id = `project_${nanoid(10)}`
  const ts = now()
  db.prepare(
    `INSERT INTO projects
     (id, title, description, aspect_ratio, custom_width, custom_height, grid_columns, theme, show_notes, created_at, updated_at)
     VALUES (@id, @title, @description, @aspect_ratio, @custom_width, @custom_height, 3, @theme, 1, @created_at, @updated_at)`
  ).run({
    id,
    title: input.title || 'Untitled Project',
    description: input.description ?? '',
    aspect_ratio: input.aspectRatio,
    custom_width: input.customWidth ?? null,
    custom_height: input.customHeight ?? null,
    theme: input.theme ?? 'dark',
    created_at: ts,
    updated_at: ts
  })

  // Seed with a first scene + panel so the editor isn't empty.
  const scene = createScene(id, 'Scene 1')
  createPanel(scene.id)

  return getProjectBundle(id)!
}

export function updateProject(
  id: string,
  patch: Partial<Project> & { settings?: Partial<Project['settings']> }
): Project | null {
  const db = getDb()
  const existing = getProject(id)
  if (!existing) return null
  const merged: Project = {
    ...existing,
    ...patch,
    settings: { ...existing.settings, ...(patch.settings ?? {}) }
  }
  db.prepare(
    `UPDATE projects SET
      title = @title,
      description = @description,
      aspect_ratio = @aspect_ratio,
      custom_width = @custom_width,
      custom_height = @custom_height,
      grid_columns = @grid_columns,
      theme = @theme,
      show_notes = @show_notes,
      updated_at = @updated_at
     WHERE id = @id`
  ).run({
    id,
    title: merged.title,
    description: merged.description,
    aspect_ratio: merged.aspectRatio,
    custom_width: merged.customWidth,
    custom_height: merged.customHeight,
    grid_columns: merged.settings.gridColumns,
    theme: merged.settings.theme,
    show_notes: merged.settings.showNotes ? 1 : 0,
    updated_at: now()
  })
  return getProject(id)
}

export function deleteProject(id: string): void {
  getDb().prepare('DELETE FROM projects WHERE id = ?').run(id)
}

export function duplicateProject(id: string): ProjectBundle | null {
  const db = getDb()
  const source = getProjectBundle(id)
  if (!source) return null
  const newId = `project_${nanoid(10)}`
  const ts = now()

  const txn = db.transaction(() => {
    db.prepare(
      `INSERT INTO projects
       (id, title, description, aspect_ratio, custom_width, custom_height, grid_columns, theme, show_notes, created_at, updated_at)
       VALUES (@id, @title, @description, @aspect_ratio, @custom_width, @custom_height, @grid_columns, @theme, @show_notes, @created_at, @updated_at)`
    ).run({
      id: newId,
      title: `${source.project.title} (Copy)`,
      description: source.project.description,
      aspect_ratio: source.project.aspectRatio,
      custom_width: source.project.customWidth,
      custom_height: source.project.customHeight,
      grid_columns: source.project.settings.gridColumns,
      theme: source.project.settings.theme,
      show_notes: source.project.settings.showNotes ? 1 : 0,
      created_at: ts,
      updated_at: ts
    })

    const sceneIdMap = new Map<string, string>()
    for (const scene of source.scenes) {
      const newSceneId = `scene_${nanoid(10)}`
      sceneIdMap.set(scene.id, newSceneId)
      db.prepare(
        `INSERT INTO scenes (id, project_id, title, description, order_index, collapsed, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        newSceneId,
        newId,
        scene.title,
        scene.description,
        scene.order,
        scene.collapsed ? 1 : 0,
        ts,
        ts
      )
    }

    for (const panel of source.panels) {
      const newPanelId = `panel_${nanoid(10)}`
      const copied = copyPanelMedia(panel.imagePath, panel.thumbnailPath, newPanelId)
      db.prepare(
        `INSERT INTO panels
         (id, scene_id, project_id, order_index, title, image_path, thumbnail_path, drawing_json, action, dialogue, shot_type, camera_angle, camera_movement, duration, background_notes, character_notes, sound_notes, transition, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        newPanelId,
        sceneIdMap.get(panel.sceneId),
        newId,
        panel.order,
        panel.title,
        copied?.imagePath ?? null,
        copied?.thumbnailPath ?? null,
        panel.drawingJson,
        panel.action,
        panel.dialogue,
        panel.shotType,
        panel.cameraAngle,
        panel.cameraMovement,
        panel.duration,
        panel.backgroundNotes,
        panel.characterNotes,
        panel.soundNotes,
        panel.transition,
        ts,
        ts
      )
    }
  })
  txn()
  return getProjectBundle(newId)
}
