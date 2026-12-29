# From a note to a mark

[Usage guide](usage.md) · [Browser API](../release/README.md) · [Player examples](hosts.md)

A **study** is a drawing you can play. The **host** is the app that knows what is happening in the music. A **pulse** is a timed event the host chooses to share with a study. To see the same pulses reach three drawings, run [One phrase, three drawings](usage.md#try-the-gallery) and read its [source](phrase.html).

## One gesture in two players

Imagine a bass note 2.125 seconds into a performance. Two different players can report it in different ways. These example times illustrate the conversion.

| Player | What the player knows | What its adapter does |
| --- | --- | --- |
| Ugly Duckling String Band | A bass attack at 42.125 seconds on the page clock, strength 0.8 | Subtract the performance start at 40 seconds. |
| Mode Collapse | A bass event with `t: 2.125` and `v: 0.8` on the conductor clock | Keep the time and translate velocity to strength. |

Suppose the drawing gets a frame at 2.100 seconds and the next at 2.150. Either player can make these calls on a view already running from time zero.

```js
view.frame(2.100)
view.frame(2.150, [{ name: 'bass', t: 2.125, amount: 0.8 }])
view.frame(2.200)
```

The first frame is too early. In the second, the note is already 25 milliseconds old. In SF12 the renderer can find the particle’s position at the instant of the note. The third call lets the fragments continue on their way.

## What crosses the boundary

| The host supplies | The study decides |
| --- | --- |
| Time in seconds on the audible performance clock | How far a particle has travelled or how much ink remains |
| Attacks labelled `bass`, `melody`, `pluck`, `chord` or `drum` | Which part of the drawing each voice can affect |
| Optional strength, pitch in cents, duration and source | Whether pitch selects a colour, a position or a change of rule |
| Optional `clock` ticks with elapsed beats | How a movement follows tempo through a rest |
| Values such as `swell` or a pattern choice | How to apply that choice to the drawing |

Read `studyInfo(name).inputs` before choosing a mapping. A simple host can send one voice. A richer host can send a tick for every sixteenth with `beats: 0.25`, and keep those ticks going when the drummer stops. The API accepts events and values. Any listening, analysis or pitch detection happens in the host.

### Timing and playback

- The host buffers events until they are audible. Deliver each once, including simultaneous notes. If the player repeatedly reports the same scheduled events, use their IDs to remove duplicates before calling `frame`. Keep a late note’s original `t`.
- During a rest keep advancing time. To pause, stop requesting frames and hold the performance clock. To stop, call `view.frame(null)` and clear the host’s pending events.
- A backward time jump resets the drawing. For a forward seek, explicitly reset first. To reconstruct a passage, start at its original time and replay its events. A timestamp alone cannot recover a history of collisions.
- When switching studies, dispose of the old view and give the new one the current time and controls. Leave the player’s own schedule intact. See the [lifecycle and pulse reference](../release/README.md#drive-a-mount).

## Where to look in the code

1. [The release entry point](../release/index.js) lists the public exports. [The browser module](../stray-signals.js) registers the studies, checks inputs and translates the calls into drawing instructions. The API and [TypeScript declarations](../release/stray-signals.d.ts) describe the supported interface.
2. [The surface](../surface.js) gives each fixed-size study a canvas. With worker support it can skip intermediate paints while retaining all pending attacks and their times. Otherwise it draws on the main thread. [Tidal and Epicycle](../art.js) resize to the host element.
3. The [gallery player](../player.js) and [two host previews](hosts.md) also use internal adapters. [signals.js](../signals.js) handles overlapping cue batches and two-part mappings. [voices.js](../voices.js) maps five parts and a separate clock. Apps using the browser library can choose their own mappings.

## Inside the studies

[SF12](#sf12) · [Overtone](#overtone) · [Aestus Lagoon](#aestus-lagoon) · [Substrate](#substrate) · [Flow](#flow) · [Tidal and Epicycle](#tidal-and-epicycle)

### SF12

[Mode Collapse](../mode-stage.js) passes the wheel’s time and only the pulses due on this frame. A held bass onset or a struck bass gives `flare`, a melody gives `reply`, and an arpeggio or glint gives `knock`. This preview sends `pitch` in cents relative to the key when available. The gallery and band use the first two pulses and omit pitch. These pulse names are private to the renderer. A host calling `view.frame` sends `bass`, `melody` and `pluck`.

[The chamber](../chamber.js) advances along each path in arc length. It samples the moving tip at the cue time, ends the incoming path there and starts the outgoing paths from that point. A knock leaves the parent in flight. Coincident attacks share a vertex. If a worker misses a paint, the next picture retains all intervening pulses with their original times. A reset drops the old history and starts from the opening exposure.

[The plate](../sf12.js) caches each path’s bubble footprints and composites the visible portion in order of birth. After each flight ends its marks fade over several seconds. A busy passage shortens the memory of the plate and tightens the spirals. With reduced motion the opening exposure stays in place and only the ink brightness changes.

### Overtone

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

### Aestus Lagoon

[The sea](../lagoon.js) uses the same [clock and five parts](../voices.js) as Overtone. Swell controls the underlying crests. Their movement continues through rests while the clock ticks. Bass sends a wave across the field with a 130 ms delay between ridges. Chords tilt and lift the water, melody throws a plume of foam, plucks skip along a crest and drum hits send smaller ripples apart. Reduced motion keeps the positions fixed and changes the tint.

### Substrate

[The drawing](../substrate.js) starts empty. A chord introduces a new pair of opposite cracks and sets the palette offset. Bass starts a long two-way seam. Melody takes a perpendicular from an older line. Plucks try three nearby branches, drums two. When there is no usable parent yet, an attack seeds a pair. Pitch class guides the starting angle or branch location. Strength affects speed and ink, and clock intervals set the overall growth speed.

Each tip stops at the page edge or another crack. A bass tip can start up to three subsequent generations, a chord tip two and a melody tip one. Earlier gestures can therefore keep growing after a visual voice is muted. The field is sampled in 60 steps per second, ordered by onset. When the sheet fills, a thin wash leaves a faint impression under the next one. Reduced motion draws complete paths on each attack and omits follow-on growth. Stop or a clock discontinuity clears the sheet.

### Flow

[Flow](../flow.js) accepts the five voices and clock. The `drift` control sets the speed of the ink. A chord, bass note or other attack can start a 4.8 second transition after a rest. `studyInfo('Flow').patterns` and `.rotation` give the exact names and default order. A string pins one, a list chooses an order and `{ from: 'Prominence', to: 'Spiral', mix: 0.4 }` sets an exact transition. See the [browser example](../release/README.md#flow).

Bass launches a group of particles into the current. Melody bends nearby paths, chords shift the large bends, plucks sweep a narrow band and percussion forks a group of trails. Pitch class places the attacks, and the clock sets how quickly ink travels. At zero Drift, gestures still play. Reduced motion holds the geometry and allows short accents and manual choices.

Each pattern supplies its own launch positions, 192 × 108 vector grid, acceleration, speed limit and brush. During a transition the renderer blends the two grids and launch positions before tracing new paths. Journey and Windblown interpolate the distances travelled before collision. Flōra adds a separate layer of vines. [Sources and differences from the prints](../upstream/flow/README.md).

### Tidal and Epicycle

[These two early studies](../art.js) explore the same two-part mapping. Tidal draws ribbons of offset waves. Epicycle draws a family of closed curves. A bass attack and a melody attack each brighten one set of lines. The studies use independent curves.
