import { useMemo, useState, type JSX } from 'react'
import type { AspectRatio } from '@shared/types'
import { ASPECT_PRESETS } from '@shared/constants'
import { useStore } from '../../store/useStore'
import { Icon, type IconName } from '../ui/Icon'
import { Button, IconButton, TextInput } from '../ui/primitives'
import { formatBytes } from '../../lib/format'
import { ProjectCard } from './ProjectCard'
import { NewProjectModal } from './NewProjectModal'

const NAV: { id: string; label: string; icon: IconName }[] = [
  { id: 'projects', label: 'Projects', icon: 'projects' },
  { id: 'templates', label: 'Templates', icon: 'templates' },
  { id: 'recent', label: 'Recent', icon: 'recent' },
  { id: 'trash', label: 'Trash', icon: 'trash' }
]

const STORAGE_LIMIT = 1024 * 1024 * 1024 // 1 GB visual cap

export function Dashboard(): JSX.Element {
  const projects = useStore((s) => s.projects)
  const storage = useStore((s) => s.storage)
  const theme = useStore((s) => s.theme)
  const toggleTheme = useStore((s) => s.toggleTheme)
  const importProject = useStore((s) => s.importProject)

  const [query, setQuery] = useState('')
  const [listView, setListView] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalAspect, setModalAspect] = useState<AspectRatio>('16:9')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return projects
    return projects.filter((p) => p.title.toLowerCase().includes(q))
  }, [projects, query])

  const recent = filtered.slice(0, 12)

  const openModal = (aspect: AspectRatio): void => {
    setModalAspect(aspect)
    setModalOpen(true)
  }

  const usedPct = storage ? Math.min(100, (storage.usedBytes / STORAGE_LIMIT) * 100) : 0

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-r border-canvas-border bg-canvas-surface">
        <div className="drag-region flex items-center gap-2 px-5 pb-4 pt-9">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-canvas-accent text-canvas-accent-fg">
            <Icon name="templates" size={16} />
          </div>
          <span className="text-sm font-semibold">Storyboard Tool</span>
        </div>

        <nav className="flex flex-col gap-0.5 px-3">
          {NAV.map((item, i) => (
            <button
              key={item.id}
              className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition ${
                i === 0
                  ? 'bg-canvas-surface-2 font-medium text-canvas-text'
                  : 'text-canvas-muted hover:bg-canvas-surface-2 hover:text-canvas-text'
              }`}
            >
              <Icon name={item.icon} size={17} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="my-3 mx-3 border-t border-canvas-border" />

        <nav className="flex flex-col gap-0.5 px-3">
          {(
            [
              { label: 'Settings', icon: 'settings' },
              { label: 'Help', icon: 'help' },
              { label: 'About', icon: 'info' }
            ] as { label: string; icon: IconName }[]
          ).map((item) => (
            <button
              key={item.label}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-canvas-muted transition hover:bg-canvas-surface-2 hover:text-canvas-text"
            >
              <Icon name={item.icon} size={17} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto p-3">
          <div className="rounded-lg border border-canvas-border bg-canvas-bg p-3">
            <div className="text-xs font-medium">Storage (Local)</div>
            <div className="mt-1 text-[11px] text-canvas-muted">
              {storage ? formatBytes(storage.usedBytes) : '0 KB'} used
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-canvas-surface-2">
              <div className="h-full rounded-full bg-canvas-accent" style={{ width: `${usedPct}%` }} />
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="drag-region flex items-center gap-3 border-b border-canvas-border px-6 pb-4 pt-9">
          <div className="no-drag flex items-center gap-2">
            <Button variant="primary" onClick={() => openModal('16:9')}>
              <Icon name="plus" size={16} /> New Project
            </Button>
            <Button variant="outline" onClick={importProject}>
              <Icon name="import" size={16} /> Import Project
            </Button>
          </div>
          <div className="ml-auto" />
          <div className="no-drag flex items-center gap-2">
            <div className="flex rounded-md border border-canvas-border">
              <IconButton
                icon="grid"
                label="Grid view"
                active={!listView}
                onClick={() => setListView(false)}
                size={16}
              />
              <IconButton
                icon="list"
                label="List view"
                active={listView}
                onClick={() => setListView(true)}
                size={16}
              />
            </div>
            <div className="relative">
              <Icon
                name="search"
                size={15}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-canvas-muted"
              />
              <TextInput
                placeholder="Search projects..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-56 pl-8"
              />
            </div>
            <IconButton
              icon={theme === 'dark' ? 'sun' : 'moon'}
              label="Toggle theme"
              onClick={toggleTheme}
              size={18}
            />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <section>
            <h2 className="mb-3 text-sm font-semibold text-canvas-muted">
              {query ? 'Search Results' : 'Recent Projects'}
            </h2>
            {recent.length === 0 ? (
              <EmptyState onCreate={() => openModal('16:9')} hasQuery={!!query} />
            ) : listView ? (
              <div className="flex flex-col gap-2">
                {filtered.map((p) => (
                  <ProjectCard key={p.id} project={p} listView />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {recent.map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            )}
          </section>

          <section className="mt-9">
            <h2 className="mb-3 text-sm font-semibold text-canvas-muted">Templates</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {ASPECT_PRESETS.map((p) => (
                <button
                  key={p.value}
                  onClick={() => openModal(p.value)}
                  className="group flex flex-col items-center gap-2 rounded-lg border border-canvas-border bg-canvas-surface p-4 transition hover:border-canvas-accent/60 hover:shadow-lg"
                >
                  <div className="flex h-16 w-full items-center justify-center">
                    <div
                      className="rounded border-2 border-canvas-muted/40 bg-canvas-surface-2 transition group-hover:border-canvas-accent/60"
                      style={{
                        width: p.ratio >= 1 ? 56 : 56 * p.ratio,
                        height: p.ratio >= 1 ? 56 / p.ratio : 56
                      }}
                    />
                  </div>
                  <span className="text-xs font-semibold">{p.label}</span>
                  <span className="text-[10px] text-canvas-muted">{p.hint}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>

      <NewProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialAspect={modalAspect}
      />
    </div>
  )
}

function EmptyState({
  onCreate,
  hasQuery
}: {
  onCreate: () => void
  hasQuery: boolean
}): JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-canvas-border py-16 text-center">
      <Icon name="templates" size={40} className="text-canvas-muted/50" />
      <p className="mt-3 text-sm font-medium">
        {hasQuery ? 'No projects match your search' : 'No projects yet'}
      </p>
      {!hasQuery && (
        <>
          <p className="mt-1 text-xs text-canvas-muted">
            Create your first storyboard to start planning shot by shot.
          </p>
          <Button variant="primary" className="mt-4" onClick={onCreate}>
            <Icon name="plus" size={16} /> New Project
          </Button>
        </>
      )}
    </div>
  )
}
