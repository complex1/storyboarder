import { useEffect, useRef, useState, type JSX } from 'react'
import { nanoid } from 'nanoid'
import { Icon } from '../ui/Icon'

interface RefImage {
  id: string
  src: string
}

const MIN_W = 240
const MIN_H = 220

/** Downscale an uploaded image so reference thumbnails stay small in storage. */
function downscale(dataUrl: string, max = 1200): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const w = Math.round(img.width * scale)
      const h = Math.round(img.height * scale)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) return resolve(dataUrl)
      ctx.drawImage(img, 0, 0, w, h)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

export function ReferencePanel({
  projectId,
  onClose
}: {
  projectId: string
  onClose: () => void
}): JSX.Element {
  const storageKey = `refimgs_${projectId}`
  const [images, setImages] = useState<RefImage[]>([])
  const [pos, setPos] = useState({ x: window.innerWidth - 360, y: 110 })
  const [size, setSize] = useState({ w: 320, h: 380 })
  const [minimized, setMinimized] = useState(false)
  const [focused, setFocused] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const drag = useRef<{ dx: number; dy: number } | null>(null)
  const resize = useRef<{ sx: number; sy: number; w: number; h: number } | null>(null)

  // Load persisted references.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw) setImages(JSON.parse(raw))
    } catch {
      /* ignore */
    }
  }, [storageKey])

  const persist = (next: RefImage[]): void => {
    setImages(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      /* quota exceeded - keep in memory only */
    }
  }

  // Global pointer handlers for dragging the window / resizing it.
  useEffect(() => {
    const onMove = (e: PointerEvent): void => {
      if (drag.current) {
        setPos({
          x: Math.max(0, Math.min(window.innerWidth - 80, e.clientX - drag.current.dx)),
          y: Math.max(0, Math.min(window.innerHeight - 40, e.clientY - drag.current.dy))
        })
      } else if (resize.current) {
        setSize({
          w: Math.max(MIN_W, resize.current.w + (e.clientX - resize.current.sx)),
          h: Math.max(MIN_H, resize.current.h + (e.clientY - resize.current.sy))
        })
      }
    }
    const onUp = (): void => {
      drag.current = null
      resize.current = null
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const files = Array.from(e.target.files ?? [])
    const added: RefImage[] = []
    for (const file of files) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.readAsDataURL(file)
      })
      added.push({ id: nanoid(8), src: await downscale(dataUrl) })
    }
    persist([...images, ...added])
    e.target.value = ''
  }

  const remove = (id: string): void => {
    persist(images.filter((i) => i.id !== id))
    if (focused === id) setFocused(null)
  }

  const focusedImg = images.find((i) => i.id === focused)

  return (
    <div
      className="fixed z-40 flex flex-col overflow-hidden rounded-xl border border-canvas-border bg-canvas-surface shadow-2xl"
      style={{ left: pos.x, top: pos.y, width: size.w, height: minimized ? undefined : size.h }}
    >
      {/* Header (drag handle) */}
      <div
        className="flex shrink-0 cursor-grab items-center gap-2 border-b border-canvas-border bg-canvas-surface-2 px-3 py-2 active:cursor-grabbing"
        onPointerDown={(e) => {
          drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y }
        }}
      >
        <Icon name="image" size={15} className="text-canvas-muted" />
        <span className="flex-1 select-none text-xs font-semibold">
          References {images.length > 0 ? `(${images.length})` : ''}
        </span>
        <HeaderBtn icon="plus" label="Add images" onClick={() => fileInput.current?.click()} />
        <HeaderBtn
          icon={minimized ? 'chevron-down' : 'minus'}
          label={minimized ? 'Expand' : 'Minimize'}
          onClick={() => setMinimized((v) => !v)}
        />
        <HeaderBtn icon="close" label="Close" onClick={onClose} />
      </div>

      {!minimized && (
        <div className="relative flex min-h-0 flex-1 flex-col">
          {focusedImg ? (
            <ZoomView img={focusedImg.src} onBack={() => setFocused(null)} onRemove={() => remove(focusedImg.id)} />
          ) : images.length === 0 ? (
            <button
              onClick={() => fileInput.current?.click()}
              className="m-3 flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-canvas-border text-canvas-muted transition hover:border-canvas-accent/60 hover:text-canvas-text"
            >
              <Icon name="image" size={26} />
              <span className="text-xs">Add reference images</span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2 overflow-y-auto p-2">
              {images.map((img) => (
                <div
                  key={img.id}
                  className="group relative aspect-square overflow-hidden rounded-md border border-canvas-border bg-black/20"
                >
                  <img
                    src={img.src}
                    alt=""
                    onClick={() => setFocused(img.id)}
                    className="h-full w-full cursor-pointer object-cover"
                  />
                  <button
                    onClick={() => remove(img.id)}
                    className="absolute right-1 top-1 rounded bg-black/60 p-0.5 text-white opacity-0 transition hover:bg-red-500 group-hover:opacity-100"
                    title="Remove"
                  >
                    <Icon name="close" size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Resize handle */}
          <div
            onPointerDown={(e) => {
              e.preventDefault()
              ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
              resize.current = { sx: e.clientX, sy: e.clientY, w: size.w, h: size.h }
            }}
            title="Drag to resize"
            className="absolute bottom-0 right-0 flex h-5 w-5 cursor-nwse-resize items-end justify-end p-0.5 text-canvas-muted"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.2">
              <path d="M9 1 1 9M9 5 5 9" />
            </svg>
          </div>
        </div>
      )}

      <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={onFiles} />
    </div>
  )
}

function HeaderBtn({
  icon,
  label,
  onClick
}: {
  icon: Parameters<typeof Icon>[0]['name']
  label: string
  onClick: () => void
}): JSX.Element {
  return (
    <button
      title={label}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClick}
      className="rounded p-0.5 text-canvas-muted transition hover:text-canvas-text"
    >
      <Icon name={icon} size={16} />
    </button>
  )
}

function ZoomView({
  img,
  onBack,
  onRemove
}: {
  img: string
  onBack: () => void
  onRemove: () => void
}): JSX.Element {
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const pan = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  // Reset transform whenever the image changes.
  useEffect(() => {
    setScale(1)
    setOffset({ x: 0, y: 0 })
  }, [img])

  const clamp = (s: number): number => Math.max(1, Math.min(6, s))
  const zoomBy = (factor: number): void => setScale((s) => clamp(s * factor))
  const reset = (): void => {
    setScale(1)
    setOffset({ x: 0, y: 0 })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between px-3 py-1.5">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-xs text-canvas-muted transition hover:text-canvas-text"
        >
          <Icon name="back" size={13} /> Back
        </button>
        <div className="flex items-center gap-1">
          <button onClick={() => zoomBy(1 / 1.25)} title="Zoom out" className="rounded p-0.5 text-canvas-muted hover:text-canvas-text">
            <Icon name="zoom-out" size={15} />
          </button>
          <button onClick={reset} title="Reset" className="min-w-[40px] rounded px-1 text-[11px] text-canvas-text hover:bg-canvas-surface-2">
            {Math.round(scale * 100)}%
          </button>
          <button onClick={() => zoomBy(1.25)} title="Zoom in" className="rounded p-0.5 text-canvas-muted hover:text-canvas-text">
            <Icon name="zoom-in" size={15} />
          </button>
          <button onClick={onRemove} title="Remove" className="ml-1 rounded p-0.5 text-canvas-muted hover:text-red-500">
            <Icon name="trash" size={14} />
          </button>
        </div>
      </div>
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black/20"
        style={{ cursor: scale > 1 ? 'grab' : 'default' }}
        onWheel={(e) => {
          e.preventDefault()
          zoomBy(e.deltaY > 0 ? 1 / 1.12 : 1.12)
        }}
        onDoubleClick={reset}
        onPointerDown={(e) => {
          if (scale <= 1) return
          pan.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!pan.current) return
          setOffset({
            x: pan.current.ox + (e.clientX - pan.current.x),
            y: pan.current.oy + (e.clientY - pan.current.y)
          })
        }}
        onPointerUp={() => {
          pan.current = null
        }}
      >
        <img
          src={img}
          alt=""
          draggable={false}
          className="max-h-full max-w-full object-contain transition-transform duration-75"
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
        />
      </div>
    </div>
  )
}
