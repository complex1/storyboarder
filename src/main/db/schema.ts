import type Database from 'better-sqlite3'

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  aspect_ratio TEXT NOT NULL DEFAULT '16:9',
  custom_width INTEGER,
  custom_height INTEGER,
  grid_columns INTEGER NOT NULL DEFAULT 3,
  theme TEXT NOT NULL DEFAULT 'dark',
  show_notes INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scenes (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0,
  collapsed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS panels (
  id TEXT PRIMARY KEY,
  scene_id TEXT NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL DEFAULT '',
  image_path TEXT,
  thumbnail_path TEXT,
  drawing_json TEXT,
  action TEXT NOT NULL DEFAULT '',
  dialogue TEXT NOT NULL DEFAULT '',
  shot_type TEXT NOT NULL DEFAULT 'wide-shot',
  camera_angle TEXT NOT NULL DEFAULT 'eye-level',
  camera_movement TEXT NOT NULL DEFAULT 'static',
  duration INTEGER NOT NULL DEFAULT 3,
  background_notes TEXT NOT NULL DEFAULT '',
  character_notes TEXT NOT NULL DEFAULT '',
  sound_notes TEXT NOT NULL DEFAULT '',
  transition TEXT NOT NULL DEFAULT 'cut',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scenes_project ON scenes(project_id);
CREATE INDEX IF NOT EXISTS idx_panels_scene ON panels(scene_id);
CREATE INDEX IF NOT EXISTS idx_panels_project ON panels(project_id);
CREATE INDEX IF NOT EXISTS idx_panels_order ON panels(scene_id, order_index);
`

export function runMigrations(db: Database.Database): void {
  db.exec(SCHEMA_SQL)
}
