import type { LogoMark, LogoPaletteName, LogoValues, StudyView } from './stray-signals.js'

export const marks: readonly LogoMark[]
export const palettes: readonly LogoPaletteName[]
export function mountLogo(
  root: HTMLElement,
  options?: {
    values?: LogoValues
    reducedMotion?: boolean
    onError?: (error: unknown) => void
  },
): Pick<StudyView, 'canvas' | 'frame' | 'dispose'>
