import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type JSX } from 'react'
import { Stage, Layer, Rect, Group, Transformer } from 'react-konva'
import type Konva from 'konva'
import { nanoid } from 'nanoid'
import { aspectRatioValue, DEFAULT_DRAW_WIDTH } from '@shared/constants'
import { useStore } from '../../store/useStore'
import { Icon } from '../ui/Icon'
import { IconButton } from '../ui/primitives'
import { globalPanelNumber } from '../../lib/selectors'
import { DrawingToolbar } from './DrawingToolbar'
import { ElementShape } from './ElementShape'
import { LayersPanel } from './LayersPanel'
import { ReferencePanel } from './ReferencePanel'
import { PropertiesPanel } from '../editor/PropertiesPanel'
import { BRUSH_TEXTURES, makeLayer, normalizeDrawing } from './drawingDoc'
import { samplePointerPressure } from './pressureUtils'
import { commitAbsoluteDrag } from './konvaDrag'
import type { BrushTexture, DrawEl, DrawLayer, Tool } from './types'

const THUMB_W = 360
const COLORS = ['#111827', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#ffffff']
const GRAYS = ['#ffffff', '#d1d5db', '#9ca3af', '#6b7280', '#4b5563', '#374151', '#1f2937', '#000000']

interface Snapshot {
  layers: DrawLayer[]
  elements: DrawEl[]
}

export function DrawingEditor(): JSX.Element {
  const bundle = useStore((s) => s.bundle)!
  const selectedPanelId = useStore((s) => s.selectedPanelId)
  const setEditorView = useStore((s) => s.setEditorView)
  const savePanelImage = useStore((s) => s.savePanelImage)
  const duplicatePanel = useStore((s) => s.duplicatePanel)
  const deletePanel = useStore((s) => s.deletePanel)

  const panel = bundle.panels.find((p) => p.id === selectedPanelId) ?? null

  const aspect = aspectRatioValue(
    bundle.project.aspectRatio,
    bundle.project.customWidth,
    bundle.project.customHeight
  )
  const DESIGN_W = DEFAULT_DRAW_WIDTH
  const DESIGN_H = Math.round(DESIGN_W / aspect)

  const [tool, setTool] = useState<Tool>('pencil')
  const [color, setColor] = useState('#111827')
  const [size, setSize] = useState(4)
  const [opacity, setOpacity] = useState(1)
  const [texture, setTexture] = useState<BrushTexture>('pencil')

  const [layers, setLayers] = useState<DrawLayer[]>([makeLayer('Layer 1')])
  const [activeLayerId, setActiveLayerId] = useState<string>('')
  const [elements, setElements] = useState<DrawEl[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [transformingLayerId, setTransformingLayerId] = useState<string | null>(null)
  const [past, setPast] = useState<Snapshot[]>([])
  const [future, setFuture] = useState<Snapshot[]>([])
  const [showRefs, setShowRefs] = useState(false)

  // Zoom / pan
  const [view, setView] = useState({ baseScale: 1, cw: DESIGN_W, ch: DESIGN_H })
  const [zoom, setZoom] = useState(1)
  const [stagePos, setStagePos] = useState({ x: 0, y: 0 })

  const containerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const trRefs = useRef<Map<string, Konva.Transformer>>(new Map())
  const groupRefs = useRef<Map<string, Konva.Group>>(new Map())
  const shapeRefs = useRef<Map<string, Konva.Node>>(new Map())
  const layerDragOrigin = useRef({ x: 0, y: 0 })
  const drawing = useRef(false)
  const dirty = useRef(false)
  const spaceDown = useRef(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom

  // Load drawing for the active panel.
  useEffect(() => {
    groupRefs.current.clear()
    shapeRefs.current.clear()
    trRefs.current.clear()
    setSelectedId(null)
    setTransformingLayerId(null)
    setPast([])
    setFuture([])
    dirty.current = false
    const { layers: ls, elements: els } = normalizeDrawing(panel?.drawingJson ?? null)
    setLayers(ls)
    setElements(els)
    setActiveLayerId(ls[ls.length - 1]?.id ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPanelId])

  // Fit stage to container; recenter content.
  useLayoutEffect(() => {
    const measure = (): void => {
      const el = containerRef.current
      if (!el) return
      const cw = el.clientWidth
      const ch = el.clientHeight
      const baseScale = Math.min((cw - 48) / DESIGN_W, (ch - 48) / DESIGN_H)
      setView({ baseScale, cw, ch })
      setStagePos({
        x: (cw - DESIGN_W * baseScale * zoomRef.current) / 2,
        y: (ch - DESIGN_H * baseScale * zoomRef.current) / 2
      })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [DESIGN_W, DESIGN_H])

  const scale = view.baseScale * zoom
  const activeLayer = layers.find((l) => l.id === activeLayerId) ?? layers[0]

  const snapshot = useCallback(
    (): Snapshot => ({ layers: layers.map((l) => ({ ...l })), elements: elements.map((e) => ({ ...e })) }),
    [layers, elements]
  )
  const recordHistory = useCallback(() => {
    setPast((p) => [...p.slice(-49), snapshot()])
    setFuture([])
    dirty.current = true
  }, [snapshot])

  const doc = useMemo(
    () => ({ version: 2, width: DESIGN_W, height: DESIGN_H, layers, elements }),
    [DESIGN_W, DESIGN_H, layers, elements]
  )

  // ---- Save / export ----
  const flush = useCallback(async () => {
    const stage = stageRef.current
    if (!stage || !panel) return
    trRefs.current.forEach((tr) => tr.nodes([]))
    const curScale = stage.scaleX()
    const curPos = stage.position()
    const base = view.baseScale
    stage.scale({ x: base, y: base })
    stage.position({ x: 0, y: 0 })
    stage.batchDraw()
    const region = { x: 0, y: 0, width: DESIGN_W * base, height: DESIGN_H * base }
    const full = stage.toDataURL({ ...region, pixelRatio: 1 / base, mimeType: 'image/png' })
    const thumb = stage.toDataURL({
      ...region,
      pixelRatio: THUMB_W / (DESIGN_W * base),
      mimeType: 'image/png'
    })
    stage.scale({ x: curScale, y: curScale })
    stage.position(curPos)
    stage.batchDraw()
    await savePanelImage(panel.id, full, thumb)
    await window.api.panels.update(panel.id, { drawingJson: JSON.stringify(doc) })
    dirty.current = false
  }, [panel, view.baseScale, DESIGN_W, DESIGN_H, doc, savePanelImage])

  // Debounced autosave.
  useEffect(() => {
    if (!dirty.current) return
    const t = setTimeout(() => flush(), 900)
    return () => clearTimeout(t)
  }, [elements, layers, flush])

  // Attach the relevant per-layer transformer to the selected element or layer group.
  useEffect(() => {
    trRefs.current.forEach((tr) => tr.nodes([]))
    if (transformingLayerId) {
      const node = groupRefs.current.get(transformingLayerId)
      trRefs.current.get(transformingLayerId)?.nodes(node ? [node] : [])
    } else if (tool === 'select' && selectedId) {
      const el = elements.find((e) => e.id === selectedId)
      const node = shapeRefs.current.get(selectedId)
      if (el && node) trRefs.current.get(el.layerId)?.nodes([node])
    }
    trRefs.current.forEach((tr) => tr.getLayer()?.batchDraw())
  }, [selectedId, tool, transformingLayerId, elements, layers, activeLayerId])

  const back = async (): Promise<void> => {
    await flush()
    setEditorView('grid')
  }

  // ---- Zoom / pan ----
  const clampZoom = (z: number): number => Math.max(0.2, Math.min(5, z))
  const applyZoom = (nextZoom: number, center?: { x: number; y: number }): void => {
    const c = center ?? { x: view.cw / 2, y: view.ch / 2 }
    const nz = clampZoom(nextZoom)
    const oldScale = view.baseScale * zoom
    const newScale = view.baseScale * nz
    setStagePos({
      x: c.x - ((c.x - stagePos.x) / oldScale) * newScale,
      y: c.y - ((c.y - stagePos.y) / oldScale) * newScale
    })
    setZoom(nz)
  }
  const resetView = (): void => {
    setZoom(1)
    setStagePos({
      x: (view.cw - DESIGN_W * view.baseScale) / 2,
      y: (view.ch - DESIGN_H * view.baseScale) / 2
    })
  }

  const onWheel = (e: Konva.KonvaEventObject<WheelEvent>): void => {
    e.evt.preventDefault()
    const stage = stageRef.current
    if (!stage) return
    if (e.evt.ctrlKey || e.evt.metaKey) {
      const pointer = stage.getPointerPosition() ?? { x: view.cw / 2, y: view.ch / 2 }
      const factor = e.evt.deltaY > 0 ? 1 / 1.1 : 1.1
      applyZoom(zoom * factor, pointer)
    } else {
      setStagePos((p) => ({ x: p.x - e.evt.deltaX, y: p.y - e.evt.deltaY }))
    }
  }

  // ---- Drawing ----
  const getPos = (): { x: number; y: number } | null => {
    const group = groupRefs.current.get(activeLayerId)
    const node: Konva.Node | null = group ?? stageRef.current
    const p = node?.getRelativePointerPosition()
    return p ? { x: p.x, y: p.y } : null
  }

  const getPressure = (e: Konva.KonvaEventObject<PointerEvent>): number =>
    samplePointerPressure(e.evt)

  const panning = tool === 'pan' || spaceDown.current

  const onPointerDown = (e: Konva.KonvaEventObject<PointerEvent>): void => {
    if (panning || transformingLayerId) return
    if (tool === 'select') {
      if (e.target === e.target.getStage()) setSelectedId(null)
      return
    }
    if (tool === 'image') {
      fileInput.current?.click()
      return
    }
    if (!activeLayer || !activeLayer.visible || activeLayer.locked) return
    const pos = getPos()
    if (!pos) return

    if (tool === 'text') {
      const value = window.prompt('Enter text:')
      if (value) {
        recordHistory()
        setElements((els) => [
          ...els,
          {
            id: nanoid(8),
            layerId: activeLayer.id,
            type: 'text',
            x: pos.x,
            y: pos.y,
            text: value,
            fontSize: Math.max(14, size * 6),
            fill: color,
            opacity
          }
        ])
      }
      return
    }

    recordHistory()
    drawing.current = true
    const id = nanoid(8)
    const layerId = activeLayer.id
    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      const pressure = getPressure(e)
      const pressureSensitive = e.evt.pointerType === 'pen'
      setElements((els) => [
        ...els,
        {
          id,
          layerId,
          type: 'free',
          points: [pos.x, pos.y],
          pressures: [pressure],
          pressureSensitive,
          stroke: color,
          strokeWidth: tool === 'brush' ? size * 2 : size,
          erase: tool === 'eraser',
          texture,
          opacity
        }
      ])
    } else if (tool === 'line') {
      setElements((els) => [
        ...els,
        { id, layerId, type: 'line', points: [pos.x, pos.y, pos.x, pos.y], stroke: color, strokeWidth: size, opacity }
      ])
    } else if (tool === 'arrow') {
      setElements((els) => [
        ...els,
        { id, layerId, type: 'arrow', points: [pos.x, pos.y, pos.x, pos.y], stroke: color, strokeWidth: size, opacity }
      ])
    } else if (tool === 'rectangle') {
      setElements((els) => [
        ...els,
        { id, layerId, type: 'rect', x: pos.x, y: pos.y, width: 0, height: 0, stroke: color, strokeWidth: size, opacity }
      ])
    } else if (tool === 'circle') {
      setElements((els) => [
        ...els,
        { id, layerId, type: 'ellipse', x: pos.x, y: pos.y, radiusX: 0, radiusY: 0, stroke: color, strokeWidth: size, opacity }
      ])
    }
  }

  const onPointerMove = (e: Konva.KonvaEventObject<PointerEvent>): void => {
    if (!drawing.current) return
    const pos = getPos()
    if (!pos) return
    const pressure = getPressure(e)
    setElements((els) => {
      const last = els[els.length - 1]
      if (!last) return els
      const rest = els.slice(0, -1)
      if (last.type === 'free') {
        return [
          ...rest,
          {
            ...last,
            points: [...last.points, pos.x, pos.y],
            pressures: [...(last.pressures ?? [1]), pressure]
          }
        ]
      }
      if (last.type === 'line' || last.type === 'arrow')
        return [...rest, { ...last, points: [last.points[0], last.points[1], pos.x, pos.y] }]
      if (last.type === 'rect') return [...rest, { ...last, width: pos.x - last.x, height: pos.y - last.y }]
      if (last.type === 'ellipse')
        return [...rest, { ...last, radiusX: Math.abs(pos.x - last.x), radiusY: Math.abs(pos.y - last.y) }]
      return els
    })
  }

  const onPointerUp = (): void => {
    if (!drawing.current) return
    drawing.current = false
    dirty.current = true
  }

  // ---- Element / layer edits ----
  const changeEl = (id: string, patch: Partial<DrawEl>): void => {
    recordHistory()
    setElements((els) => els.map((el) => (el.id === id ? ({ ...el, ...patch } as DrawEl) : el)))
  }
  const registerShapeRef = (id: string, node: Konva.Node | null): void => {
    if (node) shapeRefs.current.set(id, node)
    else shapeRefs.current.delete(id)
  }

  const updateLayer = (id: string, patch: Partial<DrawLayer>, record = false): void => {
    if (record) recordHistory()
    setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)))
    dirty.current = true
  }

  const addLayer = (): void => {
    recordHistory()
    const layer = makeLayer(`Layer ${layers.length + 1}`)
    setLayers((ls) => [...ls, layer])
    setActiveLayerId(layer.id)
  }
  const deleteLayer = (id: string): void => {
    if (layers.length <= 1) return
    recordHistory()
    const remaining = layers.filter((l) => l.id !== id)
    setLayers(remaining)
    setElements((els) => els.filter((e) => e.layerId !== id))
    if (activeLayerId === id) setActiveLayerId(remaining[remaining.length - 1].id)
    if (transformingLayerId === id) setTransformingLayerId(null)
  }
  const duplicateLayer = (id: string): void => {
    const idx = layers.findIndex((l) => l.id === id)
    if (idx === -1) return
    recordHistory()
    const src = layers[idx]
    const copy = { ...makeLayer(`${src.name} copy`), x: src.x, y: src.y, scaleX: src.scaleX, scaleY: src.scaleY, rotation: src.rotation, opacity: src.opacity }
    const clones = elements
      .filter((e) => e.layerId === id)
      .map((e) => ({ ...e, id: nanoid(8), layerId: copy.id }))
    setLayers((ls) => [...ls.slice(0, idx + 1), copy, ...ls.slice(idx + 1)])
    setElements((els) => [...els, ...clones])
    setActiveLayerId(copy.id)
  }
  const moveLayer = (id: string, dir: 'up' | 'down'): void => {
    const idx = layers.findIndex((l) => l.id === id)
    const target = dir === 'up' ? idx + 1 : idx - 1
    if (idx === -1 || target < 0 || target >= layers.length) return
    recordHistory()
    const next = layers.slice()
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setLayers(next)
  }
  const toggleTransform = (id: string): void => {
    setSelectedId(null)
    setActiveLayerId(id)
    setTransformingLayerId((cur) => (cur === id ? null : id))
  }

  const undo = (): void => {
    setPast((p) => {
      if (p.length === 0) return p
      setFuture((f) => [snapshot(), ...f])
      const prev = p[p.length - 1]
      setLayers(prev.layers)
      setElements(prev.elements)
      dirty.current = true
      setSelectedId(null)
      return p.slice(0, -1)
    })
  }
  const redo = (): void => {
    setFuture((f) => {
      if (f.length === 0) return f
      setPast((p) => [...p, snapshot()])
      const next = f[0]
      setLayers(next.layers)
      setElements(next.elements)
      dirty.current = true
      setSelectedId(null)
      return f.slice(1)
    })
  }
  const clear = (): void => {
    const onActive = elements.filter((e) => e.layerId === activeLayerId)
    if (onActive.length === 0) return
    recordHistory()
    setElements((els) => els.filter((e) => e.layerId !== activeLayerId))
    setSelectedId(null)
  }

  const onFile = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0]
    if (!file || !activeLayer) return
    const reader = new FileReader()
    reader.onload = () => {
      const src = reader.result as string
      const img = new window.Image()
      img.onload = () => {
        const maxW = DESIGN_W * 0.8
        const ratio = img.width / img.height
        const w = Math.min(maxW, img.width)
        const h = w / ratio
        recordHistory()
        setElements((els) => [
          ...els,
          {
            id: nanoid(8),
            layerId: activeLayer.id,
            type: 'image',
            x: (DESIGN_W - w) / 2,
            y: (DESIGN_H - h) / 2,
            width: w,
            height: h,
            src,
            opacity: 1
          }
        ])
        setTool('select')
      }
      img.src = src
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const chooseTool = useCallback((t: Tool): void => {
    setTransformingLayerId(null)
    setTool(t)
  }, [])

  // Keyboard shortcuts for the drawing screen.
  useEffect(() => {
    const TOOL_KEYS: Record<string, Tool> = {
      v: 'select',
      h: 'pan',
      p: 'pencil',
      b: 'brush',
      e: 'eraser',
      l: 'line',
      r: 'rectangle',
      o: 'circle',
      c: 'circle',
      a: 'arrow',
      t: 'text',
      i: 'image'
    }

    const onKey = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return
      const mod = e.metaKey || e.ctrlKey
      const key = e.key.toLowerCase()

      if (e.key === ' ') {
        spaceDown.current = true
        return
      }

      // Undo / redo
      if (mod && key === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }
      if (mod && key === 'y') {
        e.preventDefault()
        redo()
        return
      }

      // Zoom
      if (mod && (key === '=' || key === '+')) {
        e.preventDefault()
        applyZoom(zoomRef.current * 1.2)
        return
      }
      if (mod && key === '-') {
        e.preventDefault()
        applyZoom(zoomRef.current / 1.2)
        return
      }
      if (mod && key === '0') {
        e.preventDefault()
        resetView()
        return
      }

      if (mod) return

      // Delete selected element
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) {
          e.preventDefault()
          recordHistory()
          setElements((els) => els.filter((el) => el.id !== selectedId))
          setSelectedId(null)
        }
        return
      }

      // Escape: deselect / exit layer transform
      if (e.key === 'Escape') {
        setSelectedId(null)
        setTransformingLayerId(null)
        return
      }

      // Brush size
      if (key === '[') {
        setSize((s) => Math.max(1, s - 2))
        return
      }
      if (key === ']') {
        setSize((s) => Math.min(60, s + 2))
        return
      }

      // Tool selection
      if (TOOL_KEYS[key]) {
        e.preventDefault()
        chooseTool(TOOL_KEYS[key])
      }
    }
    const onUp = (e: KeyboardEvent): void => {
      if (e.key === ' ') spaceDown.current = false
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, recordHistory, undo, redo, applyZoom, resetView, chooseTool])

  if (!panel) {
    return (
      <div className="flex flex-1 items-center justify-center text-canvas-muted">No panel selected.</div>
    )
  }

  const elementSelectable = tool === 'select' && !transformingLayerId
  const cursor = panning ? 'grab' : tool === 'select' ? 'default' : 'crosshair'

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* Sub-header */}
      <div className="flex items-center gap-3 border-b border-canvas-border bg-canvas-surface px-4 py-2">
        <button
          onClick={back}
          className="flex items-center gap-1.5 text-sm text-canvas-muted transition hover:text-canvas-text"
        >
          <Icon name="back" size={16} /> Back to Grid
        </button>
        <span className="ml-2 text-sm font-semibold">
          Panel {String(globalPanelNumber(bundle, panel.id)).padStart(2, '0')}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => setShowRefs((v) => !v)}
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
              showRefs
                ? 'border-canvas-accent bg-canvas-accent/10 text-canvas-text'
                : 'border-canvas-border text-canvas-muted hover:bg-canvas-surface-2'
            }`}
          >
            <Icon name="image" size={14} /> References
          </button>
          <IconButton icon="duplicate" label="Duplicate" onClick={() => duplicatePanel(panel.id)} />
          <IconButton
            icon="trash"
            label="Delete"
            onClick={async () => {
              await deletePanel(panel.id)
              setEditorView('grid')
            }}
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <DrawingToolbar
          tool={tool}
          setTool={(t) => {
            setTransformingLayerId(null)
            setTool(t)
          }}
          onUndo={undo}
          onRedo={redo}
          onClear={clear}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <div
            ref={containerRef}
            className="relative flex flex-1 items-center justify-center overflow-hidden bg-canvas-bg"
          >
            <Stage
              ref={stageRef}
              width={view.cw}
              height={view.ch}
              scaleX={scale}
              scaleY={scale}
              x={stagePos.x}
              y={stagePos.y}
              draggable={panning}
              onDragEnd={(e) => {
                if (e.target === e.target.getStage()) setStagePos({ x: e.target.x(), y: e.target.y() })
              }}
              onWheel={onWheel}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              style={{ cursor, touchAction: 'none' }}
            >
              {/* Background */}
              <Layer listening={false}>
                <Rect
                  x={0}
                  y={0}
                  width={DESIGN_W}
                  height={DESIGN_H}
                  fill="#ffffff"
                  shadowColor="#000000"
                  shadowBlur={12}
                  shadowOpacity={0.15}
                />
              </Layer>

              {/* Drawing layers (bottom-first) */}
              {layers.map((layer) => {
                const listening =
                  transformingLayerId === layer.id ||
                  (elementSelectable && layer.visible && !layer.locked)
                return (
                  <Layer key={layer.id} visible={layer.visible} opacity={layer.opacity} listening={listening}>
                    <Group
                      ref={(node) => {
                        if (node) groupRefs.current.set(layer.id, node)
                        else groupRefs.current.delete(layer.id)
                      }}
                      x={layer.x}
                      y={layer.y}
                      scaleX={layer.scaleX}
                      scaleY={layer.scaleY}
                      rotation={layer.rotation}
                      draggable={transformingLayerId === layer.id}
                      onDragStart={() => {
                        if (transformingLayerId !== layer.id) return
                        layerDragOrigin.current = { x: layer.x, y: layer.y }
                        recordHistory()
                      }}
                      onDragEnd={(e) => {
                        if (transformingLayerId !== layer.id) return
                        const pos = commitAbsoluteDrag(e.target, layerDragOrigin.current.x, layerDragOrigin.current.y)
                        updateLayer(layer.id, pos, true)
                      }}
                      onTransformStart={() => {
                        if (transformingLayerId !== layer.id) return
                        layerDragOrigin.current = { x: layer.x, y: layer.y }
                      }}
                      onTransformEnd={(e) => {
                        const node = e.target
                        const pos = commitAbsoluteDrag(node, layerDragOrigin.current.x, layerDragOrigin.current.y)
                        updateLayer(
                          layer.id,
                          {
                            ...pos,
                            scaleX: node.scaleX(),
                            scaleY: node.scaleY(),
                            rotation: node.rotation()
                          },
                          true
                        )
                      }}
                    >
                      {elements
                        .filter((el) => el.layerId === layer.id)
                        .map((el) => (
                          <ElementShape
                            key={el.id}
                            el={el}
                            selectable={elementSelectable && layer.visible && !layer.locked}
                            onSelect={setSelectedId}
                            onChange={changeEl}
                            registerRef={registerShapeRef}
                          />
                        ))}
                      {transformingLayerId === layer.id && (
                        <Rect
                          x={0}
                          y={0}
                          width={DESIGN_W}
                          height={DESIGN_H}
                          fill="black"
                          opacity={0}
                          listening
                        />
                      )}
                    </Group>
                    <Transformer
                      ref={(node) => {
                        if (node) trRefs.current.set(layer.id, node)
                        else trRefs.current.delete(layer.id)
                      }}
                      rotateEnabled={transformingLayerId === layer.id}
                      borderStroke="#3b82f6"
                      anchorStroke="#3b82f6"
                      anchorSize={8}
                    />
                  </Layer>
                )
              })}
            </Stage>

            {/* Zoom controls */}
            <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-lg border border-canvas-border bg-canvas-surface/90 p-1 backdrop-blur">
              <IconButton icon="zoom-out" label="Zoom out" size={16} onClick={() => applyZoom(zoom / 1.2)} />
              <button
                onClick={resetView}
                className="min-w-[48px] rounded px-1 text-xs font-medium text-canvas-text transition hover:bg-canvas-surface-2"
                title="Reset view"
              >
                {Math.round(zoom * 100)}%
              </button>
              <IconButton icon="zoom-in" label="Zoom in" size={16} onClick={() => applyZoom(zoom * 1.2)} />
            </div>
          </div>

          {/* Bottom controls */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-canvas-border bg-canvas-surface px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-canvas-muted">Color</span>
              {COLORS.map((c) => (
                <Swatch key={c} c={c} active={color === c} onClick={() => setColor(c)} />
              ))}
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-6 w-6 cursor-pointer rounded border border-canvas-border bg-transparent"
              />
            </div>

            <div className="flex items-center gap-1">
              <span className="text-xs text-canvas-muted">Gray</span>
              {GRAYS.map((c) => (
                <Swatch key={c} c={c} active={color === c} onClick={() => setColor(c)} small />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-canvas-muted">Brush</span>
              {BRUSH_TEXTURES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTexture(t.value)}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                    texture === t.value
                      ? 'border-canvas-accent bg-canvas-accent/10 text-canvas-text'
                      : 'border-canvas-border text-canvas-muted hover:bg-canvas-surface-2'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs text-canvas-muted">
              Size
              <input
                type="range"
                min={1}
                max={60}
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="w-24 accent-canvas-accent"
              />
              <span className="w-8 text-canvas-text">{size}px</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-canvas-muted">
              Opacity
              <input
                type="range"
                min={10}
                max={100}
                value={Math.round(opacity * 100)}
                onChange={(e) => setOpacity(Number(e.target.value) / 100)}
                className="w-24 accent-canvas-accent"
              />
              <span className="w-9 text-canvas-text">{Math.round(opacity * 100)}%</span>
            </label>
          </div>
        </div>

        <LayersPanel
          layers={layers}
          activeLayerId={activeLayerId}
          transformingLayerId={transformingLayerId}
          onSelect={(id) => {
            setActiveLayerId(id)
            if (transformingLayerId && transformingLayerId !== id) setTransformingLayerId(null)
          }}
          onAdd={addLayer}
          onDelete={deleteLayer}
          onDuplicate={duplicateLayer}
          onToggleVisible={(id) => {
            const l = layers.find((x) => x.id === id)
            if (l) updateLayer(id, { visible: !l.visible }, true)
          }}
          onToggleLock={(id) => {
            const l = layers.find((x) => x.id === id)
            if (l) updateLayer(id, { locked: !l.locked }, true)
          }}
          onRename={(id, name) => updateLayer(id, { name })}
          onOpacity={(id, value) => updateLayer(id, { opacity: value })}
          onMove={moveLayer}
          onToggleTransform={toggleTransform}
        />

        <PropertiesPanel />
      </div>

      {showRefs && (
        <ReferencePanel projectId={bundle.project.id} onClose={() => setShowRefs(false)} />
      )}

      <input ref={fileInput} type="file" accept="image/*" hidden onChange={onFile} />
    </div>
  )
}

function Swatch({
  c,
  active,
  onClick,
  small
}: {
  c: string
  active: boolean
  onClick: () => void
  small?: boolean
}): JSX.Element {
  return (
    <button
      onClick={onClick}
      className={`${small ? 'h-4 w-4' : 'h-5 w-5'} rounded-full border transition ${
        active
          ? 'ring-2 ring-canvas-accent ring-offset-1 ring-offset-canvas-surface'
          : 'border-canvas-border'
      }`}
      style={{ background: c }}
    />
  )
}
