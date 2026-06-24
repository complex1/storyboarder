import { nanoid } from 'nanoid'
import type { BrushTexture, DrawEl, DrawLayer, DrawingDoc, FreeEl } from './types'

export function makeLayer(name: string): DrawLayer {
  return {
    id: `layer_${nanoid(8)}`,
    name,
    visible: true,
    opacity: 1,
    locked: false,
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    rotation: 0
  }
}

export interface NormalizedDoc {
  layers: DrawLayer[]
  elements: DrawEl[]
}

/** Parse and migrate any stored drawing JSON into the current layered format. */
export function normalizeDrawing(json: string | null): NormalizedDoc {
  if (!json) {
    return { layers: [makeLayer('Layer 1')], elements: [] }
  }
  let doc: Partial<DrawingDoc>
  try {
    doc = JSON.parse(json) as Partial<DrawingDoc>
  } catch {
    return { layers: [makeLayer('Layer 1')], elements: [] }
  }

  const elements = (doc.elements ?? []) as DrawEl[]

  // Legacy docs had no layers: wrap everything into a single base layer.
  if (!doc.layers || doc.layers.length === 0) {
    const base = makeLayer('Layer 1')
    return {
      layers: [base],
      elements: elements.map((el) => migrateEl(el, base.id))
    }
  }

  const layerIds = new Set(doc.layers.map((l) => l.id))
  const fallbackId = doc.layers[0].id
  const defaults = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, visible: true, opacity: 1, locked: false }
  return {
    layers: doc.layers.map((l) => ({ ...defaults, ...l })),
    elements: elements.map((el) =>
      migrateEl(el, layerIds.has(el.layerId) ? el.layerId : fallbackId)
    )
  }
}

function migrateEl(el: DrawEl, layerId: string): DrawEl {
  const withLayer = { ...el, layerId } as DrawEl
  if (withLayer.type === 'free') {
    const free = withLayer as FreeEl
    if (!free.texture) free.texture = free.soft ? 'smooth' : 'pencil'
  }
  return withLayer
}

export interface FreeRenderProps {
  opacity: number
  tension: number
  lineCap: 'round' | 'butt'
  lineJoin: 'round' | 'miter'
  dash?: number[]
  shadowColor?: string
  shadowBlur?: number
}

/** Translate a brush texture into Konva Line render props for a freehand stroke. */
export function freeRenderProps(el: FreeEl): FreeRenderProps {
  const base = el.opacity
  const w = el.strokeWidth
  switch (el.texture) {
    case 'smooth':
      return { opacity: base, tension: 0.45, lineCap: 'round', lineJoin: 'round' }
    case 'marker':
      return { opacity: base * 0.55, tension: 0.1, lineCap: 'butt', lineJoin: 'miter' }
    case 'chalk':
      return {
        opacity: base * 0.85,
        tension: 0,
        lineCap: 'round',
        lineJoin: 'round',
        dash: [w * 0.7, w * 0.55]
      }
    case 'ink':
      return {
        opacity: base,
        tension: 0.5,
        lineCap: 'round',
        lineJoin: 'round',
        shadowColor: el.stroke,
        shadowBlur: Math.max(0.5, w * 0.35)
      }
    case 'pencil':
    default:
      return {
        opacity: base * 0.78,
        tension: 0,
        lineCap: 'round',
        lineJoin: 'round',
        dash: [w * 0.05, w * 0.28]
      }
  }
}

export const BRUSH_TEXTURES: { value: BrushTexture; label: string }[] = [
  { value: 'pencil', label: 'Pencil' },
  { value: 'smooth', label: 'Smooth' },
  { value: 'marker', label: 'Marker' },
  { value: 'chalk', label: 'Chalk' },
  { value: 'ink', label: 'Ink' }
]
