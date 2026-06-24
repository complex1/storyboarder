import { useEffect, type JSX } from 'react'
import { useStore } from '../../store/useStore'
import { EditorHeader } from './EditorHeader'
import { ScenesSidebar } from './ScenesSidebar'
import { PanelGrid } from './PanelGrid'
import { PropertiesPanel } from './PropertiesPanel'
import { DrawingEditor } from '../panel-editor/DrawingEditor'
import { TimelineView } from '../timeline/TimelineView'
import { PreviewMode } from '../preview/PreviewMode'
import { ExportDialog } from '../export/ExportDialog'

export function Editor(): JSX.Element {
  const editorView = useStore((s) => s.editorView)
  const previewOpen = useStore((s) => s.previewOpen)
  const exportOpen = useStore((s) => s.exportOpen)

  useEditorShortcuts()

  return (
    <div className="flex h-full flex-col">
      <EditorHeader />
      <div className="flex min-h-0 flex-1">
        {editorView === 'grid' && (
          <>
            <ScenesSidebar />
            <PanelGrid />
            <PropertiesPanel />
          </>
        )}
        {editorView === 'draw' && <DrawingEditor />}
        {editorView === 'timeline' && <TimelineView />}
      </div>

      {previewOpen && <PreviewMode />}
      {exportOpen && <ExportDialog />}
    </div>
  )
}

function useEditorShortcuts(): void {
  const store = useStore

  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      const s = store.getState()
      const target = e.target as HTMLElement
      const typing =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable

      const mod = e.metaKey || e.ctrlKey

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault()
        return
      }
      if (mod && e.key.toLowerCase() === 'e') {
        e.preventDefault()
        s.openExport()
        return
      }
      if (mod && e.key.toLowerCase() === 'd' && s.selectedPanelId && s.editorView === 'grid') {
        e.preventDefault()
        s.duplicatePanel(s.selectedPanelId)
        return
      }

      if (typing) return

      if (e.key === ' ' && !s.previewOpen && s.editorView !== 'draw') {
        e.preventDefault()
        s.openPreview()
        return
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && s.selectedPanelId && s.editorView === 'grid') {
        e.preventDefault()
        s.deletePanel(s.selectedPanelId)
        return
      }
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && s.editorView === 'grid' && s.bundle) {
        const all = s.bundle.panels
          .slice()
          .sort((a, b) => {
            const so = new Map(s.bundle!.scenes.map((x) => [x.id, x.order]))
            const sa = so.get(a.sceneId) ?? 0
            const sb = so.get(b.sceneId) ?? 0
            return sa - sb || a.order - b.order
          })
        const idx = all.findIndex((p) => p.id === s.selectedPanelId)
        if (idx === -1) return
        const next = e.key === 'ArrowRight' ? idx + 1 : idx - 1
        if (next >= 0 && next < all.length) {
          e.preventDefault()
          s.selectPanel(all[next].id)
          s.selectScene(all[next].sceneId)
        }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [store])
}
