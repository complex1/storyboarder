import { nanoid } from 'nanoid'
import type { Scene } from '@shared/types'
import { getDb } from './connection'
import { mapScene, type SceneRow } from './mappers'
import { nowIso as now, touchProject } from './helpers'

function getScene(id: string): Scene | null {
  const row = getDb().prepare('SELECT * FROM scenes WHERE id = ?').get(id) as
    | SceneRow
    | undefined
  return row ? mapScene(row) : null
}

export function createScene(projectId: string, title = 'New Scene'): Scene {
  const db = getDb()
  const id = `scene_${nanoid(10)}`
  const ts = now()
  const max = db
    .prepare('SELECT COALESCE(MAX(order_index), -1) as m FROM scenes WHERE project_id = ?')
    .get(projectId) as { m: number }
  db.prepare(
    `INSERT INTO scenes (id, project_id, title, description, order_index, collapsed, created_at, updated_at)
     VALUES (?, ?, ?, '', ?, 0, ?, ?)`
  ).run(id, projectId, title, max.m + 1, ts, ts)
  touchProject(projectId)
  return getScene(id)!
}

export function updateScene(id: string, patch: Partial<Scene>): Scene | null {
  const existing = getScene(id)
  if (!existing) return null
  const merged = { ...existing, ...patch }
  getDb()
    .prepare(
      `UPDATE scenes SET title = ?, description = ?, collapsed = ?, updated_at = ? WHERE id = ?`
    )
    .run(merged.title, merged.description, merged.collapsed ? 1 : 0, now(), id)
  touchProject(existing.projectId)
  return getScene(id)
}

export function deleteScene(id: string): void {
  const existing = getScene(id)
  if (!existing) return
  getDb().prepare('DELETE FROM scenes WHERE id = ?').run(id)
  touchProject(existing.projectId)
}

export function reorderScenes(projectId: string, orderedIds: string[]): void {
  const db = getDb()
  const stmt = db.prepare('UPDATE scenes SET order_index = ? WHERE id = ?')
  const txn = db.transaction(() => {
    orderedIds.forEach((id, index) => stmt.run(index, id))
  })
  txn()
  touchProject(projectId)
}
