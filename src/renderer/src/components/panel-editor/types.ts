export type Tool =
  | 'select'
  | 'pan'
  | 'pencil'
  | 'brush'
  | 'eraser'
  | 'line'
  | 'rectangle'
  | 'circle'
  | 'arrow'
  | 'text'
  | 'image'

export type BrushTexture = 'smooth' | 'marker' | 'chalk' | 'ink' | 'pencil'

export interface DrawLayer {
  id: string
  name: string
  visible: boolean
  opacity: number
  locked: boolean
  /** Layer-level transform applied to all of the layer's elements. */
  x: number
  y: number
  scaleX: number
  scaleY: number
  rotation: number
}

export interface BaseEl {
  id: string
  layerId: string
  opacity: number
}

export interface FreeEl extends BaseEl {
  type: 'free'
  points: number[]
  /** Per-point stylus pressure (0–1), parallel to `points`. */
  pressures?: number[]
  /** True when the stroke was drawn with a stylus (always use pressure rendering). */
  pressureSensitive?: boolean
  stroke: string
  strokeWidth: number
  erase: boolean
  soft?: boolean
  texture: BrushTexture
}

export interface LineEl extends BaseEl {
  type: 'line'
  points: number[]
  stroke: string
  strokeWidth: number
}

export interface RectEl extends BaseEl {
  type: 'rect'
  x: number
  y: number
  width: number
  height: number
  stroke: string
  strokeWidth: number
}

export interface EllipseEl extends BaseEl {
  type: 'ellipse'
  x: number
  y: number
  radiusX: number
  radiusY: number
  stroke: string
  strokeWidth: number
}

export interface ArrowEl extends BaseEl {
  type: 'arrow'
  points: number[]
  stroke: string
  strokeWidth: number
}

export interface TextEl extends BaseEl {
  type: 'text'
  x: number
  y: number
  text: string
  fontSize: number
  fill: string
}

export interface ImageEl extends BaseEl {
  type: 'image'
  x: number
  y: number
  width: number
  height: number
  src: string
}

export type DrawEl =
  | FreeEl
  | LineEl
  | RectEl
  | EllipseEl
  | ArrowEl
  | TextEl
  | ImageEl

export interface DrawingDoc {
  version: number
  width: number
  height: number
  layers: DrawLayer[]
  elements: DrawEl[]
}
