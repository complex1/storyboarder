import JSZip from 'jszip'
import type { ExportOptions } from '@shared/types'
import { labelFor, SHOT_TYPES, CAMERA_ANGLES, CAMERA_MOVEMENTS } from '@shared/constants'
import { readMediaBuffer } from '../storage/images'
import { selectPanels } from './select'
import { serializeProject } from './json'

export async function buildZip(options: ExportOptions): Promise<Buffer> {
  const { projectTitle, panels } = selectPanels(options)
  const zip = new JSZip()
  const images = zip.folder('images')!

  const manifest: string[] = [`# ${projectTitle}`, '']

  panels.forEach((item, i) => {
    const { panel, scene } = item
    const num = String(i + 1).padStart(3, '0')
    const buf = readMediaBuffer(panel.imagePath ?? panel.thumbnailPath)
    if (buf) images.file(`panel_${num}.png`, buf)

    manifest.push(`## Panel ${num}`)
    if (scene) manifest.push(`Scene: ${scene.title}`)
    manifest.push(`Shot: ${labelFor(SHOT_TYPES, panel.shotType)}`)
    manifest.push(`Camera: ${labelFor(CAMERA_ANGLES, panel.cameraAngle)}`)
    manifest.push(`Movement: ${labelFor(CAMERA_MOVEMENTS, panel.cameraMovement)}`)
    manifest.push(`Duration: ${panel.duration}s`)
    if (panel.action) manifest.push(`Action: ${panel.action}`)
    if (panel.dialogue) manifest.push(`Dialogue: ${panel.dialogue}`)
    manifest.push('')
  })

  zip.file('storyboard.md', manifest.join('\n'))

  const project = serializeProject(options.projectId)
  if (project) zip.file('project.json', JSON.stringify(project, null, 2))

  const arrayBuffer = await zip.generateAsync({ type: 'arraybuffer' })
  return Buffer.from(arrayBuffer)
}
