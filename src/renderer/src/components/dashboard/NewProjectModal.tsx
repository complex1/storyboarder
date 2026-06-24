import { useEffect, useState, type JSX } from 'react'
import type { AspectRatio } from '@shared/types'
import { ASPECT_PRESETS } from '@shared/constants'
import { useStore } from '../../store/useStore'
import { Button, Field, Modal, TextArea, TextInput } from '../ui/primitives'

export function NewProjectModal({
  open,
  onClose,
  initialAspect
}: {
  open: boolean
  onClose: () => void
  initialAspect?: AspectRatio
}): JSX.Element {
  const createProject = useStore((s) => s.createProject)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [aspect, setAspect] = useState<AspectRatio>(initialAspect ?? '16:9')
  const [customW, setCustomW] = useState(1920)
  const [customH, setCustomH] = useState(1080)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setTitle('')
      setDescription('')
      setAspect(initialAspect ?? '16:9')
    }
  }, [open, initialAspect])

  const submit = async (): Promise<void> => {
    setBusy(true)
    await createProject({
      title: title.trim() || 'Untitled Project',
      description: description.trim(),
      aspectRatio: aspect,
      customWidth: aspect === 'custom' ? customW : null,
      customHeight: aspect === 'custom' ? customH : null
    })
    setBusy(false)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="New Project">
      <div className="space-y-4">
        <Field label="Project Title">
          <TextInput
            autoFocus
            placeholder="e.g. Cute Campus Love Scene"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </Field>
        <Field label="Description">
          <TextArea
            rows={2}
            placeholder="A short romantic funny scene between two characters."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <Field label="Aspect Ratio">
          <div className="grid grid-cols-5 gap-2">
            {ASPECT_PRESETS.map((p) => (
              <button
                key={p.value}
                onClick={() => setAspect(p.value)}
                className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-center transition ${
                  aspect === p.value
                    ? 'border-canvas-accent bg-canvas-accent/10'
                    : 'border-canvas-border hover:bg-canvas-surface-2'
                }`}
              >
                <span className="text-xs font-semibold">{p.label}</span>
                <span className="text-[10px] leading-tight text-canvas-muted">{p.hint}</span>
              </button>
            ))}
          </div>
        </Field>
        {aspect === 'custom' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Width (px)">
              <TextInput
                type="number"
                value={customW}
                onChange={(e) => setCustomW(Number(e.target.value))}
              />
            </Field>
            <Field label="Height (px)">
              <TextInput
                type="number"
                value={customH}
                onChange={(e) => setCustomH(Number(e.target.value))}
              />
            </Field>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            Create Project
          </Button>
        </div>
      </div>
    </Modal>
  )
}
