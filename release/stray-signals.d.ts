export const version: string
export const studies: readonly [
  'SF12',
  'Glider',
  'In Passing',
  'Overtone',
  'Substrate',
  'Aestus Lagoon',
  'Entropy',
  'Harmonium',
  'Flow',
  'Reflections',
  'Harmongraph',
  'Licium',
  'Licium Waves',
  'Constraints',
  'Kaleidoblot',
  'Fractals',
  'Systems',
  'Pale Circles',
  'Rugae',
  'Awaking',
  'Orb2',
  'Rects Over',
  'Autobiography',
  'Autumn leaves composite',
  'Soundings',
  'Light & Ink',
  'The painted scroll',
]
export type StudyName = (typeof studies)[number]
export const collections: readonly [
  'Gȧrt',
  'Swirl',
  'Entropy',
  'Flow',
  'Circles',
  'Harmongraph',
  'Licium',
  'Constraints',
  'Kaleidoblot',
  'Fractals',
  'Systems',
  'Autumn leaves composite',
]
export type CollectionName = (typeof collections)[number]

/** One repeating lead line. At a shared onset the last pitch wins. */
export interface Melody {
  readonly beats: number
  readonly notes: readonly (readonly [beat: number, length: number, cents: number])[]
}

export interface MelodyInput {
  readonly written: Melody
  /** Line corresponding to the original work. Defaults to written. */
  readonly binding?: Melody
  /** Initial remembered take, with the same beat count as written. */
  readonly played?: Melody
  /** For a constant tempo starting at time zero. Otherwise supply position and length. */
  readonly secondsPerBeat?: number
}

export interface MelodyState {
  readonly written: Melody
  readonly binding: Melody
  readonly played: Melody
}

export type Pulse =
  | { name: 'clock'; t?: number; beats?: number; position?: number }
  | {
      name: 'bass' | 'melody' | 'chord' | 'pluck' | 'drum'
      t?: number
      amount?: number
      /** Cents, 1200 per octave. */
      pitch?: number
      /** Chord tones in cents. Light & Ink takes the first three. The painted scroll takes the root first. */
      tones?: readonly number[]
      /** Licium Waves only. Direction along the thread. */
      direction?: 'up' | 'down'
      /** Seconds. */
      duration?: number
      /** Melody and clock. Beats since playback began, including previous passes. */
      position?: number
      /** Melody. Musical length in beats, independent of ringing time. */
      length?: number
      source?: string
    }

export type EntropyPattern =
  | 'Accretion'
  | 'Stains'
  | 'Mitosis'
  | 'Halo'
  | 'Separation'
  | 'Butterfly'
  | 'Bloom'
  | 'Friction'
  | 'Echoes'
  | 'Bubblegum'
export type FlowPattern =
  | 'Turbulence'
  | 'Journey'
  | 'Prominence'
  | 'Spill'
  | 'Spiral'
  | 'Windblown'
  | 'Echoes'
  | 'Flōra'
export type HarmongraphPattern = 'HA' | 'HB' | 'HC' | 'HD' | 'HE' | 'HF' | 'HG' | 'HH'
export type ConstraintsPattern = 'p1' | 'p2' | 'p3' | 'p4' | 'p5' | 'p6' | 'p7' | 'p8'
export type KaleidoblotPattern = 'p1' | 'p2' | 'p3' | 'p4' | 'p5' | 'p6'
export type FractalsPattern = 'Candle flame' | 'Ornaments' | 'Scars'
export type AutumnPattern =
  | 'Equal parts'
  | 'Siblings'
  | 'Sixteenths'
  | 'Embers'
  | 'Focus'
  | 'Ensemble'
  | 'Surfacing'
export type AutumnKnob = 'hang' | 'lean' | 'key' | 'thin' | 'focus' | 'every' | 'soft'
export type AutumnTuning = Readonly<{
  dial: Readonly<{ key: 'photos'; from: 'Abstract'; to: 'Photos'; initial: 0.5 }>
  knobs: Readonly<Record<AutumnKnob, Readonly<{ label: string; about: string; max: 1 }>>>
  presets: Readonly<Record<AutumnPattern, Readonly<Record<AutumnKnob, number>>>>
}>
export type SystemsPattern =
  | 'Geomorphology'
  | 'Phytology'
  | 'Papyrology'
  | 'Urbanism'
  | 'Electronics'
  | 'Manufacturing'
  | 'Engineering'
  | 'Epidemiology'
  | 'Hematology'
  | 'Theology'
type Choice<P> = P | readonly P[] | { from: P; to: P; mix: number }
/** Two or more distinct pitch classes in cents per print. */
type ChordChoice<P extends string> = {
  chords: Readonly<Partial<Record<P, readonly number[]>>>
  /** Steer from the current chord mixture to a named print. */
  to?: P
  /** Host-controlled fraction from 0 (live blend) to 1 (one print). */
  mix?: number
}
export type PatternChoice =
  | Choice<EntropyPattern>
  | ChordChoice<EntropyPattern>
  | ChordChoice<KaleidoblotPattern>
  | Choice<FlowPattern>
  | Choice<HarmongraphPattern>
  | Choice<ConstraintsPattern>
  | Choice<KaleidoblotPattern>
  | Choice<FractalsPattern>
  | Choice<SystemsPattern>
  | Choice<AutumnPattern>
type ControlKey = 'lens' | 'swell' | 'pigment' | 'drift' | 'breadth'
type Control<K extends string> = Readonly<{
  key: K
  label: string
  min: number
  max: number
  initial: number
}>
export type LogoMark = 'm' | 's' | 'pair'
export type LogoPaletteName = 'triad' | 'complement' | 'quarter' | 'split' | 'fifths' | 'tonal'
/** Three display colours in #RGB or #RRGGBB. The root also colours the unison dot. */
export type LogoTrio = readonly [root: string, third: string, fifth: string]
export type LogoPalette = LogoPaletteName | LogoTrio | { rgb: LogoTrio; cmyk: LogoTrio }
export type LogoValues = {
  /** Light & Ink. Defaults to the joined marks. */
  mark?: LogoMark
  /** Defaults to triad. Custom colours stay fixed when the key changes. */
  palette?: LogoPalette
  /** Both gives the M light and the S ink. */
  medium?: 'rgb' | 'cmyk' | 'both'
  /** Pitch class in semitones, C = 0. Default A = 9. */
  tonic?: number
  /** Pitches and chord tones use cents from the tonic instead of C. Default false. */
  relativePitch?: boolean
  /** Omit the ground for a host header. Default false. */
  transparent?: boolean
  /** Hold opening colours until the join. Default true. */
  holdVoices?: boolean
}
export type Values = LogoValues & Partial<Record<ControlKey, number>> & {
  /** Autumn leaves composite only. Each setting ranges from 0 to 1. */
  tune?: Partial<Record<AutumnKnob | 'photos', number>>
  /** The painted scroll. Choose by phrase, by chord, or hold a palette index. */
  colorBy?: 'phrase' | 'chord' | 0 | 1 | 2 | 3
  /** The painted scroll. Four palette names from MetBrewer, MoMAColors or PNWColors. */
  scrollPalettes?: readonly [string, string, string, string]
  /** Soundings takes an island name up to 100 characters. The painted scroll takes 1–9 digits. */
  seed?: string
  /** Soundings only. Hold the finished print with live voices. */
  hold?: boolean
  /** Soundings only. Pin any construction stage in seconds from 0 to 22. */
  position?: number
  /** Kaleidoblot only. Let the melody move the mirror center. Default false. */
  movingCenter?: boolean
  /** Kaleidoblot only. Allow zoom with the print and melody. Default true. */
  zoom?: boolean
  /** Entropy only. Depth of note-driven deformation, 0 to 1.5. Default 1. */
  response?: number
  /** Entropy only. Additional bend on melody attacks, 0 to 1.5. Default 1. */
  melodyDepth?: number
  /** Swirl only. Pitch classes in cents, octave equivalent. Omit to keep the original rules. */
  stablePitches?: readonly number[]
  /** Allowed distance in cents from a stable pitch, inclusive. Default 25. */
  tolerance?: number
  turned?: boolean
  focus?: 3 | 4 | 5 | 6
  pencil?: 1 | 2 | 3
  pattern?: PatternChoice
  direction?: 'in' | 'out'
}

export interface CodeFile {
  readonly name: string
  readonly language: string
  readonly lines: number
  readonly href: string
}
export interface CodeSummary {
  /** Physical lines in the selected files, including comments and blank lines. */
  readonly lines: number
  readonly byLanguage: Readonly<Record<string, number>>
  readonly files: readonly CodeFile[]
}
export interface Placard {
  /** Separate links for works with several contributing artists and projects. */
  readonly sources?: readonly Readonly<{ role: string; name: string; href: string }>[]
  readonly title: string
  readonly artist: string
  /** Parent collection. Null for a collection itself or an independent work. */
  readonly collection: CollectionName | null
  readonly href: string
  /** A documented artwork date or a dated source revision, when known. */
  readonly date: Readonly<{ value: string; kind: 'artwork' | 'source'; href: string }> | null
  readonly description: string
  /** How the Stray Signals adaptation responds to music. */
  readonly response: string
  readonly code: Readonly<{
    original: CodeSummary
    adaptation: CodeSummary
    /** The counted Stray Signals modules also draw other pieces. */
    shared: boolean
  }>
}
export interface CollectionInfo {
  readonly name: CollectionName
  readonly placard: Placard
  readonly pieces: readonly (
    | Readonly<{ study: 'Entropy'; pattern: EntropyPattern; placard: Placard }>
    | Readonly<{ study: 'Flow'; pattern: FlowPattern; placard: Placard }>
    | Readonly<{ study: 'Harmongraph'; pattern: HarmongraphPattern; placard: Placard }>
    | Readonly<{ study: 'Constraints'; pattern: ConstraintsPattern; placard: Placard }>
    | Readonly<{ study: 'Kaleidoblot'; pattern: KaleidoblotPattern; placard: Placard }>
    | Readonly<{ study: 'Fractals'; pattern: FractalsPattern; placard: Placard }>
    | Readonly<{ study: 'Autumn leaves composite'; pattern: AutumnPattern; placard: Placard }>
    | Readonly<{ study: 'Systems'; pattern: SystemsPattern; placard: Placard }>
    | Readonly<{
        study: Exclude<
          StudyName,
          | 'Entropy'
          | 'Flow'
          | 'Harmongraph'
          | 'Constraints'
          | 'Kaleidoblot'
          | 'Fractals'
          | 'Systems'
          | 'Autumn leaves composite'
        >
        pattern?: never
        placard: Placard
      }>
  )[]
}
export function collectionInfo(name: CollectionName): CollectionInfo
export function collectionInfo(name: string): CollectionInfo | undefined
export function placardFor(name: StudySelection): Placard
export function placardFor(name: 'Flow', pattern: FlowPattern): Placard
export function placardFor(name: 'Entropy', pattern: EntropyPattern): Placard
export function placardFor(name: 'Harmongraph', pattern: HarmongraphPattern): Placard
export function placardFor(name: 'Constraints', pattern: ConstraintsPattern): Placard
export function placardFor(name: 'Kaleidoblot', pattern: KaleidoblotPattern): Placard
export function placardFor(name: 'Fractals', pattern: FractalsPattern): Placard
export function placardFor(name: 'Autumn leaves composite', pattern: AutumnPattern): Placard
export function placardFor(name: 'Systems', pattern: SystemsPattern): Placard
export function placardFor(name: string, pattern?: string): Placard | undefined

export type PatternName =
  | EntropyPattern
  | FlowPattern
  | HarmongraphPattern
  | ConstraintsPattern
  | KaleidoblotPattern
  | FractalsPattern
  | SystemsPattern
  | AutumnPattern

export interface StudyInfo {
  readonly supportsMelody: boolean
  readonly tuning?: AutumnTuning
  readonly name: StudyName
  readonly placard: Placard
  readonly patternPlacards?: Readonly<Partial<Record<PatternName, Placard>>>
  readonly marks?: readonly LogoMark[]
  readonly palettes?: readonly LogoPaletteName[]
  readonly patterns?: readonly PatternName[]
  readonly rotation?: readonly PatternName[]
  readonly directions?: readonly ('up' | 'down')[]
  readonly inputs: readonly Pulse['name'][]
  readonly credit: Readonly<{
    artist: string
    work: string
    collection?: CollectionName
    href: string
    relation: 'interpretation' | 'adaptation' | 'original'
    text: string
    implementation: string
    photographs?: Readonly<{ album: string; sources: readonly string[] }>
    sourceLicense: Readonly<{ status: 'published'; spdx: string; href?: string }> | null
  }>
  /** Primary slider, retained for hosts that present one control. */
  readonly control: Control<ControlKey> | null
  readonly controls: readonly Control<ControlKey | 'response' | 'melodyDepth'>[]
}

type StudySelection = StudyName | 'Tidal' | 'Epicycle'
type PatternStudy<P extends string> = Omit<
  StudyInfo,
  'patterns' | 'patternPlacards' | 'rotation'
> & {
  readonly patterns: readonly P[]
  readonly patternPlacards: Readonly<Record<P, Placard>>
  readonly rotation: readonly P[]
}
export function studyInfo(name: 'Light & Ink'): StudyInfo & {
  readonly marks: readonly LogoMark[]
  readonly palettes: readonly LogoPaletteName[]
}
export function studyInfo(name: 'Flow'): PatternStudy<FlowPattern>
export function studyInfo(name: 'Entropy'): PatternStudy<EntropyPattern>
export function studyInfo(name: 'Harmongraph'): PatternStudy<HarmongraphPattern>
export function studyInfo(name: 'Constraints'): PatternStudy<ConstraintsPattern>
export function studyInfo(name: 'Kaleidoblot'): PatternStudy<KaleidoblotPattern>
export function studyInfo(name: 'Fractals'): PatternStudy<FractalsPattern>
export function studyInfo(
  name: 'Autumn leaves composite',
): PatternStudy<AutumnPattern> & { readonly tuning: AutumnTuning }
export function studyInfo(name: 'Systems'): PatternStudy<SystemsPattern>
export function studyInfo(name: StudySelection): StudyInfo
export function studyInfo(name: string): StudyInfo | undefined

export interface StudyView {
  readonly canvas: HTMLCanvasElement
  /** Current score and remembered take. Null without a supported melody input. */
  readonly melody: MelodyState | null
  /** Replace the score and reset the memory, or pass null to disconnect it. */
  setMelody(input: MelodyInput | null): void
  /** Positive pattern weights of the last displayed frame, empty before paint or without patterns. */
  readonly blend: readonly Readonly<{ pattern: PatternName; weight: number }>[]
  /** Send each due pulse once on the host timeline. Pass null to reset. */
  frame(seconds: number | null, pulses?: readonly Pulse[], values?: Values): void
  dispose(): void
}

export function mountStudy(
  root: HTMLElement,
  name: StudySelection,
  options?: {
    values?: Values
    melody?: MelodyInput
    reducedMotion?: boolean
    /** Playback fits supported drawings to the display. Full keeps the original print sizes. */
    quality?: 'full' | 'playback'
    /** Override rendering for Kaleidoblot, Entropy, Flow, Fractals, Pale Circles and Orb2. WebGL 2 falls back to Canvas. */
    renderer?: 'canvas' | 'webgl2'
    onError?: (error: unknown) => void
  },
): StudyView
