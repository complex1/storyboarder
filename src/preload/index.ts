import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '@shared/ipc'
import type {
  CreateProjectInput,
  ExportOptions,
  ExportResult,
  Panel,
  Project,
  ProjectBundle,
  ProjectSummary,
  Scene,
  StorageInfo
} from '@shared/types'

interface CreatePanelOptions {
  afterPanelId?: string | null
  template?: Partial<Panel>
}

interface SavedPanelImage {
  imagePath: string
  thumbnailPath: string
}

const api = {
  projects: {
    list: (): Promise<ProjectSummary[]> => ipcRenderer.invoke(IPC.projects.list),
    get: (id: string): Promise<ProjectBundle | null> =>
      ipcRenderer.invoke(IPC.projects.get, id),
    create: (input: CreateProjectInput): Promise<ProjectBundle> =>
      ipcRenderer.invoke(IPC.projects.create, input),
    update: (id: string, patch: Partial<Project>): Promise<Project | null> =>
      ipcRenderer.invoke(IPC.projects.update, id, patch),
    delete: (id: string): Promise<boolean> => ipcRenderer.invoke(IPC.projects.delete, id),
    duplicate: (id: string): Promise<ProjectBundle | null> =>
      ipcRenderer.invoke(IPC.projects.duplicate, id),
    exportJson: (id: string): Promise<ExportResult> =>
      ipcRenderer.invoke(IPC.projects.exportJson, id),
    importJson: (): Promise<ProjectBundle | null> =>
      ipcRenderer.invoke(IPC.projects.importJson)
  },
  scenes: {
    create: (projectId: string, title?: string): Promise<Scene> =>
      ipcRenderer.invoke(IPC.scenes.create, projectId, title),
    update: (id: string, patch: Partial<Scene>): Promise<Scene | null> =>
      ipcRenderer.invoke(IPC.scenes.update, id, patch),
    delete: (id: string): Promise<boolean> => ipcRenderer.invoke(IPC.scenes.delete, id),
    reorder: (projectId: string, orderedIds: string[]): Promise<boolean> =>
      ipcRenderer.invoke(IPC.scenes.reorder, projectId, orderedIds)
  },
  panels: {
    create: (sceneId: string, options?: CreatePanelOptions): Promise<Panel> =>
      ipcRenderer.invoke(IPC.panels.create, sceneId, options),
    update: (id: string, patch: Partial<Panel>): Promise<Panel | null> =>
      ipcRenderer.invoke(IPC.panels.update, id, patch),
    delete: (id: string): Promise<boolean> => ipcRenderer.invoke(IPC.panels.delete, id),
    duplicate: (id: string): Promise<Panel | null> =>
      ipcRenderer.invoke(IPC.panels.duplicate, id),
    reorder: (sceneId: string, orderedIds: string[]): Promise<boolean> =>
      ipcRenderer.invoke(IPC.panels.reorder, sceneId, orderedIds),
    move: (panelId: string, toSceneId: string, toIndex: number): Promise<boolean> =>
      ipcRenderer.invoke(IPC.panels.move, panelId, toSceneId, toIndex)
  },
  images: {
    savePanelImage: (
      panelId: string,
      imageDataUrl: string,
      thumbDataUrl: string
    ): Promise<SavedPanelImage> =>
      ipcRenderer.invoke(IPC.images.savePanelImage, panelId, imageDataUrl, thumbDataUrl),
    saveUpload: (dataUrl: string, ext?: string): Promise<string> =>
      ipcRenderer.invoke(IPC.images.saveUpload, dataUrl, ext),
    load: (filename: string | null): Promise<string | null> =>
      ipcRenderer.invoke(IPC.images.load, filename),
    delete: (imagePath: string | null, thumbPath: string | null): Promise<boolean> =>
      ipcRenderer.invoke(IPC.images.delete, imagePath, thumbPath)
  },
  export: {
    run: (options: ExportOptions): Promise<ExportResult> =>
      ipcRenderer.invoke(IPC.export.run, options)
  },
  storage: {
    info: (): Promise<StorageInfo> => ipcRenderer.invoke(IPC.storage.info)
  }
}

export type StorytellerApi = typeof api

contextBridge.exposeInMainWorld('api', api)
