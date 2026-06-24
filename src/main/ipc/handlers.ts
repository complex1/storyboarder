import { dialog, ipcMain } from 'electron'
import { readFile } from 'fs/promises'
import { statSync, readdirSync, existsSync } from 'fs'
import { join } from 'path'
import { app } from 'electron'
import type {
  CreateProjectInput,
  ExportOptions,
  Panel,
  Project,
  Scene,
  StorageInfo
} from '@shared/types'
import { IPC } from '@shared/ipc'
import {
  createProject,
  deleteProject,
  duplicateProject,
  getProjectBundle,
  listProjects,
  updateProject
} from '../db/projects'
import { createScene, deleteScene, reorderScenes, updateScene } from '../db/scenes'
import {
  createPanel,
  deletePanel,
  duplicatePanel,
  movePanel,
  reorderPanels,
  updatePanel,
  type CreatePanelOptions
} from '../db/panels'
import {
  deletePanelMedia,
  readMediaAsDataUrl,
  savePanelImage,
  saveUpload
} from '../storage/images'
import { mediaDir } from '../storage/paths'
import { runExport } from '../export'
import { deserializeProject, serializeProject, type SerializedProject } from '../export/json'

function dirSize(dir: string): number {
  if (!existsSync(dir)) return 0
  let total = 0
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) total += dirSize(full)
    else total += statSync(full).size
  }
  return total
}

export function registerIpcHandlers(): void {
  // Projects
  ipcMain.handle(IPC.projects.list, () => listProjects())
  ipcMain.handle(IPC.projects.get, (_e, id: string) => getProjectBundle(id))
  ipcMain.handle(IPC.projects.create, (_e, input: CreateProjectInput) => createProject(input))
  ipcMain.handle(IPC.projects.update, (_e, id: string, patch: Partial<Project>) =>
    updateProject(id, patch)
  )
  ipcMain.handle(IPC.projects.delete, (_e, id: string) => {
    deleteProject(id)
    return true
  })
  ipcMain.handle(IPC.projects.duplicate, (_e, id: string) => duplicateProject(id))

  ipcMain.handle(IPC.projects.exportJson, async (_e, id: string) => {
    const data = serializeProject(id)
    if (!data) return { ok: false, canceled: false, error: 'Project not found' }
    const { canceled, filePath } = await dialog.showSaveDialog({
      title: 'Export Project',
      defaultPath: `${(data.project.title || 'project').replace(/[^a-z0-9-_ ]/gi, '')}.json`,
      filters: [{ name: 'JSON Project', extensions: ['json'] }]
    })
    if (canceled || !filePath) return { ok: false, canceled: true }
    await (await import('fs/promises')).writeFile(filePath, JSON.stringify(data, null, 2))
    return { ok: true, filePath }
  })

  ipcMain.handle(IPC.projects.importJson, async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: 'Import Project',
      properties: ['openFile'],
      filters: [{ name: 'JSON Project', extensions: ['json'] }]
    })
    if (canceled || filePaths.length === 0) return null
    const raw = await readFile(filePaths[0], 'utf-8')
    const data = JSON.parse(raw) as SerializedProject
    return deserializeProject(data)
  })

  // Scenes
  ipcMain.handle(IPC.scenes.create, (_e, projectId: string, title?: string) =>
    createScene(projectId, title)
  )
  ipcMain.handle(IPC.scenes.update, (_e, id: string, patch: Partial<Scene>) =>
    updateScene(id, patch)
  )
  ipcMain.handle(IPC.scenes.delete, (_e, id: string) => {
    deleteScene(id)
    return true
  })
  ipcMain.handle(IPC.scenes.reorder, (_e, projectId: string, orderedIds: string[]) => {
    reorderScenes(projectId, orderedIds)
    return true
  })

  // Panels
  ipcMain.handle(IPC.panels.create, (_e, sceneId: string, options?: CreatePanelOptions) =>
    createPanel(sceneId, options)
  )
  ipcMain.handle(IPC.panels.update, (_e, id: string, patch: Partial<Panel>) =>
    updatePanel(id, patch)
  )
  ipcMain.handle(IPC.panels.delete, (_e, id: string) => {
    deletePanel(id)
    return true
  })
  ipcMain.handle(IPC.panels.duplicate, (_e, id: string) => duplicatePanel(id))
  ipcMain.handle(IPC.panels.reorder, (_e, sceneId: string, orderedIds: string[]) => {
    reorderPanels(sceneId, orderedIds)
    return true
  })
  ipcMain.handle(
    IPC.panels.move,
    (_e, panelId: string, toSceneId: string, toIndex: number) => {
      movePanel(panelId, toSceneId, toIndex)
      return true
    }
  )

  // Images
  ipcMain.handle(
    IPC.images.savePanelImage,
    (_e, panelId: string, imageDataUrl: string, thumbDataUrl: string) => {
      const saved = savePanelImage(panelId, imageDataUrl, thumbDataUrl)
      updatePanel(panelId, {
        imagePath: saved.imagePath,
        thumbnailPath: saved.thumbnailPath
      })
      return saved
    }
  )
  ipcMain.handle(IPC.images.saveUpload, (_e, dataUrl: string, ext?: string) =>
    saveUpload(dataUrl, ext)
  )
  ipcMain.handle(IPC.images.load, (_e, filename: string | null) =>
    readMediaAsDataUrl(filename)
  )
  ipcMain.handle(
    IPC.images.delete,
    (_e, imagePath: string | null, thumbPath: string | null) => {
      deletePanelMedia(imagePath, thumbPath)
      return true
    }
  )

  // Export
  ipcMain.handle(IPC.export.run, (_e, options: ExportOptions) => runExport(options))

  // Storage info
  ipcMain.handle(IPC.storage.info, (): StorageInfo => {
    const dbPath = join(app.getPath('userData'), 'projects.db')
    const dbSize = existsSync(dbPath) ? statSync(dbPath).size : 0
    const media = dirSize(mediaDir())
    return {
      usedBytes: dbSize + media,
      projectCount: listProjects().length
    }
  })
}
