import type { FreeEl } from './types'
import { freeRenderProps } from './drawingDoc'

/** Map stylus pressure (0–1) to a usable width factor; mouse/touch use full pressure. */
export function samplePointerPressure(evt: PointerEvent): number {
  if (evt.pointerType === 'pen') {
    const p = evt.pressure
    // Some drivers report 0 while the pen is down — treat as medium pressure.
    if (p <= 0) return 0.55
    const min = 0.12
    return min + p * (1 - min)
  }
  return 1
}

export function hasVariedPressure(pressures: number[] | undefined, eps = 0.06): boolean {
  if (!pressures || pressures.length < 2) return false
  let min = pressures[0]
  let max = pressures[0]
  for (const p of pressures) {
    if (p < min) min = p
    if (p > max) max = p
  }
  return max - min > eps
}

/** Build a filled outline polygon for a variable-width freehand stroke. */
export function strokeOutlinePolygon(
  points: number[],
  pressures: number[],
  baseWidth: number
): number[] {
  const n = points.length / 2
  if (n === 0) return []
  if (n === 1) {
    const r = (baseWidth * (pressures[0] ?? 1)) / 2
    const x = points[0]
    const y = points[1]
    const seg = 8
    const poly: number[] = []
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2
      poly.push(x + Math.cos(a) * r, y + Math.sin(a) * r)
    }
    return poly
  }

  const left: number[] = []
  const right: number[] = []

  for (let i = 0; i < n; i++) {
    const x = points[i * 2]
    const y = points[i * 2 + 1]
    const radius = (baseWidth * (pressures[i] ?? 1)) / 2

    let dx = 0
    let dy = 1
    if (i < n - 1) {
      dx = points[(i + 1) * 2] - x
      dy = points[(i + 1) * 2 + 1] - y
    } else {
      dx = x - points[(i - 1) * 2]
      dy = y - points[(i - 1) * 2 + 1]
    }
    const len = Math.hypot(dx, dy) || 1
    const px = (-dy / len) * radius
    const py = (dx / len) * radius
    left.push(x + px, y + py)
    right.push(x - px, y - py)
  }

  const poly = [...left]
  for (let i = right.length - 2; i >= 0; i -= 2) poly.push(right[i], right[i + 1])
  return poly
}

export interface PressurePaint {
  fill: string
  opacity: number
  composite: GlobalCompositeOperation
  shadowColor?: string
  shadowBlur?: number
}

export function pressurePaint(el: FreeEl): PressurePaint {
  const p = freeRenderProps(el)
  return {
    fill: el.stroke,
    opacity: p.opacity,
    composite: el.erase ? 'destination-out' : 'source-over',
    shadowColor: p.shadowColor,
    shadowBlur: p.shadowBlur
  }
}
