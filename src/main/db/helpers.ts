import { getDb } from './connection'

export function nowIso(): string {
  return new Date().toISOString()
}

export function touchProject(id: string): void {
  getDb().prepare('UPDATE projects SET updated_at = ? WHERE id = ?').run(nowIso(), id)
}
