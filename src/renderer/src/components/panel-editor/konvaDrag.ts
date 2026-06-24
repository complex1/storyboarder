import type Konva from 'konva'

/** Stage zoom is applied on the Stage node; compensate drag deltas so items track the cursor. */
export function stageScale(node: Konva.Node): number {
  return node.getStage()?.scaleX() ?? 1
}

/** Convert a drag delta (node-local) to design-space delta. */
export function scaledDragDelta(node: Konva.Node, dx: number, dy: number): { dx: number; dy: number } {
  const s = stageScale(node)
  return { dx: dx / s, dy: dy / s }
}

/** Commit an absolute-position drag (rect, text, image). */
export function commitAbsoluteDrag(
  node: Konva.Node,
  originX: number,
  originY: number
): { x: number; y: number } {
  const s = stageScale(node)
  const x = originX + (node.x() - originX) / s
  const y = originY + (node.y() - originY) / s
  node.position({ x, y })
  return { x, y }
}

/** Commit a relative drag offset (line, arrow) and reset the node position. */
export function commitRelativeDrag(node: Konva.Node): { dx: number; dy: number } {
  const { dx, dy } = scaledDragDelta(node, node.x(), node.y())
  node.position({ x: 0, y: 0 })
  return { dx, dy }
}
