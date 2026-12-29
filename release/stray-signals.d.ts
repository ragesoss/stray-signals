export const version: string
export const studies: readonly [
  'SF12',
  'Tidal',
  'Epicycle',
  'Overtone',
  'Substrate',
  'Aestus Lagoon',
  'Flow',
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

export type FlowPattern =
  | 'Turbulence'
  | 'Journey'
  | 'Prominence'
  | 'Spill'
  | 'Spiral'
  | 'Windblown'
  | 'Echoes'
  | 'Flōra'
export type PatternChoice =
  | FlowPattern
  | readonly FlowPattern[]
  | { from: FlowPattern; to: FlowPattern; mix: number }
type ControlKey = 'lens' | 'swell' | 'pigment' | 'drift'
export type Values = Partial<Record<ControlKey, number>> & { pattern?: PatternChoice }

export interface StudyInfo {
  readonly name: StudyName
  readonly inputs: readonly Pulse['name'][]
  readonly patterns?: readonly FlowPattern[]
  readonly rotation?: readonly FlowPattern[]
  readonly credit: Readonly<{
    artist: string
    href: string
    text?: string
    work?: string
    relation?: 'adaptation'
    implementation?: string
    sourceLicense?: Readonly<{ status: 'published'; spdx: string }>
  }> | null
  readonly control: Readonly<{
    key: ControlKey
    label: string
    min: number
    max: number
    initial: number
  }> | null
}

export function studyInfo(
  name: 'Flow',
): StudyInfo & {
  readonly patterns: readonly FlowPattern[]
  readonly rotation: readonly FlowPattern[]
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
  options?: { values?: Values; reducedMotion?: boolean; onError?: (error: unknown) => void },
): StudyView
