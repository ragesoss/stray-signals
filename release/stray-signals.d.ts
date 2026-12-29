export const version: string
export const studies: readonly [
  'SF12',
  'Tidal',
  'Epicycle',
  'Overtone',
  'Substrate',
  'Aestus Lagoon',
]
export type StudyName = (typeof studies)[number]

export type Pulse =
  | { name: 'clock'; t?: number; beats?: number }
  | {
      name: 'bass' | 'melody' | 'chord' | 'pluck' | 'drum'
      t?: number
      amount?: number
      /** Cents, 1200 per octave. */
      pitch?: number
      /** Seconds. */
      duration?: number
      source?: string
    }

export type Values = Partial<Record<'lens' | 'swell' | 'pigment', number>>

export interface StudyInfo {
  readonly name: StudyName
  readonly inputs: readonly Pulse['name'][]
  readonly credit: Readonly<{ artist: string; href: string }> | null
  readonly control: Readonly<{
    key: keyof Values
    label: string
    min: number
    max: number
    initial: number
  }> | null
}

export function studyInfo(name: StudyName): StudyInfo
export function studyInfo(name: string): StudyInfo | undefined

export interface StudyView {
  readonly canvas: HTMLCanvasElement
  /** Send each due pulse once on the host timeline. Pass null to reset. */
  frame(seconds: number | null, pulses?: readonly Pulse[], values?: Values): void
  dispose(): void
}

export function mountStudy(
  root: HTMLElement,
  name: StudyName,
  options?: { reducedMotion?: boolean; onError?: (error: unknown) => void },
): StudyView
