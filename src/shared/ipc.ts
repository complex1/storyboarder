export const IPC = {
  projects: {
    list: 'projects:list',
    get: 'projects:get',
    create: 'projects:create',
    update: 'projects:update',
    delete: 'projects:delete',
    duplicate: 'projects:duplicate',
    exportJson: 'projects:exportJson',
    importJson: 'projects:importJson'
  },
  scenes: {
    create: 'scenes:create',
    update: 'scenes:update',
    delete: 'scenes:delete',
    reorder: 'scenes:reorder'
  },
  panels: {
    create: 'panels:create',
    update: 'panels:update',
    delete: 'panels:delete',
    duplicate: 'panels:duplicate',
    reorder: 'panels:reorder',
    move: 'panels:move'
  },
  images: {
    savePanelImage: 'images:savePanelImage',
    saveUpload: 'images:saveUpload',
    delete: 'images:delete',
    load: 'images:load'
  },
  export: {
    run: 'export:run'
  },
  storage: {
    info: 'storage:info'
  }
} as const
