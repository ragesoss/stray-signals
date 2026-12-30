import type { Pulse } from './stray-signals.js'

/** Sensitivity and strength of each voice, 0 to 2. Default 1. Set clock to 0 to withhold beats. */
export type Levels = Readonly<Partial<Record<Pulse['name'], number>>>

export interface Heard {
  /** Seconds on the timeline to pass to view.frame. */
  readonly time: number
  /** Attacks and beats that became due since the last read. Each is returned once. */
  readonly pulses: readonly Pulse[]
  /** Estimated tempo while attacks repeat regularly. */
  readonly bpm: number | null
}

export interface AudioSignals {
  /** Call in a user gesture, along with element.play(). */
  resume(): Promise<void>
  /** Read once per animation frame. */
  read(levels?: Levels): Heard
  /** Output volume, 0 to 1. The analysis is unaffected. */
  setVolume(value: number): void
  /** Forget recent sound. Seeking and changing the file do this automatically. */
  reset(): void
  dispose(): Promise<void>
}

export interface MicrophoneSignals {
  /** Seconds spent listening. Holds while stopped. */
  readonly time: number
  readonly active: boolean
  /**
   * Ask for the microphone. Resolves to the input's name, or undefined if stopped while waiting.
   * Rejects with the browser's getUserMedia error.
   */
  start(constraints?: MediaTrackConstraints): Promise<string | undefined>
  /** Release the device. A later start continues the same timeline. */
  stop(): Promise<void>
  /** Read once per animation frame. Level runs from 0 (digital silence) to 1. */
  read(levels?: Levels): Heard & { readonly level: number }
  /** Return the timeline to zero and learn the room again. */
  reset(): void
  dispose(): Promise<void>
}

/** Connect a media element to the speakers through a volume control. Create once per element. */
export function analyseAudio(element: HTMLMediaElement): AudioSignals
/** Create in a user gesture. Nothing is captured until start. onEnded runs if the device is lost. */
export function analyseMicrophone(onEnded?: () => void): MicrophoneSignals
