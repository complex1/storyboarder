import type { StorytellerApi } from './index'

declare global {
  interface Window {
    api: StorytellerApi
  }
}

export {}
