import { useState, type JSX } from 'react'
import type { ProjectSummary } from '@shared/types'
import { useStore } from '../../store/useStore'
import { Icon } from '../ui/Icon'
import { Menu, MenuItem } from '../ui/primitives'
import { mediaUrl, timeAgo } from '../../lib/format'

export function ProjectCard({
  project,
  listView
}: {
  project: ProjectSummary
  listView?: boolean
}): JSX.Element {
  const openProject = useStore((s) => s.openProject)
  const duplicateProject = useStore((s) => s.duplicateProject)
  const deleteProject = useStore((s) => s.deleteProject)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const cover = mediaUrl(project.coverThumbnail, project.updatedAt)

  const Thumb = (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-canvas-surface-2 ${
        listView ? 'h-14 w-20 shrink-0 rounded-md' : 'aspect-video w-full rounded-t-lg'
      }`}
    >
      {cover ? (
        <img src={cover} alt="" className="h-full w-full object-cover" />
      ) : (
        <Icon name="image" size={listView ? 22 : 34} className="text-canvas-muted/50" />
      )}
    </div>
  )

  const Meta = (
    <div className={listView ? 'min-w-0 flex-1' : 'p-3'}>
      <div className="truncate text-sm font-semibold">
        {project.title || 'Untitled Project'}
      </div>
      <div className="mt-0.5 text-xs text-canvas-muted">Updated {timeAgo(project.updatedAt)}</div>
      <div className="mt-0.5 text-xs text-canvas-muted">
        {project.panelCount} Panel{project.panelCount === 1 ? '' : 's'}
        {project.sceneCount > 1 ? ` - ${project.sceneCount} Scenes` : ''}
      </div>
    </div>
  )

  return (
    <div
      className={`group relative cursor-pointer rounded-lg border border-canvas-border bg-canvas-surface transition hover:border-canvas-accent/60 hover:shadow-lg ${
        listView ? 'flex items-center gap-3 p-2.5' : ''
      }`}
      onClick={() => openProject(project.id)}
    >
      {Thumb}
      {Meta}

      <div className={listView ? 'relative' : 'absolute right-2 top-2'}>
        <button
          onClick={(e) => {
            e.stopPropagation()
            setMenuOpen((v) => !v)
          }}
          className="rounded-md bg-canvas-surface/80 p-1 text-canvas-muted opacity-0 backdrop-blur transition hover:text-canvas-text group-hover:opacity-100"
        >
          <Icon name="more" size={18} />
        </button>
        <Menu open={menuOpen} onClose={() => setMenuOpen(false)} className="right-0 top-8">
          <MenuItem icon="pencil" onClick={() => { setMenuOpen(false); openProject(project.id) }}>
            Open
          </MenuItem>
          <MenuItem
            icon="duplicate"
            onClick={() => {
              setMenuOpen(false)
              duplicateProject(project.id)
            }}
          >
            Duplicate
          </MenuItem>
          <MenuItem
            icon="export"
            onClick={() => {
              setMenuOpen(false)
              window.api.projects.exportJson(project.id)
            }}
          >
            Export JSON
          </MenuItem>
          <MenuItem
            icon="trash"
            danger
            onClick={() => {
              setMenuOpen(false)
              setConfirming(true)
            }}
          >
            Delete
          </MenuItem>
        </Menu>
      </div>

      {confirming && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-lg bg-canvas-surface/95 p-3 text-center"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-xs text-canvas-text">Delete this project permanently?</p>
          <div className="flex gap-2">
            <button
              className="rounded-md border border-canvas-border px-2.5 py-1 text-xs"
              onClick={() => setConfirming(false)}
            >
              Cancel
            </button>
            <button
              className="rounded-md bg-red-500 px-2.5 py-1 text-xs text-white"
              onClick={() => deleteProject(project.id)}
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
