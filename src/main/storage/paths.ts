import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'

/** Root directory that holds all panel images, thumbnails and uploads. */
export function mediaDir(): string {
  const dir = join(app.getPath('userData'), 'media')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
}

export function uploadsDir(): string {
  const dir = join(mediaDir(), 'uploads')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
}

export function mediaFilePath(filename: string): string {
  return join(mediaDir(), filename)
}
