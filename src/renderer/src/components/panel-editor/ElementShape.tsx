import { type JSX } from 'react'
import { Line, Ellipse, Arrow, Text, Rect } from 'react-konva'
import type Konva from 'konva'
import type { DrawEl } from './types'
import { freeRenderProps } from './drawingDoc'
import { hasVariedPressure } from './pressureUtils'
import { commitAbsoluteDrag, commitRelativeDrag } from './konvaDrag'
import { PressureStroke } from './PressureStroke'
import { URLImage } from './URLImage'

export function ElementShape({
  el,
  selectable,
  onSelect,
  onChange,
  registerRef
}: {
  el: DrawEl
  selectable: boolean
  onSelect: (id: string) => void
  onChange: (id: string, patch: Partial<DrawEl>) => void
  registerRef: (id: string, node: Konva.Node | null) => void
}): JSX.Element | null {
  const refCb = (node: Konva.Node | null): void => registerRef(el.id, node)
  const select = (): void => {
    if (selectable) onSelect(el.id)
  }

  if (el.type === 'free') {
    if (el.pressureSensitive && el.pressures?.length) {
      return <PressureStroke el={el} />
    }
    if (el.pressures && hasVariedPressure(el.pressures)) {
      return <PressureStroke el={el} />
    }
    const p = freeRenderProps(el)
    return (
      <Line
        points={el.points}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth}
        opacity={p.opacity}
        tension={p.tension}
        lineCap={p.lineCap}
        lineJoin={p.lineJoin}
        dash={p.dash}
        shadowColor={p.shadowColor}
        shadowBlur={p.shadowBlur}
        listening={false}
        globalCompositeOperation={el.erase ? 'destination-out' : 'source-over'}
      />
    )
  }

  if (el.type === 'line') {
    return (
      <Line
        ref={refCb}
        points={el.points}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth}
        opacity={el.opacity}
        lineCap="round"
        draggable={selectable}
        onMouseDown={select}
        onTap={select}
        onDragEnd={(e) => {
          const { dx, dy } = commitRelativeDrag(e.target)
          onChange(el.id, { points: el.points.map((v, i) => v + (i % 2 === 0 ? dx : dy)) })
        }}
      />
    )
  }

  if (el.type === 'arrow') {
    return (
      <Arrow
        ref={refCb}
        points={el.points}
        stroke={el.stroke}
        fill={el.stroke}
        strokeWidth={el.strokeWidth}
        opacity={el.opacity}
        pointerLength={el.strokeWidth * 3}
        pointerWidth={el.strokeWidth * 3}
        draggable={selectable}
        onMouseDown={select}
        onTap={select}
        onDragEnd={(e) => {
          const { dx, dy } = commitRelativeDrag(e.target)
          onChange(el.id, { points: el.points.map((v, i) => v + (i % 2 === 0 ? dx : dy)) })
        }}
      />
    )
  }

  if (el.type === 'rect') {
    return (
      <Rect
        ref={refCb}
        x={el.x}
        y={el.y}
        width={el.width}
        height={el.height}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth}
        opacity={el.opacity}
        draggable={selectable}
        onMouseDown={select}
        onTap={select}
        onDragEnd={(e) => {
          const pos = commitAbsoluteDrag(e.target, el.x, el.y)
          onChange(el.id, pos)
        }}
        onTransformEnd={(e) => {
          const node = e.target
          const sx = node.scaleX()
          const sy = node.scaleY()
          node.scaleX(1)
          node.scaleY(1)
          const pos = commitAbsoluteDrag(node, el.x, el.y)
          onChange(el.id, {
            ...pos,
            width: Math.max(5, node.width() * sx),
            height: Math.max(5, node.height() * sy)
          })
        }}
      />
    )
  }

  if (el.type === 'ellipse') {
    return (
      <Ellipse
        ref={refCb}
        x={el.x}
        y={el.y}
        radiusX={el.radiusX}
        radiusY={el.radiusY}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth}
        opacity={el.opacity}
        draggable={selectable}
        onMouseDown={select}
        onTap={select}
        onDragEnd={(e) => {
          const pos = commitAbsoluteDrag(e.target, el.x, el.y)
          onChange(el.id, pos)
        }}
        onTransformEnd={(e) => {
          const node = e.target
          const sx = node.scaleX()
          const sy = node.scaleY()
          node.scaleX(1)
          node.scaleY(1)
          const pos = commitAbsoluteDrag(node, el.x, el.y)
          onChange(el.id, {
            ...pos,
            radiusX: Math.max(3, el.radiusX * sx),
            radiusY: Math.max(3, el.radiusY * sy)
          })
        }}
      />
    )
  }

  if (el.type === 'text') {
    return (
      <Text
        ref={refCb}
        x={el.x}
        y={el.y}
        text={el.text}
        fontSize={el.fontSize}
        fill={el.fill}
        opacity={el.opacity}
        draggable={selectable}
        onMouseDown={select}
        onTap={select}
        onDblClick={() => {
          const value = window.prompt('Edit text:', el.text)
          if (value !== null) onChange(el.id, { text: value })
        }}
        onDragEnd={(e) => {
          const pos = commitAbsoluteDrag(e.target, el.x, el.y)
          onChange(el.id, pos)
        }}
        onTransformEnd={(e) => {
          const node = e.target
          const sx = node.scaleX()
          node.scaleX(1)
          node.scaleY(1)
          const pos = commitAbsoluteDrag(node, el.x, el.y)
          onChange(el.id, { ...pos, fontSize: Math.max(8, el.fontSize * sx) })
        }}
      />
    )
  }

  if (el.type === 'image') {
    return (
      <URLImage
        el={el}
        draggable={selectable}
        onSelect={select}
        onChange={(patch) => onChange(el.id, patch)}
        refCb={refCb}
      />
    )
  }

  return null
}
