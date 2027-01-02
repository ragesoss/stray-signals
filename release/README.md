# Stray Signals · Browser API

**Version 0.20.0** · [Try it](#try-it) · [Studies](#choose-a-study) · [The painted scroll](#the-painted-scroll) · [Light & Ink](#light--ink) · [Playback](#drive-a-mount) · [Melody](#melody-input) · [Sound input](#sound-input) · [Placards](#placards) · [Source and credits](#source-and-credits)

Your app chooses a drawing, provides a sized element and sends musical events on its own clock. Stray Signals adds a canvas to that element. You can run several drawings on the same events. Your app manages playback, sound and the controls it offers.

The 27 study names give you 79 playable selections. Open `entropy.html` from the extracted ZIP. Choose **Fifths** and add a note on the keyboard to see it pull the drawing towards another print. The keyboard and the other demos all run offline.

**Upgrading from 0.19.0** — [Unravel](#unravel) now uses Spindle v1 at 8,000 kimg. Replace the whole add-on and refresh saved thumbnails before combining them with the live renderer. The same written melody now has a different opening. The host API and regular kit are unchanged.

**Upgrading from 0.18.3** — The regular kit and catalogue work as before. [Unravel](#unravel) is a separate download for evaluating album covers that follow a written melody. Hosts can also render stills ahead of time.

**Upgrading from 0.18.2** — [Harmonium](#harmonium) gives each stroke more time to grow and keeps earlier ink through busy phrases. The same performance can now produce different prints. Keep sending the same events and advance time during rests so strokes can finish and fade. Update the module, worker and `web/source/` together. The host API is unchanged.

**Upgrading from 0.18.0** — [The painted scroll](#the-painted-scroll) moves on each display refresh while the brushes lay down colour. Keep calling `view.frame` during rests. Update the module, worker and `web/source/` together. The host API is unchanged.

**Upgrading from 0.17.0** — [The painted scroll](#the-painted-scroll) accepts the existing voices. Send `chord.tones` for chord recognition. Show the optional `placard.sources` links to credit each contributor. Update the module, worker, declarations and `web/source/` together.

**Upgrading from 0.16.1** — [Light & Ink](#light--ink) adds a new study and the `original` credit relation. Update the module, worker, declarations and `web/source/` together. Hosts using just the marks can take `web/stray-signals-logo.js` alone. Existing drawings and their inputs are unchanged.

**Upgrading from 0.16.0** — [Kaleidoblot](#kaleidoblot) keeps radial symmetry through every chord change. Existing rules still work, though evolved prints can look different. Update the module, worker and `web/source/` together. The host API and framing defaults are unchanged.

**Upgrading from 0.15.0** — [Kaleidoblot](#kaleidoblot) now opens several folds together. Your existing chord maps, pairs and playlists pick up the change automatically. For a return trip with a manual pair, swap `from` and `to` and increase `mix` on each leg. Update the module, worker and `web/source/` together. The host API is unchanged.

**Upgrading from 0.14.0** — [Harmonium](#harmonium) now evolves from the pulses you already send. Keep the mount through repeats so it remembers the opening. [Kaleidoblot](#kaleidoblot) keeps its centre fixed by default. Set `values.movingCenter` to `true` to restore the previous motion. Zoom is still on by default. Update the module, worker, type declarations and `web/source/` together.

**Upgrading from 0.13.0** — Update the module, worker, type declarations and `web/source/` together. [Melody input](#melody-input) lets Entropy, Flow and Kaleidoblot remember a performance note by note. Kaleidoblot also accepts chord maps. Keep sending the same pulses for the existing behaviour. The audio adapter is unchanged. Hosts using [playback quality](#playback-quality) also get display-sized rendering for more studies.

**Upgrading from 0.12.1** — The kit can now [listen to a recording or a microphone](#sound-input). To use this, add `web/stray-signals-audio.js` beside the module. Hosts that send their own notes can leave it out. The drawings, inputs and pattern names are unchanged.

**Upgrading from 0.12.0** — [Autumn leaves composite](#autumn-leaves-composite) skips unused colour and focus calculations at the original 1280 × 1024 resolution. Update the module, worker and `web/source/` together. The photographs, inputs and pattern names are unchanged.

**Upgrading from 0.11.0** — Update the module and worker together. Refresh `web/source/` and the accompanying notices. [Flow playback](#flow-renderer) now prefers WebGL 2 and falls back to Canvas. Existing hosts using `quality: 'playback'` get this automatically. The host can still [steer any pair of prints](#flow) by sending a mix value on each frame.

**Upgrading from 0.10.0** — Update the module and worker together. [Entropy playback](#entropy-renderer) now prefers WebGL 2. Existing hosts using `quality: 'playback'` get the new renderer automatically. The Canvas fallback, musical controls, pattern names and output size remain available. Refresh `web/source/` for the new shader links.

**Upgrading from 0.9.0** — Update the module and worker together. To offer [Autumn leaves composite](#autumn-leaves-composite), copy the entire `web/autumn-leaves/` directory beside them. Only this study loads the sixteen WebP files. It requires WebGL 2. Keep the [photograph credits](#source-and-credits) with the distribution.

**Upgrading from 0.8.0** — Update the module and worker together. [Soundings](#soundings) accepts the five voices and the clock. Give the player a name to recall an island or leave it out for a new voyage.

**Upgrading from 0.7.0** — Update the module and worker together. [Six prints from Gȧrt](#six-prints-from-gȧrt) join the existing collection. Use `collectionInfo('Gȧrt').pieces` to discover the works and their placards. The host chooses the reference pitch and which voices to send.

**Upgrading from 0.6.0** — Update the module and worker together. [Entropy](#entropy) responds more strongly to the melody, even with a single print selected. Use `studyInfo('Entropy').controls` to offer Drift, Response and Melody bend. A [chord map](#chords-as-print-choices) lets the host blend any of the ten prints and return to one on a chosen chord. All eight pattern menus support [`view.blend`](#collections-and-blends). The existing `control` and `canvas.dataset.pattern` still give the primary control and the dominant pattern.

**Upgrading from 0.5.0** — [Licium Waves](#licium) keeps its name and inputs. Its resting image is now 56 straight threads. Strength, duration, voice, tempo and repeated notes shape each travelling wave. **Licium** still plays the original comb sort.

**Upgrading from 0.4.0** — [Harmonium](#harmonium) accepts all five voices and the clock. Its placard links to the artist’s essay. When `code.original.files` is empty, show that link in place of a line count. Artwork dates can now include the day.

**Upgrading from 0.3.0** — [Glider and In Passing](#swirl-and-unexpected-pitches) replace Tidal and Epicycle. The old names still load, but the drawings change. Substrate now starts one stroke per attack. Flow keeps its patterns and has an optional [playback mode](#playback-quality).

## Try it

Unzip the distribution and run this command from the folder that contains `web/`.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open the [silent example](http://127.0.0.1:8000/web/example.html). Tap Bass, then Melody several times. Switch to Aestus Lagoon and send the same signals. All local example links in this guide use that server.

In [One phrase, three drawings](http://127.0.0.1:8000/web/docs/phrase.html), three canvases share a single sequence of notes. Drag backwards to replay the events up to a particular instant. The example is in `web/docs/phrase.html`.

For a separate offline demonstration, open `swirl-preview.html` directly from the ZIP’s extracted folder. Try F♯ before Glider’s first meeting. Expand **About** beneath either work to read its placard and the shared adaptation code.

### Add a drawing to a page

Serve `web/stray-signals.js` and `web/stray-signals-worker.js` from the same build, side by side on the page’s origin. Keep their notices. The library uses native browser modules and Canvas 2D. Six studies offer optional [WebGL 2 playback](#playback-quality). The photographic study requires WebGL 2 and `createImageBitmap`. TypeScript users can copy `web/stray-signals.d.ts` alongside the scripts. Serve `web/source/` as well for links to the [adaptation code](#code-credits).

Here is a minimal page to put beside the two scripts. It sends one bass attack, then advances time through the rest.

```html
<div id="art" style="height: 60vh"></div>
<script type="module">
  import { mountStudy } from './stray-signals.js'

  const view = mountStudy(document.querySelector('#art'), 'Substrate')
  const start = performance.now()
  view.frame(0, [{ name: 'bass', amount: 0.9 }])
  function draw() {
    view.frame((performance.now() - start) / 1000)
    requestAnimationFrame(draw)
  }
  draw()
</script>
```

## Unravel

The [optional Unravel ZIP](https://github.com/ragesoss/stray-signals/releases/download/v0.20.0/stray-signals-unravel-0.20.0.zip) renders 256 × 256 covers with [Spindle v1 at 8,000 kimg](https://github.com/ragesoss/stray-signals-collection/releases/tag/spindle-v1-8000). It supports commercial use with BSD-2-Clause software and CC0 1.0 weights and calibration. Keep the included licences and notices with the software. The regular kit has no model dependency, and automatic selection never chooses the cover renderer.

Use `openingPNG(score)` in a build-time browser to serve a still without model files. For live covers, import the add-on on request, keep one worker, retain the still on errors or reduced motion, and call `dispose()` when closing the cover. Exclude it from preloads and offline caches.

One active worker added about **42–43 MiB of browser RSS** during short desktop testing. The live files total about 2.57 MB. Check sustained playback on physical tablets and phones before enabling live covers there. See the [Unravel guide](https://github.com/ragesoss/stray-signals/blob/v0.20.0/covers/README.md) for the Mode Collapse adapter, measurements, credits and terms.

## Choose a study

Use `studies` for mountable names, `studyInfo(name)` for metadata and `mountStudy(root, name, options?)` to draw. The module also exports `version`, `collections`, `collectionInfo` and `placardFor`. Names are case sensitive. `studyInfo` returns read-only metadata or `undefined` for an unknown name. Each entry has `name`, `inputs`, `supportsMelody`, `placard`, `credit` (see below), and `control` (key, label, min, max, initial, or null).

For a byline, display `credit.text` linked to `credit.href`. The structured fields `artist`, `work`, `relation` and `implementation` distinguish the source and the browser implementation. An `original` was created for Stray Signals. An `interpretation` implements the published rule independently. An `adaptation` draws on the artist’s source code or photographs. A published source licence appears in `credit.sourceLicense.spdx`. The value is null when there is no upstream licence to report. Keep the bundled notices with the code.

| Study | Accepted inputs | Optional value |
| --- | --- | --- |
| SF12 | bass, melody, pluck | |
| [Glider](#swirl-and-unexpected-pitches) | bass, melody | `turned`, `stablePitches`, `tolerance` |
| [In Passing](#swirl-and-unexpected-pitches) | bass, melody | `focus`, `pencil`, `stablePitches`, `tolerance` |
| Overtone | all five voices and clock | `lens` adjusts refraction |
| [Substrate](#substrate) | all five voices and clock | `pigment` adjusts new washes |
| Aestus Lagoon | all five voices and clock | `swell` adjusts wave height |
| [Entropy](#entropy) | all five voices and clock | `drift`, `response`, `melodyDepth`, `pattern` (ten prints or a chord map), `direction` for Bloom |
| [Harmonium](#harmonium) | all five voices and clock | `breadth` adjusts the number of neighbouring lines |
| [Autumn leaves composite](#autumn-leaves-composite) | all five voices | `drift`, `pattern` (seven choices), `tune` |
| [Light & Ink](#light--ink) | bass, melody, chord, pluck | `mark`, `palette`, `medium`, `tonic`, `relativePitch`, `transparent`, `holdVoices` |
| [The painted scroll](#the-painted-scroll) | all five voices and clock | `drift` sets the pace, `seed` draws the landscape, `colorBy` and `scrollPalettes` control the paint |
| [Soundings](#soundings) | all five voices and clock | `drift` sets the pace, `seed` names the first island, `hold` and `position` pin a stage |
| [Flow](#flow) | all five voices and clock | `drift`, `pattern` (eight choices) |
| [Reflections](#reflections) | all five voices and clock | `drift` sets the speed of the light source |
| [Harmongraph](#collections-and-blends) | all five voices and clock | `drift`, `pattern` (HA through HH) |
| [Licium](#licium) | all five voices and clock | `drift` adjusts the motion of the sort |
| [Licium Waves](#licium) | all five voices and clock | `drift` adjusts wave speed. Each pulse accepts `direction` |
| [Constraints](#collections-and-blends) | all five voices and clock | `drift`, `pattern` (p1 through p8) |
| [Kaleidoblot](#kaleidoblot) | all five voices and clock | `drift`, `pattern` (p1 through p6 or a chord map), `movingCenter`, `zoom` |
| [Fractals](#collections-and-blends) | all five voices and clock | `drift`, `pattern` (Candle flame, Ornaments, Scars) |
| [Systems](#collections-and-blends) | all five voices and clock | `drift`, `pattern` (ten choices) |
| [Pale Circles](#six-prints-from-gȧrt) | all five voices and clock | `drift` |
| [Rugae](#six-prints-from-gȧrt) | all five voices and clock | `drift` |
| [Awaking](#six-prints-from-gȧrt) | all five voices and clock | `drift` |
| [Orb2](#six-prints-from-gȧrt) | all five voices and clock | `drift` |
| [Rects Over](#six-prints-from-gȧrt) | all five voices and clock | `drift` |
| [Autobiography](#six-prints-from-gȧrt) | all five voices and clock | `drift` |

## Drive a mount

- `view.frame(seconds, pulses = [], values = {})` draws on the host’s audible timeline. `options.values` sets defaults when mounting. Values passed to `frame` override those defaults for one frame. Send each due pulse once. Keep calling through rests. Hold the clock and skip calls to pause. Passing an earlier time starts a new run.
- `view.frame(null)` restores the opening image and clears pending activity. Use it before a forward seek to skip the intervening passage.
- `view.canvas` is the mounted canvas. CSS controls the size of the parent. Glider, In Passing, Soundings, Light & Ink and the [WebGL playback views](#playback-quality) track resize automatically. The fixed-size studies keep their proportions.
- [`view.blend`](#collections-and-blends) lists the patterns and weights in the most recently displayed frame.
- `view.dispose()` removes the canvas, disconnects observers and terminates the worker. Cancel the host’s animation callback when leaving. To switch, dispose the old mount and mount the new study.
- `options.reducedMotion` defaults to the browser preference at mount time. Pass a boolean to override it. Remount to apply a change. Setup errors throw. A rendering failure disposes the mount and calls `options.onError(error)`, which defaults to logging. When worker rendering is unavailable the studies can draw on the main thread.

### Pulses and values

Here is one frame for Substrate. The clock and bass pulses carry their original times. The drum hit defaults to the frame time.

```js
view.frame(2.15, [
  { name: 'clock', t: 2, beats: 0.25 },
  { name: 'bass', t: 2.1, pitch: 700, amount: 0.8 },
  { name: 'drum', source: 'kick' },
], { pigment: 0.6 })
```

- Voice names are `bass`, `melody`, `chord`, `pluck` and `drum`. An optional `t` is the onset in seconds on the same timeline, defaulting to the current frame time. Send future events when they become due. Unsupported names and future events are ignored. Simultaneous attacks keep their order.
- `amount` is strength from 0 to 1, default 1. Zero is silent. Optional `pitch` is in cents, with 1200 per octave. The pitch reference belongs to the host. Licium Waves also uses the octave. Optional `duration` is in seconds. A `source` string can distinguish gestures such as kick and hat.
- The `clock` pulse is independent of note attacks. Send a tick at each beat, or set `beats` to the fraction since the previous tick, e.g. 0.25 for sixteenths. The default is 1. Keep sending ticks through rests for continuous tempo-driven movement.
- Build sliders from `studyInfo(name).controls`. Each entry supplies `key`, `label`, `min`, `max` and `initial`. The range is 0 to 1.5 and the default is 1. The original `.control` property still gives the primary slider or `null`. Substrate keeps existing pigment on the sheet.

### Melody input

A `melody` pulse is one sounding note. The optional `melody` **mount option** gives the study a repeating line to remember. Check `studyInfo(name).supportsMelody` before offering this control. Entropy, Flow and Kaleidoblot use it. Other studies ignore the option. Leaving it out preserves the original picture and pulse handling.

```js
// One lead note at each onset. Times and lengths here are in beats.
// The last number is pitch in cents, on the same reference as the pulses.
const written = { beats: 4, notes: [[0, 1, 0], [1, 1, 200], [2, 2, 700]] }
const view = mountStudy(root, 'Entropy', {
  melody: { written, secondsPerBeat: 0.5 },
  values: { pattern: { chords: { Bloom: [0, 400, 700], Mitosis: [400, 700, 1100] } } },
})
view.frame(0, [
  ...[0, 400, 700].map(pitch => ({ name: 'chord', pitch })),
  { name: 'melody', pitch: 0, position: 0, length: 1 },
])
// An improvised note replaces the second written note.
view.frame(0.5, [{ name: 'melody', pitch: 400, position: 1, length: 1 }])
const take = view.melody.played
```

- **Written line**. `written` supplies a positive `beats` and a list of `[onset, length, pitch]` triples. Start each note inside the cycle, with positive length. One note occupies each onset at 960 ticks per beat. The last pitch wins for simultaneous attacks. Send only the lead you want remembered.
- **Binding**. `binding` is the line that produces the original work. It defaults to `written`. A different binding stretches to the span of the written line. `played` can seed a previous take of the same beat count as `written`. Otherwise memory starts with the whole written line.
- **Performance**. Send `position` on clock and melody pulses in beats since the performance began, including preceding passes. Beat 1 of the second four-beat pass is position 5 when counting from zero. A melody pulse's `length` is in beats. You can use these fields with any tempo or swing. If you give `secondsPerBeat`, time from zero and duration in seconds serve as fallbacks. With no length information, a note keeps the previous length at that onset or gets one beat. Pulses without a position or usable tempo still make their immediate gesture.
- **Rests**. The next positioned lead or clock crossing an unplayed onset removes it. Send clock ticks through silence and at the end of the last bar. A tick exactly on an onset leaves time for its note. A fill adds a place. An identical performance leaves the remembered line unchanged.
- **Switching**. `view.melody` gives a read-only snapshot of `written`, `binding` and `played`, or `null` when disconnected. `view.setMelody({ written, binding: take, secondsPerBeat: 0.5 })` replaces the input, even while paused. `view.setMelody(null)` disconnects it. Pass the snapshot to another mount to start from the remembered notes. Supply tempo separately when using the timestamp fallback.
- **Replay**. A stop or rewind restores the configured starting line. For the same performance, call `view.frame(null)`, send the same initial frame and replay the due events with their original times. The memory updates before rendering, so a missed paint loses no note. A snapshot alone does not contain the short-lived motion of earlier pulses.

Entropy changes the geometry and inks of each print as the remembered melody departs from its binding. The pattern or chord map still chooses and mixes the prints. In Flow, the same melody changes where particles begin, their currents and the colours of the paper and ink. In Kaleidoblot it repositions the mirrors and changes what they reflect. All three studies let a change settle over 2.8 seconds. Reduced motion draws the initial binding and keeps tracking the notes without animating those changes.

### Playback quality

Pass `{ quality: 'playback' }` to `mountStudy` for a live drawing. The audio player and the example use this setting. The API default, `quality: 'full'`, keeps the original print sizes and uses at most one drawing worker per view. Soundings and The painted scroll each use an additional worker to generate terrain.

| Study | Playback |
| --- | --- |
| Kaleidoblot, Entropy, Flow, Fractals, Pale Circles, Orb2 | Prefer WebGL 2. Fit the drawing inside its container in device pixels, from the original size up to a 3840 × 2160 frame. Preserve the aspect ratio and repaint the same instant when the container changes size. |
| Harmonium, Overtone, Licium, Licium Waves, Rects Over, Constraints and the Canvas version of Pale Circles | Draw vector paths at the screen’s shorter dimension in device pixels, up to 2160 pixels. Allocate once when mounting so accumulated strokes survive a switch to fullscreen. |
| The painted scroll | Keep the 960 × 420 painting. Move the paper on every host frame while the brushes work. With worker and OffscreenCanvas support, four to seven logical processors use two painters and eight or more use three. |
| Canvas versions of Kaleidoblot, Entropy and Flow | On browsers with the necessary worker support and at least four logical processors, spread independent frames over up to two workers, or four with eight or more processors. Reduced motion uses one painter. |

On touch screens that report a coarse pointer, playback sizes the WebGL and vector drawings above in CSS pixels, keeping at least the original print size. Kaleidoblot uses its original ink lattice on WebGL and a 480 × 360 moving picture if it falls back to Canvas. The painted scroll moves on every display refresh and renders quiet brush passes at up to 30 frames per second. Notes and palette changes still go straight to the painter. Use `quality: 'full'` for the original print sizes on any device.

For example, a 2560 × 1440 fullscreen view gives Flow 2560 × 1440 pixels, Kaleidoblot 1920 × 1440 and Orb2 1440 × 1440. A window resize or a change of renderer does not change the musical controls. For reproducible pixel comparisons, use the same renderer and size.

Pass `renderer: 'canvas'` or `renderer: 'webgl2'` to override the first row’s renderer choice. With `quality: 'full'` the WebGL 2 override uses the original print size. When WebGL 2 is unavailable, the browser reports a major performance caveat or shader setup fails, the mount uses the selected Canvas quality. Check `view.canvas.dataset.renderer === 'webgl2'` for the active path. Autumn leaves composite has its own WebGL 2 requirement.

The musical clock advances once per input frame. Each worker gets a complete snapshot including any waves still in motion. The canvas shows at most one finished frame per refresh. If painting falls behind, intermediate pictures can be dropped and notes still reach the next snapshot. This can cost an extra display interval of latency and more CPU and memory. Hosts should skip painting hidden layers.

### Kaleidoblot renderer

WebGL 2 draws the active inks into separate layers and folds them together at each display pixel. Canvas and WebGL share the mirror shapes, chord weights, palette changes and melody memory. Open `kaleidoblot-check.html` to compare the six prints, fifteen pairs, both directions between G and D and a six-way blend. Expect fine differences in p6 where the orbit’s escape time is sensitive to floating-point precision.

### Entropy renderer

Both paths share a 960 × 720 coordinate system, musical clock, ten prints, blends and controls. WebGL draws directly to the mounted canvas on the host thread. The first shader evaluates a grid of contour coordinates for each active layer. The second interpolates the coordinates and applies the melody bends, palette, washes and grain at every pixel. Small rounding differences are visible at some sharp edges. Open `entropy.html` to see the selected renderer and use the link above the drawing to switch. Open `entropy-check.html` to slide between the two renderings of a frozen phrase or check all 56 combinations.

### Flow renderer

Use `mountStudy(element, 'Flow', { quality: 'playback' })` to prefer WebGL 2. The renderer options and fallback are the same as for Entropy. The default `quality: 'full'` keeps Canvas.

Both paths use 48 segments per strand in a 1152 × 648 coordinate system. WebGL 2 integrates the trajectories on the GPU, including during a morph. It prepares upcoming fields and ribbon collisions in small batches over the first few seconds. A jump to an unprepared print can take longer. Floating-point integration and blending can shift individual edges and the colour of overlapping strokes slightly.

Open `flow-check.html` to slide between the two renderings, or check all eight prints and the 28 pairwise midpoints.

## Sound input

`stray-signals-audio.js` turns sound into pulses for hosts that have no notes to send. It is a separate, optional module. The drawings never load it, and nothing is captured until your page calls `start()`. Audio is analysed in the browser. It is never recorded or uploaded.

Put this page beside the scripts and open it over HTTPS or from localhost.

```html
<button id="listen">Use microphone</button>
<div id="art" style="height: 60vh"></div>
<script type="module">
  import { mountStudy } from './stray-signals.js'
  import { analyseMicrophone } from './stray-signals-audio.js'

  const button = document.querySelector('#listen')
  const view = mountStudy(document.querySelector('#art'), 'Flow', { quality: 'playback' })
  const label = () => (button.textContent = mic?.active ? 'Stop' : 'Use microphone')
  let mic, frame

  button.onclick = async () => {
    mic ??= analyseMicrophone(label)
    try {
      await (mic.active ? mic.stop() : mic.start())
    } catch (error) {
      console.error(error) // For example, permission was denied.
    }
    label()
    cancelAnimationFrame(frame)
    draw()
  }
  function draw() {
    if (!mic.active) return
    const { time, pulses } = mic.read()
    view.frame(time, pulses)
    frame = requestAnimationFrame(draw)
  }
</script>
```

Call `analyseMicrophone(onEnded?)` in a user gesture. `onEnded` runs if the device is disconnected.

- `await mic.start(constraints?)` asks for permission and resolves to the input’s name. It resolves to `undefined` if `stop()` or another `start()` came first, and rejects with the browser’s `getUserMedia` error. Pass `{ deviceId }` to choose an input. Echo cancellation, noise suppression and automatic gain are off by default because they remove much of the music.
- `mic.stop()` releases the device and holds `mic.time`, so the next `start()` continues the same drawing. `mic.active` tells you whether it is listening.
- `mic.reset()` returns the timeline to zero. Call `view.frame(null)` at the same time.
- A page inside a frame also needs `allow="microphone"` on that frame.

For a recording, call `analyseAudio(element)` once per media element in a user gesture. The element’s sound then plays through the adapter. Call `signals.resume()` with `element.play()`, read while it plays, and pass `null` to `view.frame` when it seeks. `signals.setVolume(0.5)` sets the output level. A file from another origin must be served with CORS headers and a `crossorigin` attribute, or the browser supplies silence.

Both inputs share these methods.

- `read(levels?)` returns `{ time, pulses, bpm }`, plus `level` from 0 to 1 for a microphone. Call it once per animation frame and share the result between drawings. Each pulse is returned once. `bpm` is an estimate, or `null` when no beat is established.
- `levels` sets the sensitivity and strength of each voice from 0 to 2, for example `{ bass: 0.6, drum: 0 }`. The default is 1. Use `clock: 0` to withhold beats.
- `dispose()` releases everything. Create a new adapter to listen again.

The voices describe musical gestures. They are estimates and don’t identify instruments or recover a score. Pitch is in cents relative to C4. A microphone takes just under a second to learn the sound of the room, then ignores it. [How it listens](https://github.com/ragesoss/stray-signals/blob/v0.20.0/docs/audio.md#how-it-listens) describes the detection. TypeScript users can copy `web/stray-signals-audio.d.ts` as well.

## Six prints from Gȧrt

Open `gart.html` offline for a silent keyboard and a shared phrase. **Manual only** clears the phrase. Choose a voice, an octave and a strength. **Compare** lets you send the same note to two works.

In a host, use the six names individually. Their drawing rules differ. The drawings share `drift` and the five voice names. Each attack takes an `amount` from 0 to 1. Give `pitch` in cents relative to the reference chosen by your player. The keyboard calls zero C4. A clock pulse alone never counts as a note.

```js
const view = mountStudy(element, 'Rugae')
view.frame(0, [
  { name: 'chord', pitch: 0, amount: 0.8, duration: 2 },
  { name: 'bass', pitch: -1600, amount: 1, duration: 0.35 },
])
view.frame(0.12)
view.frame(0.23, [{ name: 'melody', pitch: 700, amount: 0.7 }])
```

Continue calling `view.frame` on your clock. In a performance, feed the pulses once when due. Call `view.frame(null)` to clear them.

- **Pale Circles** assigns 144 pitches from −7200 through +7100 cents to stacks. Each column holds a pitch class. Zero is row six, column six. Move up a row for an octave. The columns are staggered by five rows and wrap at the edges. Melody leaves vermilion, bass indigo, chords violet, plucks teal and drums amber. To show the whole voicing, send one `chord` pulse per pitch. Unpitched attacks step through the grid.
- **Rugae** grows a ring of 12,000 points when mounted. The worker shows its construction for the first few seconds and keeps the incoming note times. A pitch aims the strike around the ring and an octave moves it farther out. A strong bass at −1400 cents or below can cross all the folds. It rises through eight layers to the ivory edge. Send one chord root and its `duration` to colour the print for the life of that chord. Simultaneous chord tones mix on the colour wheel. Melody and plucks trace ripples along the edge.
- **Awaking** lights 200 threads from the centre. Each attack starts new bends in the threads before the last ones die away. Melody opens two arms, chords six and plucks nine. Bass opens the whole field. Pitch turns the arms through a full circle per octave. The last release leaves a single point.
- **Orb2** uses pitch to pick a place around the disc. Bass pushes a swell through the current. A red curl follows the melody. Teal plucks turn against it. Chords twist the nearby threads and drums make short ripples.
- **Rects Over** maps each semitone to a group of sheets. Bass slides them. Melody and plucks tug at opposite corners, chords open them and drums squeeze. Changing the geometry makes new intersections appear.
- **Autobiography** uses Gȧrt’s own history. The five voices play the five annual rings. Bass plays 2022, chords 2023, drums 2024, melody 2025 and plucks 2026. Pitch selects a place in the year. Zero lands in mid-January. Each semitone advances a month. Higher octaves travel faster. An unpitched note visits the next new project in its year.

## Placards

This build includes short, plain-text labels for 79 playable selections and 12 collections. Read them without mounting a canvas or making a network request. In the silent example, expand **About this work** to follow the current pattern.

```js
import { collections, collectionInfo, placardFor, studyInfo } from './stray-signals.js'

const work = placardFor('Reflections')           // also studyInfo('Reflections').placard
const series = collectionInfo(work.collection)  // Circles
const bloom = placardFor('Entropy', 'Bloom')    // also studyInfo('Entropy').patternPlacards.Bloom

for (const name of collections) {
  const { placard, pieces } = collectionInfo(name)
  console.log(placard.title, placard.description)
  for (const { study, pattern, placard } of pieces) {
    // Select with mountStudy(element, study, { values: { pattern } })
    console.log(study, pattern, placard.title)
  }
}
```

- Each placard has a `title`, `artist`, `href` to the work or its source, and a parent `collection` name when applicable. `description` explains the drawing rule. `response` describes how Stray Signals connects it to music. Keep using `studyInfo(name).credit` for attribution and licensing.
- A placard can also carry a `sources` array. Show each `role` with a link from `name` to `href`. The painted scroll credits the landscape, oil, noise method, palette curators, printmakers and musical adaptation this way.
- `date` is either null or an object with `value`, `kind` and an evidence link in `href`. An `artwork` date keeps the precision supplied by the artist, for example 2003-06 for June 2003. Label a `source` date “Revision” and keep its YYYY-MM-DD string intact. It dates a documented upstream revision. The artwork may be older.
- `collectionInfo(name).pieces` lists only the bundled selections. Gȧrt, Swirl, Circles and Licium group separately mountable studies. The other eight collections each have a pattern menu. Their study placard is the collection placard and each pattern has its own. Substrate, Harmonium, Soundings and The painted scroll stand alone.
- For one placard use `placardFor(name, view.canvas.dataset.pattern)`. This follows the dominant pattern, switching halfway through a two-print morph. Before a pattern is available, the result is the study placard. Use the study name to distinguish Flow’s Echoes from Entropy’s Echoes. Unknown names and invalid study and pattern pairs return `undefined`.

### Code credits

Each placard has two code records. `code.original` describes the artist’s selected source files. `code.adaptation` describes the Stray Signals study modules. Both give a total in `lines`, a `byLanguage` breakdown and a `files` array with a direct link per file.

```js
const { code } = placardFor('Entropy', 'Echoes')
console.log(code.original.byLanguage) // { GLSL: 63, Fennel: 51 }
for (const { name, href, lines, language } of code.original.files) {
  const link = document.createElement('a')
  link.href = href
  link.textContent = name + ' · ' + lines + ' lines of ' + language
  element.append(link)
}
```

- Counts include comments and blank lines. Each file contributes once per summary. A pattern gets its own sketch files. The collection covers the bundled selection, including shared sources such as Flow’s field modules and Gȧrt’s palette. Frameworks and unrelated works in the artist’s repository fall outside these counts.
- When `code.original.files` is empty, link to `placard.href` in place of an original line count. Harmonium draws on Jeff Palmer’s essay. Autumn leaves composite starts with photographs. Light & Ink has only Stray Signals source files. A zero total means there were no source files to count.
- `code.shared` means the same Stray Signals module draws multiple works. Label its size as a shared module. The adaptation count excludes player infrastructure and generated `swirl.js`. The Swirl adapter is `art.js`. Protonk’s scripts have their own original credits.
- Autobiography counts the two Kotlin files, the JavaScript renderer and the Python data preparation script. The original history table and the generated data module travel with the sources and contribute no lines to these counts.
- The artist links point to pinned revisions where available. [Tarbell’s linked Processing sketch](https://www.complexification.net/gallery/machines/substrate/appletl/substrate_l.pde) is a later edition of the 2003 work. Its 273 lines are measured separately from the independent JavaScript interpretation. No Processing source ships in this kit.
- `code.adaptation.files` links resolve relative to the installed module and expect the optional `source/` directory. Hosts that skip this folder can still show counts and original links. The silent example uses `code-links.js` for its file list. Only opening a link requests the code.

## Playing individual studies

### Light & Ink

[Watch the M alongside Kaleidoblot](https://ragesoss.github.io/stray-signals/walk/?study=Kaleidoblot&mark=m&palette=quarter&t=34.2) or [try the colour controls](https://ragesoss.github.io/stray-signals/#study=Light+%26+Ink). Choose **Custom** for three colour pickers. **Copy API settings** gives you the options object for either mount below.

If you already use Stray Signals, mount a second view in a sized element. Give both views the same batch of due pulses once per frame, including frames with no new notes.

```js
import { mountStudy } from './stray-signals.js'

const main = mountStudy(document.querySelector('#stage'), 'Kaleidoblot')
const badge = mountStudy(document.querySelector('#badge'), 'Light & Ink', {
  values: { mark: 'm', transparent: true, palette: 'quarter', tonic: 9 }
})

function draw(seconds, pulses) {
  main.frame(seconds, pulses)
  badge.frame(seconds, pulses)
}
```

For **just the marks**, serve `web/stray-signals-logo.js` by itself. The module exports `mountLogo`, `marks` and `palettes`. It needs no worker, audio adapter or other scripts. Keep both `.d.ts` files for TypeScript. The returned view has `canvas`, `frame` and `dispose`. It draws at rest on mount and follows the host’s clock and element size. Try 60 × 40 CSS pixels for M, 38 × 40 for S or 84 × 40 for the pair.

```js
import { mountLogo } from './stray-signals-logo.js'

const mark = mountLogo(document.querySelector('#badge'), {
  values: {
    mark: 'pair',
    palette: {
      rgb:  ['#ffc35c', '#35d5ca', '#e988fe'],
      cmyk: ['#764700', '#007e79', '#984e93']
    }
  }
})
mark.frame(0, [{ name: 'chord', tones: [900, 1200, 1600] }])
mark.frame(0.7, [{ name: 'melody', pitch: 1100 }])
mark.frame(1.4)
```

| Value | Meaning |
| --- | --- |
| `mark` | `'m'` for Mode Collapse, `'s'` for Stray Signals or `'pair'` (default). Mount twice to put M and S in separate elements. |
| `palette` | `'triad'` (default), `'complement'` (split complement), `'quarter'` (quarter turns), `'split'` (split accents), `'fifths'` (analogous) or `'tonal'`. Read `studyInfo('Light & Ink').palettes` and `.marks` for the lists. |
| Custom `palette` | Pass three hex colours in **root, third, fifth** order, e.g. `['#fee881', '#78ccee', '#ed779d']`, or give each medium a trio as above. Use `#RGB` or `#RRGGBB`. Both trios specify exact screen colours. An invalid palette falls back to Triad. |
| `medium` | `'both'` (default) gives M light on dark and S ink on paper, sharing a tonic dot. `'rgb'` or `'cmyk'` gives both the same medium. Use RGB on dark headers and CMYK on light ones. |
| `transparent` | Set to `true` to draw on the host background. Default `false`. |
| `tonic` | Integer semitones from C, default A (9). The six presets rotate around the circle of fifths. Custom colours stay fixed and incoming notes take their roles in the new key. The dot always uses the root. |
| `relativePitch` | Set to `true` for cents from the tonic. Default `false` for cents from C. Octaves are equivalent. |
| `holdVoices` | The opening colours stay with the voices until they converge. Set to `false` to follow the written chord changes along the curves. |

A pitched `bass` attack colours the low line, `melody` and `pluck` the high one. A `chord` with a single `pitch` colours the middle line. Send `tones` in cents to play all three lines at once. The first three entries go to the pens in order. If your host already sends three or more simultaneous chord pulses for a chord map, they play low, middle and high in arrival order. Further tones share the high line. Beats, drums and unpitched hits are ignored. Reduced motion keeps the resting mark.

Colour takes 1.6 seconds per mark. An independent S starts at its dot immediately. In the pair, it receives the note from M. Each point fades back over 0.75 seconds. For a seek, send `frame(null)`, then one frame at the target time with the preceding 3.95 seconds of attacks and their original timestamps. A palette change through the third argument of `frame` preserves the notes in flight. As with all views, frame values override mount defaults for that call. Dispose each view when its element goes away.

[Explore the score, compare keys and export SVG or PDF](https://ragesoss.github.io/stray-signals/unison/) · [Drawing rules and source](https://github.com/ragesoss/stray-signals/tree/v0.20.0/design/unison)

### Collections and blends

Check `studyInfo(name).patterns` for the exact names. Omit `values.pattern` to use the phrase-driven cycle in `studyInfo(name).rotation`. Pass one name to stay there, an ordered array to make a playlist, or a pair to place the drawing anywhere between two members of the same series. Send the pair with each frame as you change `mix` from zero to one.

```js
const view = mountStudy(element, 'Harmongraph')
view.frame(0, [], { pattern: 'HD' })
view.frame(0.2, [{ name: 'pluck', pitch: 700 }], {
  pattern: { from: 'HD', to: 'HH', mix: 0.5 },
})
```

- [Harmongraph](http://127.0.0.1:8000/web/example.html?study=Harmongraph&blend) interpolates the equations of the pencils before drawing. All 28 pairs respond throughout the change.
- **Constraints** changes the angle and length of the pens’ next steps. Earlier branches keep their bends.
- **Kaleidoblot** turns the mirrors, moves the inversion circle and folds both inks through the same wedge. With music playing, reversing the pair changes the route through the midpoint.
- **Fractals** projects the same quadratic orbit through three different views. Small details soften near the projection’s pole.
- **Systems** replaces individual strokes as a curved boundary moves across the page. A pulse can reroute two parallel paths. The ten choices run from Geomorphology through Theology.

Read `view.blend` on your display loop to follow all the prints in the drawing. It is a read-only snapshot of the last frame shown. Worker rendering can finish after `frame()` returns. The weights can change while the dominant name in `view.canvas.dataset.pattern` stays the same.

```js
function describeBlend(name, view) {
  return view.blend.map(({ pattern, weight }) => {
    const { title } = placardFor(name, pattern)
    const percent = weight < 0.01 ? '<1' : weight > 0.99 && weight < 1 ? '>99' : Math.round(weight * 100)
    return title + ' ' + percent + '%'
  }).join(' · ')
}
```

Before the first paint and for studies without a pattern menu the list is empty. A single print has weight 1. A morph lists the source and destination with weights `1 - mix` and `mix`, omitting zeroes. These are the drawing parameters. A reveal from the centre, for example, can cover very little area at a mix of 0.25.

### Licium

[Play a thread](http://127.0.0.1:8000/web/licium.html). Watch the first three attacks on E4, then try the same pitch with a short pluck and a long bass note.

**Licium** lets notes change the order of a comb sort. **Licium Waves** starts with 56 straight threads. Each pitch owns one thread. Its waves spread and change shape as they travel. The sideways moves from the sort guide the bends. Use cents relative to your chosen zero. The 56 pitches run from −2400 through +3100 in semitone steps. Other pitches round to a semitone and fold by octave. Without a pitch, attacks step through the threads.

Bass and pluck travel up. Melody, chord and drum travel down. Set `direction` on a pulse to override this. Send the same pitch twice from opposite ends to see the waves meet. The two waves can reinforce or cancel each other. When the last wave leaves, the threads hang straight again.

Try one pitch with different voices. A `bass` attack rolls into broad turns, while a `pluck` breaks into tighter folds. A stronger `amount` increases both the reach and the fine ripples. A long `duration` in seconds spreads the folds out. Clock pulses set the beat used to interpret durations and the rate of the oscillations at the next attack. A fresh strike within three beats of the previous note on that thread takes its starting phase from the gap between them. `drift` controls travel speed.

```js
const cloth = mountStudy(element, 'Licium Waves')
cloth.frame(0, [
  { name: 'melody', pitch: 700, direction: 'up' },
  { name: 'melody', pitch: 700, direction: 'down' },
])
cloth.frame(0.6)
```

To catch Spasić’s print, send all 56 pitches upwards together at full strength, with no duration. With the default drift, the waves line up 1.7 seconds later. Continue advancing the clock and the print travels out of the frame. With reduced motion, pitches tint straight threads instead.

```js
cloth.frame(null)
cloth.frame(0, Array.from({ length: 56 }, (_, i) => ({
  name: 'melody', pitch: (i - 24) * 100, amount: 1, direction: 'up',
})))
cloth.frame(1.7)
```

### Swirl and unexpected pitches

[Glider](https://protonk.github.io/swirl/glider/) and [In Passing](https://protonk.github.io/swirl/) are by Protonk. The default keeps the artist’s rules. Bass and melody light the two travellers in Glider or mark the round and square pencil ends in In Passing. To let selected notes change the rules, supply `stablePitches`. The host chooses which voices and pitches to send. No key detection or audio input is required.

```js
// Use the same reference for both the allowed notes and the incoming pitches.
// With C at zero, C, E and G are stable in every octave.
const view = mountStudy(element, 'Glider', {
  values: { stablePitches: [0, 400, 700], tolerance: 25 }
})
view.frame(0, [{ name: 'bass', pitch: -1200 }])
view.frame(1, [{ name: 'melody', pitch: 1600 }])
view.frame(2, [{ name: 'melody', pitch: 600 }]) // F♯ turns a guest
// Continue calling frame on the host clock through the meeting.
view.frame(8, [{ name: 'melody', pitch: 600 }]) // split the survivor
```

- `pitch` and `stablePitches` use cents, with 1200 per octave. For MIDI notes multiply by 100. For frequencies use `1200 * Math.log2(hz / referenceHz)`. The choice of reference is yours.
- `tolerance` is the inclusive distance to the nearest stable pitch class, default 25 cents, clamped to 0–600. A pitch of 1190 is ten cents from zero. An omitted or empty set disables new disruptions. Unpitched attacks still light the drawing. Zero strength, unknown voices and nonfinite pitches cannot break a rule.
- Set defaults at mount or override them for each frame. All notes delivered together use that frame’s set. Split deliveries at a key change if they need different sets. A new set affects future decisions. It leaves existing changes in place. Call `frame(null)` to clear the history. Reduced motion holds the opening geometry and limits responses to accents.
- **Glider** uses an outside pitch to turn the incoming guest at the next meeting. The triangle turns amber while the change is pending. The usual opening produces a lone traveller that calls 68. An outside pitch during the solo mirrors the traveller at its next arrival and builds a new table two calls ahead. Multiple outside notes before the same arrival count once. Changing `turned` restarts with either two matching slips (`true`) or the original opposite pair (`false`).
- **In Passing** starts all seven pencils together. An outside pitch offsets one pencil over 1.2 seconds. Melody advances it and bass pulls it back by `1.5 * amount` moves before easing. Offsets accumulate. Round the pitch class to a semitone from 0 to 11, wrapping at the octave, and take the remainder modulo 7. Indices 0, 1–2, 3 and 4–6 belong to Three, Four, Five and Six respectively. With C at zero, F♯ selects the third pencil on Six. `focus: 6` enlarges Six. Add `pencil: 3` to isolate that pencil. Focus accepts 3 through 6. Pencil numbers are one-based within the focused sheet. These controls only affect the view.
- The experiments named Tidal and Epicycle in 0.3.0 used independent curves. For saved selections, `studyInfo` and `mountStudy` accept those names as aliases for Glider and In Passing respectively. Display the returned `name` and linked credit. Only the current works appear in `studies`.

### Substrate

[Try the silent rate test](http://127.0.0.1:8000/web/example.html?study=Substrate&melody). Move the slider between zero and six notes per second. Every accepted note strikes a line, including notes with identical timestamps. Clock ticks draw nothing. Hosts wanting a melody-only picture send only `melody`. Forward each onset exactly once, including simultaneous ones. A fast phrase fills the sheet more quickly. Strength changes both reach and weight. Melody pitch class sets the wash colour and the lean from perpendicular. The strike starts immediately and reaches about 95% of its length by 130 ms. Only the new seam flashes. The wash spreads for 0.9 seconds. The drawing forgets seams by age at 40 seconds. Reduced motion paints the settled stroke immediately.

### Reflections

`mountStudy(element, 'Reflections')` plays one study from Akshay Nair’s Circles. The light starts at the right edge of a circular mirror. Time and clock ticks carry it around the rim and into the interior. Set `drift` to zero at mount to hold the original arrangement until a note arrives. Bass pulls the source inwards, melody nudges it along the arc and chords steer its bearing. A pluck lights a narrow fan selected by pitch. A drum lights a broad wave. Both travel at constant speed along the paths set when the note arrived, even while the source moves. Reduced motion keeps the source still and allows small brightness changes.

### Autumn leaves composite

[The 2008 print](https://www.flickr.com/photos/ragesoss/3124651478) is the resting state. Picasa’s two projects show the same sixteen photographs first as a pile of prints and then as one Multiple Exposure. The `Picasa.ini` records preserve ten crops, six automatic lighting adjustments and a reduction in saturation. The [reconstruction notes](https://github.com/ragesoss/stray-signals/blob/v0.10.0/studies/autumn-leaves/README.md) explain how the second crop of one photograph and the one-sixteenth weights were recovered.

```js
const name = 'Autumn leaves composite'
const view = mountStudy(element, name, {
  values: { pattern: 'Surfacing', tune: { photos: 0.5 } },
})
view.frame(0, [{ name: 'chord', pitch: 0, duration: 2 }])
view.frame(0.25, [{ name: 'melody', pitch: 400, amount: 0.95 }])
view.frame(0.5)
```

Send **bass**, **melody** and **pluck** with pitch in cents, strength in `amount` and optional duration in seconds. Each voice has its own set of photographs. Pitch chooses a photograph and a location. Give **chord** the root pitch once per change. Roots a fifth apart make similar bends. **Drum** contributes to the swell. No clock pulses are needed. Keep sending frames through a rest. Six seconds after the last sound the photographs start their twenty-second return.

- **Equal parts** keeps all sixteen equally bright. **Siblings** changes the arrangement. **Sixteenths** and **Embers** draw colour out of the exposures.
- **Focus** brings a strong melody note into view. **Ensemble** lets a swell thin the mix as well. **Surfacing** reveals a photograph for each pitched attack in the three solo voices. The offline demo starts here.
- With no pattern, the first chord starts a timer. The next chord more than 40 seconds later starts a 12-second transition. Pass a playlist or an explicit pair for [other blends](#collections-and-blends).
- `drift` scales movement. Reduced motion holds the positions and lets the mix change. `tune.photos` ranges from 0 for equal weights through 0.5 for the chosen pattern to 1 for a photograph on each note and thinning on swells.
- For finer control read `studyInfo(name).tuning`. The `dial` names the main setting. Each entry in `knobs` has a label, maximum and explanation. The seven `presets` give the starting values. Pass any of `hang`, `lean`, `key`, `thin`, `focus`, `every` and `soft` in `values.tune` from 0 to 1. Overrides apply before the dial. Omitted keys follow the blend.

The module fetches about 2.8 MiB from `./autumn-leaves/` relative to its own URL when mounted. Send frames immediately. The first paint includes attacks received during loading. `view.canvas.dataset.ready` becomes `'true'` after paint. Handle a missing file or unavailable WebGL 2 with `onError`. Disposing cancels outstanding requests. The standalone HTML embeds all exposures.

### The painted scroll

Huang’s drawing arrives from the right on blank paper. The contours appear first, then the detail. A broad brush sweeps down and up the paper, laying down a wash of Red Sky oil. Each section keeps its palette as it travels. Melody notes start finer strokes that follow the ink. Bass can pick up wet paint and carry it across a boundary.

```js
const view = mountStudy(element, 'The painted scroll', {
  values: {
    seed: '61',
    scrollPalettes: ['Hokusai2', 'Hokusai3', 'Hokusai1', 'Hiroshige'],
    colorBy: 'chord',
  },
})
```

- Set `seed` to a string of one to nine digits. The default is `'2018'`. Changing the seed or the four palette names starts a new scroll. The default set is `['Hokusai2', 'Hokusai1', 'VanGogh', 'Sunset']`. See `upstream/palettes/colors.js` in the source archive for all 105 names.
- `colorBy: 'phrase'` follows Far afield’s phrase changes by default. All five voices contribute. The clock alone never changes the palette. In `'chord'` mode, send a chord pulse with `tones` in cents, root first, up to twelve pitches. The same chord recalls its colour. With only `pitch`, the recording adapter follows a prominent pitch class and allows at least 2.5 seconds between changes. A number from 0 to 3 holds one of the four palettes for new paint.
- `drift: 1` advances the 960 × 420 canvas by 32 pixels per second of host time. Call `view.frame` on each display refresh, including during rests, to move the paper by fractional pixels. Zero or reduced motion holds the paper still. Attacks can still paint. A backwards seek or a gap over twelve seconds starts a fresh drawing. The visible palette index is `view.canvas.dataset.scrollInk` after each completed frame.

### Soundings

An island rises in 22 seconds, holds its contours for 1.5 seconds and then unwinds over 22 seconds. The next island starts when the last point goes out. A clock scales that pace relative to 120 BPM, between 0.4 and 2.4 times normal. The `drift` slider multiplies it. At zero the construction and ambient tide stand still while incoming notes continue to travel.

```js
const view = mountStudy(element, 'Soundings', { values: { seed: 'Rosa 96419' } })
view.frame(0)
view.frame(14, [{ name: 'melody', pitch: 700, t: 13.6 }])
view.frame(15, [{ name: 'bass', amount: 0.8, t: 14.7 }], { hold: true })
view.frame(16) // Start back from the finished print.
```

- `seed` is a case-sensitive first island name, trimmed to 100 characters. Omit it for a random starting name per mount. The same first name gives the same sequence. Read `view.canvas.dataset.seed` after painting to save the visible island. Use that name as a new first seed to revisit it.
- To scrub, pass `position` in seconds from 0 to 22. Keep supplying the value to hold the stage while notes play. `hold: true` selects the finished print. Omit both to continue. A stopped mount shows the first finished print. Starting the clock begins with the points. Reduced motion keeps a still print.
- Bass spreads the points and pushes the sea inland. Drums quicken the runoff and pull the tide back. Chords change the elevation of the ridges. Melody and plucks pick out points and edges by pitch class. On the finished map, a melody follows a river downstream and a pluck traces the coast. The notes keep travelling forward on the return trip.
- The study prepares one island ahead. Keep sending frames through a seek. If the map is still being generated, the sea clears and the new island catches up to the latest frame.

### Harmonium

[Follow the extended performance in Far afield](https://ragesoss.github.io/stray-signals/walk/?study=Harmonium&t=255). Switch between **Evolve** and **Original** at the same moment to see how the preceding phrases changed the drawing. The browser kit uses the **Short phrases** timing. It takes the ordinary live pulses, with no written score required.

[Compare two silent phrases](http://127.0.0.1:8000/web/harmonium.html). Move the drum across D and the amber fan moves to A. Both drawings keep the ink that came before. At ten seconds the first chord returns, with its curves intact and less room to draw.

```js
const view = mountStudy(element, 'Harmonium')
view.frame(0, [{ name: 'chord', pitch: 0 }, { name: 'bass', pitch: 0 }])
view.frame(1, [{ name: 'drum', t: 0.9 }, { name: 'melody', pitch: 200 }])
view.frame(2, [{ name: 'melody', pitch: 900 }])
view.frame(4) // Let the last lines finish.
```

- Send one `chord` per attack, including repeated strikes, with the root in cents. The nearest semitone modulo an octave selects one of twelve fields. A chord with no pitch moves up five semitones. The field changes only the paths of new lines.
- `bass` starts a broad contour. The pitch of a `melody` note within the octave picks a position along the latest bass contour if it belongs to this field. Otherwise the note seeks an open spot near the circle. At the opening only melody draws in amber. A `pluck` searches for gaps beside recent lines.
- A `drum` tells the next bass, melody or pluck to take the perpendicular path. Several drums before a note still give one turn. A chord or tick leaves the turn waiting. Send simultaneous events in the order you want them applied.
- `breadth` controls how many neighbours a new stroke tries to grow, from a single line at 0 to the largest groups at 1.5. Stronger attacks can grow more lines. As the page fills, the oldest groups give way. During a fast run each note gets fewer neighbours, leaving room for more of the preceding phrase. Once the drawing starts to evolve, a returning voice can lift an earlier group near the same pitch over the same chord after 20 seconds. A full page can still make room sooner.
- The first 28 units of attacks establish the original drawing. Melody counts 1.5 times its strength and the other voices count once. Every 14 units after that, with at least three seconds between changes, a phrase can revise the field and the colour bands for new lines. After each of the four parts of the drawing has heard a phrase, the time between revisions controls how far it turns. Three seconds allow a third of a turn, nine seconds or more allow the full change. Successive changes accumulate even when a phrase reverses the previous turn. The curves widen and narrow over several phrases while the pigments move through seven palettes at a different pace. Existing lines keep their ink. The clock sets no changes in motion on its own. Replay the same pulses from reset to reconstruct the sheet.
- The first 40 pitched melody notes establish the balance of climbs, steps, leaps and thirds. When every other note is a repeating pedal, the listener follows the moving voice for this measurement. Every played note still draws. The first 64 beats of accompaniment influence how the lines bend and how far apart they run. Gaps follow the current colour bands. Later phrases can open new gaps or draw across old ones. Include `bass.duration` in seconds and `clock.beats` for each tick interval. With no clock the listener estimates a beat as half a second. No tune or genre name is used.
- The brush follows the beat, treating each beat as at least half a second and at most 0.9 seconds. The first line starts lightly on the note and deepens over the first beat. Neighbours follow over 1.9 beats. Long lines grow for up to 3.7 beats. Lifted groups fade over 2.8 to 5 seconds, depending on tempo. Keep advancing time through rests to finish the strokes and fades. Freeze time to pause. Reduced motion shows each group complete on arrival and lifts old groups immediately.

### Flow

With [melody input](#melody-input), the eight prints respond to the remembered tune in different ways. In Spiral the launches divide into interleaved arms. In Windblown the sun and the tide move. In Flōra the petals and the lower field of vines respond together. Send the same `melody` object you would give Entropy. For example, use `mountStudy(element, 'Flow', { melody: { written, binding }, values: { pattern: 'Spiral' } })` and send the performed notes with beat positions and lengths.

The host still selects one pattern, a playlist or a pair. To follow a chord chart, pass `{ from, to, mix }` as the pattern and move from one chord’s print to the next. Flow revises each field before mixing the two. The immediate bass, melody, pluck and drum gestures continue over those paths.

[Steer a silent morph](http://127.0.0.1:8000/web/example.html?study=Flow&blend&renderer=webgl2) or pick a name in the example’s Pattern menu. The eight names are Turbulence, Journey, Prominence, Spill, Spiral, Windblown, Echoes and Flōra. Use `studyInfo('Flow').patterns` to build the menu and `.rotation` for the default order. Flow and Entropy each have their own Echoes.

```js
const view = mountStudy(element, 'Flow', { quality: 'playback', values: { pattern: 'Prominence' } })
view.frame(0)
view.frame(0.1, [{ name: 'bass', pitch: 700 }])
view.frame(0.6, [{ name: 'melody', pitch: 700 }])

// Pass a custom rotation on each frame, or set it in options.values.
const order = ['Windblown', 'Echoes', 'Flōra']
view.frame(1, [], { pattern: order })

// A host can steer any pair while notes continue to arrive.
const pattern = { from: 'Spiral', to: 'Turbulence', mix: 0.35 }
view.frame(2, [{ name: 'pluck' }], { pattern, drift: 0.8 })
```

- Omit `pattern` for Cycle, starting with Prominence. A name holds a pattern. A list sets the order. After six seconds, a chord can start a transition once seven beats or eight seconds have passed. Bass can trigger it after twelve beats or eleven seconds. After fifteen seconds any attack works. Clock ticks alone never change the pattern. Transitions take 4.8 seconds.
- Any of the eight prints can move directly into any other. Pass `{ from, to, mix }` as `pattern` on each frame and vary `mix` from 0 to 1. Flow mixes the currents and starting positions before tracing. The endpoints reproduce the individual prints. Read `view.blend` for the contributing prints and weights, or `view.canvas.dataset.pattern` for the dominant name.
- Bass releases fresh particles. Melody turns nearby strands, chord changes the broad bends, pluck sweeps across the field and drum splits some trails. Pitch class in cents places the gesture. With no pitch the renderer assigns positions in a repeatable sequence.
- Time and clock ticks advance the ink. Set `drift` to zero to isolate the voices. Reduced motion holds one pattern, allows manual choices and limits attacks to gentle colour changes.

### Entropy

Try the [silent keyboard](http://127.0.0.1:8000/web/entropy.html). Choose **Single print** and turn Drift down to zero. Response sets how far notes move the forms within a print. Try 0.05 for small movements and 1.5 for large ones. You can change it while a gesture is in flight.

Each note has its own `amount` from 0 to 1. The study applies `response` to the combined motion and highlights. To watch only the changes from [melody memory](#melody-input), set `response: 0` and `drift: 0` and pin one name. Without a melody input these settings hold the drawing still. The `patterns` and `rotation` lists are available from `studyInfo('Entropy')`.

Each `melody` attack sends two bends out towards the edges. The first pitched note sets the middle register. Higher pitches land higher, including across octaves. The bends rise in about a tenth of a second and last longer for sustained notes. Adjust `melodyDepth` from 0 to 1.5 to bring them forward or set it to zero to keep only the slower melodic motion. This slider leaves chord matching unchanged.

```js
const view = mountStudy(element, 'Entropy', {
  values: { pattern: 'Bloom', direction: 'out' }
})
view.frame(0)
view.frame(0.3, [{ name: 'bass' }])

// A custom cycle. Keep passing the same sequence while it plays.
const order = ['Mitosis', 'Echoes', 'Bloom']
view.frame(1, [], { pattern: order })

// The host can also choose an exact point between any two patterns.
const pattern = { from: 'Bloom', to: 'Mitosis', mix: 0.4 }
view.frame(2, [{ name: 'melody', pitch: 700 }], { pattern, drift: 0.5 })
```

- Set defaults in `options.values`. Values passed to `frame` override those defaults for that frame. A reset restores the opening of the current selection.
- A name pins one piece. An array cycles in order, waiting for musical attacks between changes. Omit the setting to cycle through all ten starting with Bloom. Unknown names are ignored. An empty list uses the default order.
- A pair with `mix` from 0 to 1 interpolates the contour fields before sampling the ink. The endpoints reproduce the two named pieces. The [silent example](http://127.0.0.1:8000/web/example.html?study=Entropy&blend) lets you move through the intermediate forms by hand.
- `direction` is `'out'` or `'in'` for Bloom’s central source or sink. `drift` controls the continuous motion. Zero leaves the musical gestures active. Reduced motion holds the geometry and disables automatic rotation.
- With a chord map, `view.blend` reports every contributing print in map order after easing and any pull toward a target. A target outside the map comes last. The weights sum to one before rounding. `view.canvas.dataset.pattern` gives the dominant pattern.

#### Chords as print choices

Entropy and [Kaleidoblot](#kaleidoblot) share this option. Assign two or more distinct pitch classes to each print you want to use. The first entry is the starting print. The app chooses the reference pitch and which notes to send. Here C is zero cents.

```js
const chords = {
  Bloom: [0, 400, 700],       // C E G
  Mitosis: [400, 700, 1100],  // E G B
  Echoes: [700, 1100, 1400],  // G B D
}
const view = mountStudy(element, 'Entropy', {
  quality: 'playback',
  values: { pattern: { chords }, response: 0.8 }
})
view.frame(0, chords.Bloom.map(pitch => ({ name: 'chord', pitch })))
view.frame(2, [{ name: 'melody', pitch: 1100, duration: 4 }])
view.frame(4, [{ name: 'pluck', pitch: 1400, amount: 0.6, duration: 1 }])
// Continue calling frame on the playback clock between and after these events.
```

- Send one `chord` pulse per tone with the same onset time. Each new group replaces the previous held pitches. To map bare fifths, try `{ Bloom: [0, 700], Echoes: [700, 1400] }`.
- Pitched `bass`, `melody` and `pluck` notes join for their duration in seconds, with a minimum of 0.38 and a default of 1.1. Drums and unpitched attacks still move the lines. Rests hold the last matched shape as temporary tones release.
- Matching rounds to the nearest semitone modulo an octave. The strongest doubling counts once. Each pitch favours the most complete chords containing it. A tie shares its pull in proportion to the quietest sounding member of each chord. With equal strengths, adding B to C major gives Bloom and Mitosis half each. D brings in Echoes.
- Changes ease over 1.8 seconds and can overlap. Entropy combines contour levels before sampling the ink. Kaleidoblot combines the mirrors before folding. Reduced motion holds the first mapped print. Larger chords can cost more to draw because every contributing field is evaluated.

To resolve on a particular harmony, keep the same chord map and supply `to` and `mix` together. The host chooses when and how far to move. This example reaches Bloom midway through a tonic chord and stays there until the last quarter. Pass every pulse as usual. The other prints keep following the music while Bloom is visible.

```js
// progress is the fraction of the current chord that has elapsed, from 0 to 1.
const x = isTonic ? Math.min(1, 2 * progress, 4 * (1 - progress)) : 0
const mix = x * x * (3 - 2 * x)
view.frame(t, pulses, { pattern: { chords, to: 'Bloom', mix } })
```

At 0 the entire live blend is visible. At 1 the named print receives all the weight, with its full response to the notes. An intermediate value such as 0.6 leaves 40% of the blend. The target can be any print in the selected study.

### Kaleidoblot

Pass one of `p1` through `p6`, a playlist, a pair or a [chord map](#chords-as-print-choices). The default rotation visits p3, p2, p6, p1, p4 and p5. Each ink keeps its own musical gestures. All contributing prints share one changing wedge and inversion circle. `view.blend` reports their weights.

The folds always repeat around the meeting point of the mirrors. The number of repeats can change during a blend. For example, p5’s seven spokes split into fourteen to share a half-turn with p2’s eight. This also applies to interrupted blends and evolved prints, so saved melody rules can look different from v0.16.0.

For a chord map the intervals between departing and arriving notes steer the mirrors. G → D and D → G can have identical ink weights and different folds. To conduct a pair yourself, send the current print as `from`, the destination as `to` and increase `mix` from 0 to 1 on each leg. The sounding voices steer the bend. A silent pair keeps the same midpoint in both directions. The bend leaves the endpoint prints, zoom and centre unchanged.

With [melody input](#melody-input), the performed line changes the angle of the mirrors and rewrites the ink inside each wedge. These changes happen before the chord blend. Two independent booleans control the framing.

- `values.movingCenter` defaults to `false`. The straight mirrors meet at the centre of the canvas. Set it to `true` to let the remembered melody move that point.
- `values.zoom` defaults to `true`. Each print has its own scale and the melody can change it. Set it to `false` to hold p3’s opening magnification across all six prints and their blends.

Set either option at mount or override it for one frame. For example, `view.frame(t, [], { movingCenter: true, zoom: false })` lets the centre move at a fixed scale. Both switches leave the notes, chord weights and ink gestures intact.

This example gives the four chords of *Mode Collapse* their own prints and lets pitches outside the chart reach the other two.

```js
const chords = {
  p3: [900, 0, 400],        // Am
  p2: [400, 800, 1100],     // E
  p6: [200, 500, 900],      // Dm
  p1: [400, 800, 1100, 200], // E7
  p4: [1000, 300, 700],
  p5: [100, 600],
}
const view = mountStudy(element, 'Kaleidoblot', {
  melody: { written, binding },
  quality: 'playback',
  values: { pattern: { chords }, drift: 0.36, movingCenter: false, zoom: true },
})
```

Send one chord pulse per tone at the same time. To give E7 its own opening without sharing pitches with E, put p1 first in that chord’s map and leave out p2. You can still lean toward p2 by sending `to` and `mix`. A host can keep a static map instead and let shared pitches divide their votes.

## Migrating from 0.1.0

This is a breaking change. The [0.1.0 kit](https://github.com/ragesoss/stray-signals/releases/tag/v0.1.0) remains available for hosts that call `installModeCollapse()`. Update the host integration before replacing its scripts. The app now mounts a study in its own element, sends due pulses instead of the raw event queue and manages its own UI. No page patch is required by the library.

## Source and credits

**Autumn leaves composite** and the sixteen [photographs](https://www.flickr.com/photos/ragesoss/albums/72157603050156971) are © 2008 Sage Ross. The pictures and adapted imagery carry [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Stray Signals crops and resizes the exposures and animates their positions, colour, focus and weights. Credit the photographer with `credit.text`, link the print with `credit.href` and the licence with `credit.sourceLicense.href`. Read the album and individual frame URLs from `credit.photographs.album` and `credit.photographs.sources`. The links also appear in `licences/stray-signals.txt`. The new code uses BSD-2-Clause.

The painted scroll adapts [Lingdong Huang’s {Shan, Shui}*](https://github.com/LingDong-/shan-shui-inf/) and uses [Adam Hyland’s Red Sky oil](https://github.com/Protonk/redsky). Keep both MIT notices and the MIT notice for Blake Robert Mills’s [MoMAColors](https://github.com/BlakeRMills/MoMAColors). Mills’s [MetBrewer](https://github.com/BlakeRMills/MetBrewer) and Jake Lawlor’s [PNWColors](https://github.com/jakelawlor/PNWColors) provide CC0 palettes.

Soundings draws on [Sage Ross’s 2019 Ruby experiment](https://github.com/ragesoss/therubytrader/blob/1115cf5d52c6b97abdadfc1bd257fab5dc0f195f/utilities/map_fetcher.rb) for The Ruby Trader and [Amit Patel’s polygonal map method](https://theory.stanford.edu/~amitp/game-programming/polygon-map-generation/). The executable [generator](https://github.com/ragesoss/therubytrader/tree/2a4ea713b028cc258b68865d6c16561a7d2ece54/docs/js) comes from the game’s 2026 rewrite. Keep Ross’s MIT notice for the included generator files, Mapbox’s ISC notice for Delaunator and the Unlicense for robust-predicates.

Original Stray Signals code uses BSD-2-Clause. Glider and In Passing adapt [Protonk’s Swirl](https://github.com/Protonk/swirl/tree/aab62f196be4e58316e2a9b581eed201a264a4e2/site). Keep the MIT notice for Adam Hyland. SF12, Overtone, Aestus Lagoon, Harmongraph and both Licium versions adapt [Igor Spasić’s Gȧrt](https://github.com/igr/gart/tree/b1d72bb12787bf58975272a1e7d43d32d7f31dc3) under BSD-2-Clause. The [six further Gȧrt adaptations](https://github.com/igr/gart/tree/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5) include his original notices, Kotlin files and the history table used by Autobiography. Substrate is an independent interpretation of [Jared S Tarbell’s growth rule](https://www.jaredstarbell.com/algorithms/substrate/). It includes no Tarbell or XScreenSaver code or artwork. Harmonium interprets [Jeff Palmer’s account](https://jpalmer.dev/2022/07/harmonium/) independently and includes no Palmer code or images. Entropy adapts [Akshay Nair’s shaders](https://git.ediblemonad.dev/art-playground-love/tree/art/entropy?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) under MIT. Flow adapts [his Fennel particle studies](https://git.ediblemonad.dev/art-playground-love/tree/art/flow?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) under MIT. Reflections adapts [Circles p6](https://git.ediblemonad.dev/art-playground-love/tree/art/circles/p6.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) under MIT. Constraints, Kaleidoblot, Fractals and Systems also adapt [Nair’s work](https://git.ediblemonad.dev/art-playground-love/tree/art?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) under MIT. Retain his notice with the library. See `manifest.json` and `licences/stray-signals.txt` for the credits, changes and notices.

Extract `licences/stray-signals-source.zip` separately. Run `npm ci`, `npm test` and `npm run release` with Node 22 and Python 3. The build checks source pins and produces the ZIP and checksum in `dist/`. The [full project](https://github.com/ragesoss/stray-signals) also includes the development gallery and host previews.
