import { jsPDF } from 'jspdf'
import type { ExportOptions } from '@shared/types'
import { labelFor, SHOT_TYPES, CAMERA_ANGLES } from '@shared/constants'
import { readMediaAsDataUrl } from '../storage/images'
import { selectPanels } from './select'

const MARGIN = 36
const GAP = 18

/** Build a storyboard PDF and return it as a Buffer. */
export function buildPdf(options: ExportOptions): Buffer {
  const { projectTitle, panels } = selectPanels(options)
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()

  const perPage = options.panelsPerPage
  const cols = perPage === 2 ? 1 : 2
  const rows = perPage === 2 ? 2 : perPage === 4 ? 2 : 3

  const contentTop = MARGIN + 28
  const cellW = (pageW - MARGIN * 2 - GAP * (cols - 1)) / cols
  const cellH = (pageH - contentTop - MARGIN - GAP * (rows - 1)) / rows

  let pageStarted = false
  let indexOnPage = 0

  const drawHeader = (): void => {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14)
    doc.text(projectTitle || 'Storyboard', MARGIN, MARGIN + 6)
    doc.setDrawColor(210)
    doc.line(MARGIN, MARGIN + 14, pageW - MARGIN, MARGIN + 14)
  }

  panels.forEach((item, i) => {
    if (indexOnPage === 0) {
      if (pageStarted) doc.addPage()
      pageStarted = true
      drawHeader()
    }

    const col = indexOnPage % cols
    const row = Math.floor(indexOnPage / cols)
    const x = MARGIN + col * (cellW + GAP)
    const y = contentTop + row * (cellH + GAP)

    drawCell(doc, x, y, cellW, cellH, item, options, i)

    indexOnPage++
    if (indexOnPage >= perPage) indexOnPage = 0
  })

  if (!pageStarted) {
    drawHeader()
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text('No panels to export.', MARGIN, contentTop + 20)
  }

  const arrayBuffer = doc.output('arraybuffer')
  return Buffer.from(arrayBuffer)
}

function drawCell(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  item: ReturnType<typeof selectPanels>['panels'][number],
  options: ExportOptions,
  globalIndex: number
): void {
  const { panel, scene } = item
  doc.setDrawColor(200)
  doc.setFillColor(248, 248, 248)
  doc.roundedRect(x, y, w, h, 4, 4, 'S')

  const pad = 8
  let cursorY = y + pad

  // Title row: panel number + scene
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  const numberLabel = `Panel ${String(globalIndex + 1).padStart(2, '0')}`
  doc.text(numberLabel, x + pad, cursorY + 6)
  if (options.includeSceneTitles && scene) {
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(120)
    doc.text(scene.title || 'Scene', x + w - pad, cursorY + 6, { align: 'right' })
    doc.setTextColor(0)
  }
  cursorY += 16

  // Image area
  const imgAreaH = options.includeNotes ? h * 0.52 : h * 0.78
  const imgAreaW = w - pad * 2
  const dataUrl = readMediaAsDataUrl(panel.thumbnailPath ?? panel.imagePath)
  doc.setFillColor(255, 255, 255)
  doc.rect(x + pad, cursorY, imgAreaW, imgAreaH, 'F')
  if (dataUrl) {
    try {
      doc.addImage(dataUrl, 'PNG', x + pad, cursorY, imgAreaW, imgAreaH, undefined, 'FAST')
    } catch {
      // ignore malformed image
    }
  } else {
    doc.setTextColor(180)
    doc.setFontSize(8)
    doc.text('No sketch', x + w / 2, cursorY + imgAreaH / 2, { align: 'center' })
    doc.setTextColor(0)
  }
  doc.setDrawColor(220)
  doc.rect(x + pad, cursorY, imgAreaW, imgAreaH, 'S')
  cursorY += imgAreaH + 10

  // Meta line
  doc.setFontSize(7.5)
  doc.setTextColor(90)
  const meta: string[] = [
    labelFor(SHOT_TYPES, panel.shotType),
    labelFor(CAMERA_ANGLES, panel.cameraAngle)
  ]
  if (options.includeDurations) meta.push(`${panel.duration}s`)
  doc.text(meta.join('  -  '), x + pad, cursorY)
  doc.setTextColor(0)
  cursorY += 12

  if (options.includeNotes) {
    doc.setFontSize(8)
    const textW = w - pad * 2
    const lines: string[] = []
    if (panel.action) lines.push(`Action: ${panel.action}`)
    if (panel.dialogue) lines.push(`Dialogue: ${panel.dialogue}`)
    const wrapped = doc.splitTextToSize(lines.join('\n'), textW)
    const maxLines = Math.max(1, Math.floor((y + h - cursorY - pad) / 10))
    doc.text(wrapped.slice(0, maxLines), x + pad, cursorY + 2)
  }
}
