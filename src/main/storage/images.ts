import { nanoid } from 'nanoid'
import { join } from 'path'
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { mediaDir, mediaFilePath, uploadsDir } from './paths'

export interface SavedPanelImage {
  imagePath: string
  thumbnailPath: string
}

function dataUrlToBuffer(dataUrl: string): Buffer {
  const comma = dataUrl.indexOf(',')
  const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
  return Buffer.from(base64, 'base64')
}

/**
 * Persist a flattened panel image (full + thumbnail) supplied as data URLs.
 * Returns bare filenames stored under the media dir.
 */
export function savePanelImage(
  panelId: string,
  imageDataUrl: string,
  thumbDataUrl: string
): SavedPanelImage {
  const imageName = `${panelId}.png`
  const thumbName = `${panelId}.thumb.png`
  writeFileSync(mediaFilePath(imageName), dataUrlToBuffer(imageDataUrl))
  writeFileSync(mediaFilePath(thumbName), dataUrlToBuffer(thumbDataUrl))
  return { imagePath: imageName, thumbnailPath: thumbName }
}

export function saveUpload(dataUrl: string, ext = 'png'): string {
  const name = `${nanoid(12)}.${ext}`
  writeFileSync(join(uploadsDir(), name), dataUrlToBuffer(dataUrl))
  return join('uploads', name)
}

export function deletePanelMedia(imagePath: string | null, thumbPath: string | null): void {
  for (const p of [imagePath, thumbPath]) {
    if (!p) continue
    const full = mediaFilePath(p)
    if (existsSync(full)) rmSync(full, { force: true })
  }
}

/** Copy a panel's media files to a new panel id; returns the new filenames. */
export function copyPanelMedia(
  srcImagePath: string | null,
  srcThumbPath: string | null,
  destPanelId: string
): SavedPanelImage | null {
  if (!srcImagePath) return null
  const imageName = `${destPanelId}.png`
  const srcImage = mediaFilePath(srcImagePath)
  if (!existsSync(srcImage)) return null
  copyFileSync(srcImage, mediaFilePath(imageName))

  let thumbName = imageName
  if (srcThumbPath && existsSync(mediaFilePath(srcThumbPath))) {
    thumbName = `${destPanelId}.thumb.png`
    copyFileSync(mediaFilePath(srcThumbPath), mediaFilePath(thumbName))
  }
  return { imagePath: imageName, thumbnailPath: thumbName }
}

/** Read a media file as a data URL (used for export bundling). */
export function readMediaAsDataUrl(filename: string | null): string | null {
  if (!filename) return null
  const full = mediaFilePath(filename)
  if (!existsSync(full)) return null
  const buf = readFileSync(full)
  return `data:image/png;base64,${buf.toString('base64')}`
}

export function readMediaBuffer(filename: string | null): Buffer | null {
  if (!filename) return null
  const full = mediaFilePath(filename)
  if (!existsSync(full)) return null
  return readFileSync(full)
}

export { mediaDir }
