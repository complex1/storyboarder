import { dialog } from 'electron'
import { writeFile } from 'fs/promises'
import type { ExportOptions, ExportResult } from '@shared/types'
import { buildPdf } from './pdf'
import { buildZip } from './zip'
import { serializeProject } from './json'
import { selectPanels } from './select'

function safeName(title: string): string {
  return (title || 'storyboard').replace(/[^a-z0-9-_ ]/gi, '').trim() || 'storyboard'
}

function dataUrlToBuffer(dataUrl: string): Buffer {
  const comma = dataUrl.indexOf(',')
  const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
  return Buffer.from(base64, 'base64')
}

export async function runExport(options: ExportOptions): Promise<ExportResult> {
  const { projectTitle } = selectPanels(options)
  const base = safeName(projectTitle)

  const extMap: Record<ExportOptions['format'], { ext: string; name: string }> = {
    png: { ext: 'png', name: 'PNG Image' },
    pdf: { ext: 'pdf', name: 'PDF Document' },
    json: { ext: 'json', name: 'JSON Project' },
    zip: { ext: 'zip', name: 'ZIP Archive' }
  }
  const { ext, name } = extMap[options.format]

  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Export Storyboard',
    defaultPath: `${base}.${ext}`,
    filters: [{ name, extensions: [ext] }]
  })
  if (canceled || !filePath) return { ok: false, canceled: true }

  try {
    let buffer: Buffer
    switch (options.format) {
      case 'pdf':
        buffer = buildPdf(options)
        break
      case 'zip':
        buffer = await buildZip(options)
        break
      case 'json': {
        const data = serializeProject(options.projectId)
        buffer = Buffer.from(JSON.stringify(data, null, 2), 'utf-8')
        break
      }
      case 'png': {
        if (!options.gridImage) {
          return { ok: false, error: 'No grid image was provided for PNG export.' }
        }
        buffer = dataUrlToBuffer(options.gridImage)
        break
      }
      default:
        return { ok: false, error: 'Unsupported format' }
    }
    await writeFile(filePath, buffer)
    return { ok: true, filePath }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) }
  }
}
