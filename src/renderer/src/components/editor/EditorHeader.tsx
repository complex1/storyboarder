import { type JSX } from 'react'
import { useStore } from '../../store/useStore'
import { Icon } from '../ui/Icon'
import { Button, IconButton } from '../ui/primitives'

function SaveBadge(): JSX.Element {
  const status = useStore((s) => s.saveStatus)
  const map = {
    saved: { label: 'Saved', icon: 'check' as const, cls: 'text-emerald-500' },
    saving: { label: 'Saving...', icon: 'save' as const, cls: 'text-canvas-muted' },
    unsaved: { label: 'Unsaved', icon: 'save' as const, cls: 'text-amber-500' }
  }
  const s = map[status]
  return (
    <span className={`flex items-center gap-1.5 text-xs ${s.cls}`}>
      <Icon name={s.icon} size={14} />
      {s.label}
    </span>
  )
}

export function EditorHeader(): JSX.Element {
  const bundle = useStore((s) => s.bundle)!
  const editorView = useStore((s) => s.editorView)
  const setEditorView = useStore((s) => s.setEditorView)
  const renameProject = useStore((s) => s.renameProject)
  const closeEditor = useStore((s) => s.closeEditor)
  const openPreview = useStore((s) => s.openPreview)
  const openExport = useStore((s) => s.openExport)
  const theme = useStore((s) => s.theme)
  const toggleTheme = useStore((s) => s.toggleTheme)

  return (
    <header className="drag-region flex items-center gap-3 border-b border-canvas-border bg-canvas-surface px-4 pb-2.5 pt-9">
      <div className="no-drag flex items-center gap-2">
        <IconButton icon="back" label="Back to projects" onClick={closeEditor} />
        <input
          value={bundle.project.title}
          onChange={(e) => renameProject(e.target.value)}
          className="min-w-[120px] rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-semibold outline-none transition hover:bg-canvas-surface-2 focus:border-canvas-border focus:bg-canvas-bg"
        />
        <SaveBadge />
      </div>

      <div className="no-drag ml-4 flex items-center rounded-md border border-canvas-border">
        {(
          [
            { id: 'grid', icon: 'grid', label: 'Grid' },
            { id: 'timeline', icon: 'timeline', label: 'Timeline' }
          ] as const
        ).map((v) => (
          <button
            key={v.id}
            onClick={() => setEditorView(v.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition ${
              editorView === v.id
                ? 'bg-canvas-accent text-canvas-accent-fg'
                : 'text-canvas-muted hover:text-canvas-text'
            } ${v.id === 'grid' ? 'rounded-l-md' : 'rounded-r-md'}`}
          >
            <Icon name={v.icon} size={15} />
            {v.label}
          </button>
        ))}
      </div>

      <div className="no-drag ml-auto flex items-center gap-2">
        <Button variant="ghost" onClick={openPreview}>
          <Icon name="preview" size={16} /> Preview
        </Button>
        <Button variant="primary" onClick={openExport}>
          <Icon name="export" size={16} /> Export
        </Button>
        <IconButton
          icon={theme === 'dark' ? 'sun' : 'moon'}
          label="Toggle theme"
          onClick={toggleTheme}
        />
        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-canvas-border text-canvas-muted">
          <Icon name="user" size={16} />
        </div>
      </div>
    </header>
  )
}
