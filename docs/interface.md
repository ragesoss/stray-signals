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
2. [The surface](../surface.js) chooses a [WebGL 2 brush](../collection-gl.js) or a [Canvas surface](../canvas.js) for each print. See [playback quality](../release/README.md#playback-quality) for sizing and fallback. With worker support it can skip intermediate paints while retaining all pending attacks and their times. Otherwise it draws on the main thread. [Soundings](../soundings/index.js) and [the two Swirl views](../art.js) resize to the host element.
3. [Placards](../placards.js) and [code credits](../code-credits.js) can be read without mounting a canvas. For a running view, [`view.blend`](../release/README.md#collections-and-blends) lists every `{ pattern, weight }` in the displayed frame. Use `placardFor(name, pattern)` for each entry or `view.canvas.dataset.pattern` for the dominant name.
4. The [gallery player](../player.js) and [two host previews](hosts.md) also use internal adapters. [signals.js](../signals.js) handles overlapping cue batches and two-part mappings. [voices.js](../voices.js) maps five parts and a separate clock. Apps using the browser library can choose their own mappings.

## Inside the studies

[SF12](#sf12) · [Overtone](#overtone) · [Aestus Lagoon](#aestus-lagoon) · [Substrate](#substrate) · [Harmonium](#harmonium) · [Autumn leaves composite](#autumn-leaves-composite) · [Soundings](#soundings) · [Entropy](#entropy) · [Flow](#flow) · [Reflections](#reflections) · [Swirl](#swirl) · [Study room](#study-room) · [Six prints from Gȧrt](#six-prints-from-gȧrt)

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

[The drawing](../substrate.js) starts empty. Each accepted attack puts one line on the sheet. A chord starts in open space and sets the palette. Bass can extend both ways across an existing seam. Melody, pluck and drum strike one way, with different widths, flashes and washes. Melody pitch class sets the wash colour and tilts the line slightly away from perpendicular. Stronger notes seek larger openings. The host can choose to send every melody note and nothing else, including two at once. There is no note thinning or automatic branching. Clock ticks alone leave the sheet empty.

The first paint shows part of the line immediately. By 130 ms about 95% of the stroke is visible. The local flash lasts 350 ms and pigment spreads for 900 ms. Older seams fade and disappear after 40 seconds. Strikes above 0.8 can cross seams at least seven seconds old. Reduced motion puts down settled strokes. Stop or a rewind clears the sheet. [Mode Collapse’s request and prototype](https://github.com/ragesoss/stray-signals/issues/1) informed the timing and placement.

### Harmonium

The [opening melody and accompaniment](../harmonium-opening.js) influence the proportions, ink and spacing of the whole sheet. The [listener](../walk/listen.js) weighs attacks and revises one of four remembered phrases at a time. Clock ticks measure the beat. Rests let a line finish.

The [field](../harmonium-fields.js) gives each point a direction and a position in the bands of colour. A drum turns the next group across the field. Each [stroke](../harmonium.js) grows from its seed in both directions, stops at old ink or a gap, and takes its colour at the midpoint. [Compare the same melody in different arrangements](../walk/harmonium/README.md).

### Autumn leaves composite

[The exposure table](../studies/autumn-leaves/light.js) samples sixteen photographs at each pixel. With no signal each contributes one sixteenth. The [Picasa records and reconstruction](../studies/autumn-leaves/README.md) explain the crops and the slight correction to the mean.

[The score](../studies/autumn-leaves/mix.js) gives bass, melody and pluck separate groups of photographs. A semitone changes the column and an octave changes the height. A note advances one photograph along its own path. The chord root turns the whole field over twelve seconds. The ratio of recent to longer-term loudness lets the same swell emerge in quiet and loud performances. [Seven settings](../release/README.md#autumn-leaves-composite) determine how far those gestures can change the mix.

### Soundings

The [island generator](../upstream/ruby-trader/README.md) tries several islands and keeps the one best suited to the game. Each attempt records its own mesh, ocean flood, elevation ranking and drainage order. The [print](../soundings/print.js) shows the chosen history in both directions. Each voice can change the timing of local decisions between stages. At the end of a stage the result meets the recorded value.

The [score](../soundings/score.js) advances on the host timeline. Only the construction clock reverses. A second worker prepares the next map during the return trip. [Seed, pace and stage controls](../release/README.md#soundings) let a player revisit an island or stay with a particular process.

### Melody input

The [melody API](../release/README.md#melody-input) lets a host send a written line, an optional reference melody and a previous take. [Shared melody memory](../melody.js) replaces notes on the audible clock before a drawing can skip a frame. A study opts in through `melodyInputs` in [the browser API](../stray-signals.js). Its interpreter receives the copied lines and can read the current take with `line.read()`. Its optional `changed(t, played)` callback gets the current onset map in ticks during each replacement. Read it immediately. The map changes in place. `apply(frame)` adds the study's own cloneable state before dispatch to a painter. A reset builds a new interpreter. Reduced motion skips the change callbacks.

### Entropy

The [melody comparison shared by Entropy, Flow and Kaleidoblot](../print-melody.js) measures differences of pitch, timing and length in four sections. Its [print variations](../entropy-prints.js) alter individual contours and inks before blending. [Far afield](../walk/README.md) uses the same calculations for the extended Mode Collapse trial and for comparing melody pairs.

With [WebGL 2 enabled](../release/README.md#entropy-renderer), the [GPU painter](../entropy-gl.js) shares Entropy’s musical state and ink with Canvas. Its [two shaders](../entropy-shaders.js) preserve the order of each wash and the contour interpolation. [Compare a frozen phrase](entropy-check.html) in both renderers and run the pixel checks.

[One study](../entropy.js) accepts all five voices and clock ticks. `studyInfo('Entropy').patterns` lists the ten named choices. Pass `{ pattern: 'Echoes', drift: 0.7 }` as the third argument to `frame` to keep a pattern. Omitting the name enables Cycle. The gallery stores the chosen pattern alongside the study in the URL.

Bass sends concentric pressure waves. Each melody attack bends the contours towards both edges, with high notes starting higher on the sheet. Plucks add narrow bands and drums set off short ripples. The beat and elapsed seconds advance the underlying pattern through rests. Adjust `response` for the combined gestures, `melodyDepth` for the fast bends and `drift` for continuous movement.

With a [chord map](../release/README.md#chords-as-print-choices), [shared notes](../chords.js) divide their influence among the most complete matching chords. The weights ease towards each new balance over 1.8 seconds. The host can steer the result to a single print while the others keep following the harmony. Read `view.blend` to follow the weights used in the drawing.

Cycle waits at least six seconds. It prefers a chord after seven beats or eight seconds, then a bass attack after twelve beats or eleven seconds. Any attack after fifteen seconds can start a change. A rest alone never advances the selection. Over 4.8 seconds, each field supplies a coordinate for the ink. Folding coordinates into the same 16-band range limits motion near singularities. Interpolating those levels produces new curves before the renderer applies the combined palette. Both fields hear the same gestures. The host can override the order or control the interpolation directly through the [API](../release/README.md#entropy). In Bloom the layers advance from a central source or recede into a sink. Reversing direction preserves the current phase. Reduced motion holds the geometry and allows gentle ink changes and manual selection.

### Flow

The [eight variations](../flow-prints.js) read the four sections of [melody memory](#melody-input). Each print has its own rules for placing the sources, changing the acceleration grid and choosing inks. The two renderers share those calculations. Each endpoint of a blend changes independently, then the renderer mixes the revised fields and launches before tracing each strand. At zero difference the renderer uses the original seeded plates. The [Far afield player](../walk/README.md#flow) steers a pair from the current chord towards the next.

[WebGL 2 playback](../release/README.md#flow-renderer) uses the same launch points, ribbon limits and musical currents as Canvas. A [vertex shader](../flow-shaders.js) integrates each trajectory, then the [GPU brush](../flow-gl.js) reads it back on the device to paint the strands in order. [Compare the two renderers](flow-check.html) or [steer a silent morph](../example.html?study=Flow&blend&renderer=webgl2).

[Flow](../flow.js) accepts the five voices and clock. It shares [Entropy’s phrase timing](#entropy), the `drift` control and the three selection modes. `studyInfo('Flow').patterns` and `.rotation` give the exact names and default order. A string pins one, a list chooses an order and `{ from: 'Prominence', to: 'Spiral', mix: 0.4 }` sets an exact transition. See the [browser example](../release/README.md#flow).

Bass launches a group of particles into the current. Melody bends nearby paths, chords shift the large bends, plucks sweep a narrow band and percussion forks a group of trails. Pitch class places the attacks, and the clock sets how quickly ink travels. At zero Drift, gestures still play. Reduced motion holds the geometry and allows short accents and manual choices.

Each pattern supplies its own launch positions, 192 × 108 vector grid, acceleration, speed limit and brush. During a transition the renderer blends the two grids and launch positions before tracing new paths. Journey and Windblown interpolate the distances travelled before collision. Flōra adds a separate layer of vines. [Sources and differences from the prints](../upstream/flow/README.md).

### Reflections

[Reflections](../reflections.js) stands alone. At rest, 2,000 evenly spaced rays leave the right side of a circular mirror. The renderer follows each ray for six bounces. The clock advances the source’s orbit and radial motion. Bass pulls it inwards, melody and chords turn it, a pluck selects a fan by pitch and drums light the whole fan. Each pluck and drum samples the source at the event time. The wave front travels 6.4 mirror radii per second along those paths, so rays with shorter chords bounce earlier. Use `drift: 0` at mount to start from the stationary print. Reduced motion keeps the original ray geometry. [Source and changes](../upstream/reflections/README.md).

### Swirl

[Protonk’s scripts](../upstream/swirl/README.md) supply the arithmetic, geometry and drawing. The [adapter](../art.js) supplies the host clock and musical responses. The [browser guide](../release/README.md#swirl-and-unexpected-pitches) describes the optional pitch set, tuning tolerance, event timing and controls.

In [Glider](https://protonk.github.io/swirl/glider/) each slip replaces its smaller number by the sum. The two travellers call 8, 8, 13, 13. The guests meet at the table and their columns make 21 and 21. Turn one over and a lone traveller leaves with 39 and 29. An out-of-set note can turn the arriving slip at the meeting. A second intervention during the solo mirrors a slip (a, b) with a greater than b and builds a table at 2a + b. The pair can now continue between Fibonacci marks.

[In Passing](https://protonk.github.io/swirl/) starts seven pencils together at 8.43 moves and advances one move every 1.45 seconds. They write on one lap and rub out on the next. Only Five rubs at move 60. All write at move 120. An outside note shifts one pencil’s time so that the shared return can fail. The line, pencil ends and ruler for that walk all use the same shifted time.

### Study room

[Harmongraph](../studies/harmongraph/README.md) pairs pencils by phase. [Licium](../studies/licium/README.md) uses a comb sort to give every thread a route. In Licium Waves, each semitone owns a straight thread. The moves of the sort guide an evolving wave. The voice, `amount`, `duration`, tempo and time since the last attack on that pitch shape its folds. The host can put `direction: 'up'` or `direction: 'down'` on individual attacks.

Four other series follow different rules for a change of pattern. [Constraints](../studies/constraints/README.md) changes how branches turn. [Kaleidoblot](../studies/kaleidoblot/README.md) moves the mirrors and draws all contributing inks in a single wedge. Its [mirror rules](../studies/kaleidoblot/mirrors.js) apply melody changes to each print before combining them with [chord weights](../chords.js). [Compare the two Kaleidoblot renderers](kaleidoblot-check.html) at the same musical instant. [Fractals](../studies/fractals/README.md) changes a projection. [Systems](../studies/systems/README.md) moves the change along paths. All six use the [same browser API](../release/README.md#collections-and-blends).

### Six prints from Gȧrt

[The six prints](../collection/through-the-print.md) have individual mounts. Send cents relative to a common reference. In Pale Circles, each pitch owns one stack and the melody carries its own colour even in unison. In Rugae, preserve the bass register and send the chord root and its duration to hold a colour. Awaking sends each strike through two hundred moving threads. Orb2 curls the currents, Rects Over moves the corners and Autobiography traces the years of the project. [Voice and pitch mappings](../release/README.md#six-prints-from-gȧrt).
