import { useEffect, useState, type JSX } from 'react'
import { Image as KonvaImage } from 'react-konva'
import type Konva from 'konva'
import type { ImageEl } from './types'

export function URLImage({
  el,
  draggable,
  onSelect,
  onChange,
  refCb
}: {
  el: ImageEl
  draggable: boolean
  onSelect: () => void
  onChange: (patch: Partial<ImageEl>) => void
  refCb?: (node: Konva.Image | null) => void
}): JSX.Element | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    const image = new window.Image()
    image.src = el.src
    image.onload = () => setImg(image)
  }, [el.src])

  if (!img) return null
  return (
    <KonvaImage
      ref={refCb}
      image={img}
      x={el.x}
      y={el.y}
      width={el.width}
      height={el.height}
      opacity={el.opacity}
      draggable={draggable}
      onMouseDown={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => onChange({ x: e.target.x(), y: e.target.y() })}
      onTransformEnd={(e) => {
        const node = e.target
        const scaleX = node.scaleX()
        const scaleY = node.scaleY()
        node.scaleX(1)
        node.scaleY(1)
        onChange({
          x: node.x(),
          y: node.y(),
          width: Math.max(10, node.width() * scaleX),
          height: Math.max(10, node.height() * scaleY)
        })
      }}
    />
  )
}
