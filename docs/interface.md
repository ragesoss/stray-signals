# A small interface for live art

[Starting brief](../BRIEF.md) · [What the players provide](hosts.md)

For the shipped interface, start with the [v0.2.0 browser API](../release/README.md). Each host chooses how to turn events into timed pulses and values for `mountStudy`. The sections below document the original design sketch, development previews and the internal vocabulary of each drawing. The proposed cue and mapping types are exploratory.

## Three things that change independently

| Owner | Provides | Example |
| --- | --- | --- |
| Host adapter | Time, events and any continuous signals it can actually supply | A bass attack at 2.125 seconds |
| Mapping | A named interpretation of those signals | A bass attack brightens the upper light |
| Artwork adapter | A surface, a set of controls and a way to draw | A light that glows briefly when it receives a `flare` pulse |

The artwork names one pulse per light, for example `flare` and `reply`. A work declares its controls in its own vocabulary. A mapping binds those controls to available inputs. Save the work revision, mapping revision, parameters and seed together. The drawing should work with a slider or a recorded stream of synthetic values just as well as with a band. [ISF’s named inputs](https://docs.isf.video/ref_json.html#inputs) are a useful precedent.

## Host to mapping

```ts
type Cue =
  | { kind: "attack", id: string, t: number, part: string, strength?: number }
  | { kind: "beat", id: string, t: number, inBar?: number, bpm?: number }
  | { kind: "harmony", id: string, t: number, label?: string }

type Frame = {
  version: 0
  run: string
  t: number
  state: "running" | "paused" | "stopped"
  reset: boolean
  cues: readonly Cue[]
  values: Readonly<Record<string, number>>
  spectrum?: { t: number, profile: string, left: Float32Array, right: Float32Array }
}
```

- Use seconds on one estimated audible timeline per run. The host translates its clock once. Draw at `t`, regardless of refresh rate. A pause holds time. A musical rest lets time run.
- Buffer early cues. Deliver each once, ordered by time, on the first frame when due. Preserve simultaneous events. A late cue retains its time so a mapping can draw the remaining decay. Discard duplicates by run and cue ID.
- Start, seek, a clock jump or resuming after a long hidden interval sets `reset`. Clear stale cues and animation history. Refresh current values without replaying the backlog. Stop clears pending triggers. A new performance gets a new run ID.
- `part` identifies a source such as `bass`. `strength` is relative attack strength from 0 to 1. `inBar` counts from 1. Omit unknown fields. An absent value differs from zero. Do not promise pitch for every attack.
- Advertise available inputs before choosing a mapping. Name scalar values and document their units and range. A spectrum profile defines channel order, band edges or centres, amplitude scale and update rate. Supply the sample time as well. Keep optional data out of the frame until requested.

## Mapping to artwork

```ts
type Control =
  | { name: string, type: "pulse" }
  | { name: string, type: "number", min: number, max: number, initial: number }
  | { name: string, type: "spectrum", profile: string }

type Picture = {
  t: number
  reset: boolean
  state: Frame["state"]
  pulses: readonly { name: string, t: number, amount: number }[]
  values: Readonly<Record<string, number>>
  spectrum?: Frame["spectrum"]
}
type Mapping = {
  id: string
  required: readonly string[]
  optional: readonly string[]
  map(frame: Frame): Picture
}
type Work = {
  api: 0
  id: string
  controls: readonly Control[]
  mount(root: HTMLElement, options: {
    seed: number, reducedMotion: boolean, signal: AbortSignal
  }): Promise<{
    resize(widthCSS: number, heightCSS: number, pixelRatio: number): void
    draw(picture: Picture): void
    dispose(): void
  }>
}
```

Use a fresh mapping instance for each mount. Match its required signals against host capabilities (for example `attack:bass` or `spectrum:pulsr-v1`). Check the API version and control names before starting. If an optional signal disappears, release its control back to its resting value.

Mount into a dedicated element. The host schedules draws and owns playback. The mapping converts the frame to a picture, applying any smoothing in seconds. A work can use Canvas, a shader or its own local renderer. If a control lacks an input, use a documented fallback or explain why this mapping is unavailable.

On a switch, abort pending loads and discard stale completions. Dispose of listeners, workers, GPU resources and any private animation loop. Keep the current player usable if loading or drawing fails. A new work receives a reset and current values.

## One gesture in two players

These invented inputs represent two different host clocks. Both translate to a bass attack at 2.125 seconds.

| Source | Incoming example | Translation |
| --- | --- | --- |
| UD | `["bass", 42.125, 0.8]` on the page clock | Subtract the chosen run origin of 40 seconds |
| MC | `{"seq":17,"kind":"bass","t":2.125,"v":0.8}` on the conductor clock | Use the event time directly with a zero origin |

On the first draw at 2.150 seconds, either adapter can produce this frame with its own IDs.

```json
{
  "version": 0, "run": "example", "t": 2.15, "state": "running", "reset": false,
  "cues": [{"kind": "attack", "id": "17", "t": 2.125, "part": "bass", "strength": 0.8}],
  "values": {}
}
```

This fragment maps bass attacks to the upper light. A second binding can map UD’s guitar or MC’s melody to `reply`.

```ts
const bassLight: Mapping = {
  id: "bass-light-v0",
  required: ["attack:bass"],
  optional: [],
  map({ t, reset, state, cues }) {
    const pulses = cues.flatMap(cue =>
      cue.kind === "attack" && cue.part === "bass"
        ? [{ name: "flare", t: cue.t, amount: cue.strength ?? 0.5 }]
        : [])
    return { t, reset, state, pulses, values: {} }
  }
}
```

The host handles cue timing and deduplication before calling `map`. Here the pulse is already 25 ms old. For an exponential glow with a 400 ms decay, the extra brightness is `0.8 × exp(−0.025 / 0.4)`, about 0.752. A frame at 2.100 must show no pulse. At 2.550 the glow has fallen to about 0.276, even if the display missed every intervening frame. Replaying the same cue ID must never fire the pulse twice.


## Using the prototype

Import `band`, `synth`, `timeline` and `twoLights` from [signals.js](../signals.js) and `study` from [art.js](../art.js). The demo in [player.js](../player.js) owns its clock. This prototype shows how the gallery maps two different hosts onto the same internal signals.

```js
const frame = timeline(runId)
const mapping = twoLights('guitar')
const work = await study('Tidal').mount(root, {reducedMotion})
work.resize(root.clientWidth, root.clientHeight, devicePixelRatio)

// Each draw, with page times in seconds and a stable batch sequence
const cues = band(sequence, notes, origin)
work.draw(mapping.map(frame(now - origin, cues, state, reset)))
```

For Mode Collapse use `twoLights('melody')`, `synth(events)` and conductor time. Wait for the audible clock. Supply an empty array when there are no new events. Pause at a fixed time. Pass reset on discontinuities and resupply future events. Create a new timeline for each run. The prototype retains seen IDs until reset. Resize on surface changes and call `work.dispose()` on removal.

Tidal and Epicycle mount synchronously. The Gȧrt studies use the same pulses and a fixed seed. A worker draws the latest requested levels where OffscreenCanvas is available. Switching terminates the worker. Capability negotiation and spectrum inputs remain design proposals.


## SF12

[Mode Collapse](../mode-stage.js) passes the wheel’s time and only the pulses due on this frame. A held bass onset or a struck bass gives `flare`, a melody gives `reply`, and an arpeggio or glint gives `knock`. The optional `pitch` on these pulses is the pitch class in cents relative to the key. The gallery and band use just the first two pulses and omit pitch.

[The chamber](../chamber.js) advances along each path in arc length. It samples the moving tip at the cue time, ends the incoming path there and starts the outgoing paths from that point. A knock leaves the parent in flight. Coincident attacks share a vertex. If a worker misses a paint, the next picture retains all intervening pulses with their original times. A reset drops the old history and starts from the opening exposure.

[The plate](../sf12.js) caches each path’s bubble footprints and composites the visible portion in order of birth. After each flight ends its marks fade over several seconds. A busy passage shortens the memory of the plate and tightens the spirals. With reduced motion the opening exposure stays in place and only the ink brightness changes.

## Overtone

[Voice mappings](../voices.js) keep the beat separate from the attacks. Mode Collapse supplies one unswung `step` per sixteenth, the band supplies whole beats. The sun completes a circuit in 24 beats with a small vertical motion on each beat. After a missed burst, the clock extrapolates for up to two seconds. A transport reset clears the clock and all resonances.

| Gesture | Mode Collapse | String band |
| --- | --- | --- |
| Split the broad leaves | Bass and held bass | Bass |
| Move a knot among the middle strings | Melody | Fiddle or dobro |
| Sweep across fine strings | Arpeggios and glints | Banjo |
| Respace the strings and change the lens | Chord changes and stabs | Guitar |
| Open a narrow gap | Drum hits, with distinct kick and hat ranges | Mandolin |

The chord event carries harmonic context even when the pad is off. Pitch class influences where a gesture begins. Unpitched attacks take successive positions within their part. Muting a visual voice blocks new attacks and lets earlier ones ring out. Audio and the clock continue.

[The renderer](../overtone.js) samples both sides of each vibrating string. At rest string k has k leaves and receives a share of the paper proportional to 1/k. Refraction changes the spacing exponent and the strength of a radial displacement inside the sun. The displacement vanishes smoothly at the rim. At zero, both effects disappear while the sun and notes still move. Reduced motion holds the geometry and uses gentle changes in ink density.

## Aestus Lagoon

[The sea](../lagoon.js) uses the same [clock and five parts](../voices.js) as Overtone. Swell controls the underlying crests. Their movement continues through rests while the clock ticks. Bass sends a wave across the field with a 130 ms delay between ridges. Chords tilt and lift the water, melody throws a plume of foam, plucks skip along a crest and drum hits send smaller ripples apart. Reduced motion keeps the positions fixed and changes the tint.

## Substrate

[The drawing](../substrate.js) starts empty. A chord introduces a new pair of opposite cracks and sets the palette offset. Bass starts a long two-way seam. Melody takes a perpendicular from an older line. Plucks try three nearby branches, drums two. When there is no usable parent yet, an attack seeds a pair. Pitch class guides the starting angle or branch location. Strength affects speed and ink, and clock intervals set the overall growth speed.

Each tip stops at the page edge or another crack. A bass tip can start up to three subsequent generations, a chord tip two and a melody tip one. Earlier gestures can therefore keep growing after a visual voice is muted. The field is sampled in 60 steps per second, ordered by onset. When the sheet fills, a thin wash leaves a faint impression under the next one. Reduced motion draws complete paths on each attack and omits follow-on growth. Stop or a clock discontinuity clears the sheet.

## Flow

[Flow](../flow.js) accepts the five voices and clock. The `drift` control sets the speed of the ink. A chord, bass note or other attack can start a 4.8 second transition after a rest. `studyInfo('Flow').patterns` and `.rotation` give the exact names and default order. A string pins one, a list chooses an order and `{ from: 'Prominence', to: 'Spiral', mix: 0.4 }` sets an exact transition. See the [browser example](../release/README.md#flow).

Bass launches a group of particles into the current. Melody bends nearby paths, chords shift the large bends, plucks sweep a narrow band and percussion forks a group of trails. Pitch class places the attacks, and the clock sets how quickly ink travels. At zero Drift, gestures still play. Reduced motion holds the geometry and allows short accents and manual choices.

Each pattern supplies its own launch positions, 192 × 108 vector grid, acceleration, speed limit and brush. During a transition the renderer blends the two grids and launch positions before tracing new paths. Journey and Windblown interpolate the distances travelled before collision. Flōra adds a separate layer of vines. [Sources and differences from the prints](../upstream/flow/README.md).
