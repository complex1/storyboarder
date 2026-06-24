import { useEffect, type JSX } from 'react'
import { useStore } from './store/useStore'
import { Dashboard } from './components/dashboard/Dashboard'
import { Editor } from './components/editor/Editor'

export function App(): JSX.Element {
  const view = useStore((s) => s.view)
  const loading = useStore((s) => s.loading)
  const init = useStore((s) => s.init)

  useEffect(() => {
    init()
  }, [init])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-canvas-muted">
        Loading Storyteller...
      </div>
    )
  }

  return (
    <div className="h-full">{view === 'dashboard' ? <Dashboard /> : <Editor />}</div>
  )
}
