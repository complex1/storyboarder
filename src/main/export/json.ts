import { nanoid } from 'nanoid'
import type { ProjectBundle } from '@shared/types'
import { getDb } from '../db/connection'
import { getProjectBundle } from '../db/projects'
import { nowIso } from '../db/helpers'
import { readMediaAsDataUrl, savePanelImage } from '../storage/images'

export const PROJECT_FILE_VERSION = 1

export interface SerializedPanel {
  order: number
  sceneRef: number
  title: string
  imageDataUrl: string | null
  thumbnailDataUrl: string | null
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
  transition: string
}

export interface SerializedProject {
  version: number
  exportedAt: string
  project: {
    title: string
    description: string
    aspectRatio: string
    customWidth: number | null
    customHeight: number | null
    settings: ProjectBundle['project']['settings']
  }
  scenes: { title: string; description: string; order: number; collapsed: boolean }[]
  panels: SerializedPanel[]
}

export function serializeProject(projectId: string): SerializedProject | null {
  const bundle = getProjectBundle(projectId)
  if (!bundle) return null
  const sceneIndex = new Map<string, number>()
  bundle.scenes.forEach((s, i) => sceneIndex.set(s.id, i))

  return {
    version: PROJECT_FILE_VERSION,
    exportedAt: nowIso(),
    project: {
      title: bundle.project.title,
      description: bundle.project.description,
      aspectRatio: bundle.project.aspectRatio,
      customWidth: bundle.project.customWidth,
      customHeight: bundle.project.customHeight,
      settings: bundle.project.settings
    },
    scenes: bundle.scenes.map((s) => ({
      title: s.title,
      description: s.description,
      order: s.order,
      collapsed: s.collapsed
    })),
    panels: bundle.panels.map((p) => ({
      order: p.order,
      sceneRef: sceneIndex.get(p.sceneId) ?? 0,
      title: p.title,
      imageDataUrl: readMediaAsDataUrl(p.imagePath),
      thumbnailDataUrl: readMediaAsDataUrl(p.thumbnailPath),
      drawingJson: p.drawingJson,
      action: p.action,
      dialogue: p.dialogue,
      shotType: p.shotType,
      cameraAngle: p.cameraAngle,
      cameraMovement: p.cameraMovement,
      duration: p.duration,
      backgroundNotes: p.backgroundNotes,
      characterNotes: p.characterNotes,
      soundNotes: p.soundNotes,
      transition: p.transition
    }))
  }
}

export function deserializeProject(data: SerializedProject): ProjectBundle {
  const db = getDb()
  const projectId = `project_${nanoid(10)}`
  const ts = nowIso()

  const txn = db.transaction(() => {
    db.prepare(
      `INSERT INTO projects
       (id, title, description, aspect_ratio, custom_width, custom_height, grid_columns, theme, show_notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      projectId,
      data.project.title || 'Imported Project',
      data.project.description ?? '',
      data.project.aspectRatio ?? '16:9',
      data.project.customWidth ?? null,
      data.project.customHeight ?? null,
      data.project.settings?.gridColumns ?? 3,
      data.project.settings?.theme ?? 'dark',
      data.project.settings?.showNotes === false ? 0 : 1,
      ts,
      ts
    )

    const sceneIds: string[] = []
    data.scenes
      .slice()
      .sort((a, b) => a.order - b.order)
      .forEach((scene, index) => {
        const sceneId = `scene_${nanoid(10)}`
        sceneIds[index] = sceneId
        db.prepare(
          `INSERT INTO scenes (id, project_id, title, description, order_index, collapsed, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          sceneId,
          projectId,
          scene.title,
          scene.description ?? '',
          index,
          scene.collapsed ? 1 : 0,
          ts,
          ts
        )
      })

    for (const panel of data.panels) {
      const panelId = `panel_${nanoid(10)}`
      const sceneId = sceneIds[panel.sceneRef] ?? sceneIds[0]
      let imagePath: string | null = null
      let thumbnailPath: string | null = null
      if (panel.imageDataUrl) {
        const saved = savePanelImage(
          panelId,
          panel.imageDataUrl,
          panel.thumbnailDataUrl ?? panel.imageDataUrl
        )
        imagePath = saved.imagePath
        thumbnailPath = saved.thumbnailPath
      }
      db.prepare(
        `INSERT INTO panels
         (id, scene_id, project_id, order_index, title, image_path, thumbnail_path, drawing_json, action, dialogue, shot_type, camera_angle, camera_movement, duration, background_notes, character_notes, sound_notes, transition, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        panelId,
        sceneId,
        projectId,
        panel.order,
        panel.title ?? '',
        imagePath,
        thumbnailPath,
        panel.drawingJson ?? null,
        panel.action ?? '',
        panel.dialogue ?? '',
        panel.shotType ?? 'wide-shot',
        panel.cameraAngle ?? 'eye-level',
        panel.cameraMovement ?? 'static',
        panel.duration ?? 3,
        panel.backgroundNotes ?? '',
        panel.characterNotes ?? '',
        panel.soundNotes ?? '',
        panel.transition ?? 'cut',
        ts,
        ts
      )
    }
  })
  txn()
  return getProjectBundle(projectId)!
}
