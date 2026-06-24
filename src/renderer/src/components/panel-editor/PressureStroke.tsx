import { type JSX } from 'react'
import { Shape } from 'react-konva'
import type { FreeEl } from './types'
import { pressurePaint, strokeOutlinePolygon } from './pressureUtils'

export function PressureStroke({ el }: { el: FreeEl }): JSX.Element {
  const pressures = el.pressures ?? []

  return (
    <Shape
      listening={false}
      sceneFunc={(ctx, shape) => {
        const paint = pressurePaint(el)
        const poly = strokeOutlinePolygon(el.points, pressures, el.strokeWidth)
        if (poly.length < 4) return

        ctx.save()
        ctx.globalCompositeOperation = paint.composite
        ctx.globalAlpha = paint.opacity
        if (paint.shadowColor && paint.shadowBlur) {
          ctx.shadowColor = paint.shadowColor
          ctx.shadowBlur = paint.shadowBlur
        }
        ctx.beginPath()
        ctx.moveTo(poly[0], poly[1])
        for (let i = 2; i < poly.length; i += 2) ctx.lineTo(poly[i], poly[i + 1])
        ctx.closePath()
        ctx.fillStyle = paint.fill
        ctx.fill()
        ctx.restore()
        ctx.fillStrokeShape(shape)
      }}
    />
  )
}
