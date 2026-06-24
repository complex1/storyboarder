import type { AspectRatio } from './types'

export interface Option {
  value: string
  label: string
}

export const SHOT_TYPES: Option[] = [
  { value: 'extreme-wide-shot', label: 'Extreme Wide Shot' },
  { value: 'wide-shot', label: 'Wide Shot' },
  { value: 'full-shot', label: 'Full Shot' },
  { value: 'medium-shot', label: 'Medium Shot' },
  { value: 'close-up', label: 'Close-up' },
  { value: 'extreme-close-up', label: 'Extreme Close-up' },
  { value: 'over-the-shoulder', label: 'Over-the-shoulder' },
  { value: 'point-of-view', label: 'Point-of-view' },
  { value: 'two-shot', label: 'Two-shot' },
  { value: 'insert-shot', label: 'Insert Shot' },
  { value: 'cutaway-shot', label: 'Cutaway Shot' }
]

export const CAMERA_ANGLES: Option[] = [
  { value: 'eye-level', label: 'Eye Level' },
  { value: 'high-angle', label: 'High Angle' },
  { value: 'low-angle', label: 'Low Angle' },
  { value: 'top-view', label: 'Top View' },
  { value: 'side-view', label: 'Side View' },
  { value: 'front-view', label: 'Front View' },
  { value: 'back-view', label: 'Back View' },
  { value: 'dutch-angle', label: 'Dutch Angle' },
  { value: 'birds-eye-view', label: "Bird's-eye View" },
  { value: 'worms-eye-view', label: "Worm's-eye View" }
]

export const CAMERA_MOVEMENTS: Option[] = [
  { value: 'static', label: 'Static' },
  { value: 'pan-left', label: 'Pan Left' },
  { value: 'pan-right', label: 'Pan Right' },
  { value: 'tilt-up', label: 'Tilt Up' },
  { value: 'tilt-down', label: 'Tilt Down' },
  { value: 'zoom-in', label: 'Zoom In' },
  { value: 'zoom-out', label: 'Zoom Out' },
  { value: 'dolly-in', label: 'Dolly In' },
  { value: 'dolly-out', label: 'Dolly Out' },
  { value: 'follow-shot', label: 'Follow Shot' },
  { value: 'handheld', label: 'Handheld' }
]

export const TRANSITIONS: Option[] = [
  { value: 'cut', label: 'Cut' },
  { value: 'fade', label: 'Fade' },
  { value: 'dissolve', label: 'Dissolve' },
  { value: 'wipe', label: 'Wipe' },
  { value: 'match-cut', label: 'Match Cut' },
  { value: 'smash-cut', label: 'Smash Cut' }
]

export interface AspectPreset {
  value: AspectRatio
  label: string
  hint: string
  ratio: number
}

export const ASPECT_PRESETS: AspectPreset[] = [
  { value: '16:9', label: '16:9', hint: 'YouTube / Film', ratio: 16 / 9 },
  { value: '9:16', label: '9:16', hint: 'Reels / Shorts', ratio: 9 / 16 },
  { value: '1:1', label: '1:1', hint: 'Instagram Post', ratio: 1 },
  { value: '4:3', label: '4:3', hint: 'Classic', ratio: 4 / 3 },
  { value: 'custom', label: 'Custom', hint: 'Custom Size', ratio: 16 / 9 }
]

export function labelFor(options: Option[], value: string): string {
  return options.find((o) => o.value === value)?.label ?? value
}

export function aspectRatioValue(
  aspectRatio: AspectRatio,
  customWidth?: number | null,
  customHeight?: number | null
): number {
  if (aspectRatio === 'custom' && customWidth && customHeight) {
    return customWidth / customHeight
  }
  return ASPECT_PRESETS.find((p) => p.value === aspectRatio)?.ratio ?? 16 / 9
}

export const DEFAULT_DRAW_WIDTH = 1280
