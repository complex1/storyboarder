import { nanoid } from 'nanoid'
import type { Panel } from '@shared/types'
import { getDb } from './connection'
import { mapPanel, type PanelRow, type SceneRow } from './mappers'
import { nowIso as now, touchProject } from './helpers'
import { copyPanelMedia, deletePanelMedia } from '../storage/images'

export function getPanel(id: string): Panel | null {
  const row = getDb().prepare('SELECT * FROM panels WHERE id = ?').get(id) as
    | PanelRow
    | undefined
  return row ? mapPanel(row) : null
}

function sceneProjectId(sceneId: string): string {
  const row = getDb().prepare('SELECT project_id FROM scenes WHERE id = ?').get(sceneId) as
    | { project_id: string }
    | undefined
  if (!row) throw new Error(`Scene not found: ${sceneId}`)
  return row.project_id
}

export interface CreatePanelOptions {
  afterPanelId?: string | null
  template?: Partial<Panel>
}

export function createPanel(sceneId: string, options: CreatePanelOptions = {}): Panel {
  const db = getDb()
  const projectId = sceneProjectId(sceneId)
  const id = `panel_${nanoid(10)}`
  const ts = now()

  let orderIndex: number
  if (options.afterPanelId) {
    const after = getPanel(options.afterPanelId)
    orderIndex = after ? after.order + 1 : nextOrder(sceneId)
    // Shift subsequent panels down to make room.
    db.prepare(
      'UPDATE panels SET order_index = order_index + 1 WHERE scene_id = ? AND order_index >= ?'
    ).run(sceneId, orderIndex)
  } else {
    orderIndex = nextOrder(sceneId)
  }

  const t = options.template ?? {}
  db.prepare(
    `INSERT INTO panels
     (id, scene_id, project_id, order_index, title, image_path, thumbnail_path, drawing_json, action, dialogue, shot_type, camera_angle, camera_movement, duration, background_notes, character_notes, sound_notes, transition, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    sceneId,
    projectId,
    orderIndex,
    t.title ?? '',
    t.drawingJson ?? null,
    t.action ?? '',
    t.dialogue ?? '',
    t.shotType ?? 'wide-shot',
    t.cameraAngle ?? 'eye-level',
    t.cameraMovement ?? 'static',
    t.duration ?? 3,
    t.backgroundNotes ?? '',
    t.characterNotes ?? '',
    t.soundNotes ?? '',
    t.transition ?? 'cut',
    ts,
    ts
  )
  touchProject(projectId)
  return getPanel(id)!
}

function nextOrder(sceneId: string): number {
  const max = getDb()
    .prepare('SELECT COALESCE(MAX(order_index), -1) as m FROM panels WHERE scene_id = ?')
    .get(sceneId) as { m: number }
  return max.m + 1
}

const UPDATABLE: Record<string, string> = {
  title: 'title',
  imagePath: 'image_path',
  thumbnailPath: 'thumbnail_path',
  drawingJson: 'drawing_json',
  action: 'action',
  dialogue: 'dialogue',
  shotType: 'shot_type',
  cameraAngle: 'camera_angle',
  cameraMovement: 'camera_movement',
  duration: 'duration',
  backgroundNotes: 'background_notes',
  characterNotes: 'character_notes',
  soundNotes: 'sound_notes',
  transition: 'transition'
}

export function updatePanel(id: string, patch: Partial<Panel>): Panel | null {
  const db = getDb()
  const existing = getPanel(id)
  if (!existing) return null

  const sets: string[] = []
  const values: unknown[] = []
  for (const [key, column] of Object.entries(UPDATABLE)) {
    if (key in patch) {
      sets.push(`${column} = ?`)
      values.push((patch as Record<string, unknown>)[key])
    }
  }
  if (sets.length === 0) return existing
  sets.push('updated_at = ?')
  values.push(now())
  values.push(id)
  db.prepare(`UPDATE panels SET ${sets.join(', ')} WHERE id = ?`).run(...values)
  touchProject(existing.projectId)
  return getPanel(id)
}

export function deletePanel(id: string): void {
  const existing = getPanel(id)
  if (!existing) return
  deletePanelMedia(existing.imagePath, existing.thumbnailPath)
  getDb().prepare('DELETE FROM panels WHERE id = ?').run(id)
  touchProject(existing.projectId)
}

export function duplicatePanel(id: string): Panel | null {
  const db = getDb()
  const source = getPanel(id)
  if (!source) return null
  const newId = `panel_${nanoid(10)}`
  const ts = now()
  const copied = copyPanelMedia(source.imagePath, source.thumbnailPath, newId)
  const orderIndex = source.order + 1

  const txn = db.transaction(() => {
    db.prepare(
      'UPDATE panels SET order_index = order_index + 1 WHERE scene_id = ? AND order_index >= ?'
    ).run(source.sceneId, orderIndex)
    db.prepare(
      `INSERT INTO panels
       (id, scene_id, project_id, order_index, title, image_path, thumbnail_path, drawing_json, action, dialogue, shot_type, camera_angle, camera_movement, duration, background_notes, character_notes, sound_notes, transition, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newId,
      source.sceneId,
      source.projectId,
      orderIndex,
      source.title,
      copied?.imagePath ?? null,
      copied?.thumbnailPath ?? null,
      source.drawingJson,
      source.action,
      source.dialogue,
      source.shotType,
      source.cameraAngle,
      source.cameraMovement,
      source.duration,
      source.backgroundNotes,
      source.characterNotes,
      source.soundNotes,
      source.transition,
      ts,
      ts
    )
  })
  txn()
  touchProject(source.projectId)
  return getPanel(newId)
}

/** Reorder panels within a single scene. */
export function reorderPanels(sceneId: string, orderedIds: string[]): void {
  const db = getDb()
  const projectId = sceneProjectId(sceneId)
  const stmt = db.prepare('UPDATE panels SET order_index = ? WHERE id = ?')
  const txn = db.transaction(() => {
    orderedIds.forEach((id, index) => stmt.run(index, id))
  })
  txn()
  touchProject(projectId)
}

/** Move a panel into another scene at a given index, renumbering both scenes. */
export function movePanel(
  panelId: string,
  toSceneId: string,
  toIndex: number
): void {
  const db = getDb()
  const panel = getPanel(panelId)
  if (!panel) return
  const fromSceneId = panel.sceneId
  const projectId = sceneProjectId(toSceneId)

  const txn = db.transaction(() => {
    db.prepare('UPDATE panels SET scene_id = ?, project_id = ? WHERE id = ?').run(
      toSceneId,
      projectId,
      panelId
    )
    renumber(fromSceneId)
    // Insert at target index within destination scene.
    const destIds = (
      db
        .prepare(
          'SELECT id FROM panels WHERE scene_id = ? AND id != ? ORDER BY order_index ASC'
        )
        .all(toSceneId, panelId) as { id: string }[]
    ).map((r) => r.id)
    const clamped = Math.max(0, Math.min(toIndex, destIds.length))
    destIds.splice(clamped, 0, panelId)
    const stmt = db.prepare('UPDATE panels SET order_index = ? WHERE id = ?')
    destIds.forEach((id, index) => stmt.run(index, id))
  })
  txn()
  touchProject(projectId)
}

function renumber(sceneId: string): void {
  const db = getDb()
  const ids = (
    db
      .prepare('SELECT id FROM panels WHERE scene_id = ? ORDER BY order_index ASC')
      .all(sceneId) as { id: string }[]
  ).map((r) => r.id)
  const stmt = db.prepare('UPDATE panels SET order_index = ? WHERE id = ?')
  ids.forEach((id, index) => stmt.run(index, id))
}

export type { SceneRow }
