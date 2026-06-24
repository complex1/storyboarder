import type { Panel, Project, Scene, ThemeMode, Transition } from '@shared/types'

export interface ProjectRow {
  id: string
  title: string
  description: string
  aspect_ratio: string
  custom_width: number | null
  custom_height: number | null
  grid_columns: number
  theme: string
  show_notes: number
  created_at: string
  updated_at: string
}

export interface SceneRow {
  id: string
  project_id: string
  title: string
  description: string
  order_index: number
  collapsed: number
  created_at: string
  updated_at: string
}

export interface PanelRow {
  id: string
  scene_id: string
  project_id: string
  order_index: number
  title: string
  image_path: string | null
  thumbnail_path: string | null
  drawing_json: string | null
  action: string
  dialogue: string
  shot_type: string
  camera_angle: string
  camera_movement: string
  duration: number
  background_notes: string
  character_notes: string
  sound_notes: string
  transition: string
  created_at: string
  updated_at: string
}

export function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    aspectRatio: row.aspect_ratio as Project['aspectRatio'],
    customWidth: row.custom_width,
    customHeight: row.custom_height,
    settings: {
      gridColumns: row.grid_columns,
      theme: row.theme as ThemeMode,
      showNotes: row.show_notes === 1
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

export function mapScene(row: SceneRow): Scene {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    order: row.order_index,
    collapsed: row.collapsed === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

export function mapPanel(row: PanelRow): Panel {
  return {
    id: row.id,
    sceneId: row.scene_id,
    projectId: row.project_id,
    order: row.order_index,
    title: row.title,
    imagePath: row.image_path,
    thumbnailPath: row.thumbnail_path,
    drawingJson: row.drawing_json,
    action: row.action,
    dialogue: row.dialogue,
    shotType: row.shot_type,
    cameraAngle: row.camera_angle,
    cameraMovement: row.camera_movement,
    duration: row.duration,
    backgroundNotes: row.background_notes,
    characterNotes: row.character_notes,
    soundNotes: row.sound_notes,
    transition: row.transition as Transition,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
