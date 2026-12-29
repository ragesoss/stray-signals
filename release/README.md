# Stray Signals 0.3.0 · Browser API

[Try it](#try-it) · [Choose a study](#choose-a-study) · [Playback](#drive-a-mount) · [Source and credits](#source-and-credits)

[Download the ZIP and checksum](https://github.com/ragesoss/stray-signals/releases/tag/v0.3.0). Serve `web/stray-signals.js` and `web/stray-signals-worker.js` side by side on the same origin. TypeScript projects can copy `web/stray-signals.d.ts` alongside them. Keep the notices in the files. The library uses browser JavaScript modules and Canvas 2D. It needs no other runtime dependencies.

Your app chooses a study, provides a sized element and calls `frame` on its own clock. It owns event mapping, playback, controls and study selection. Stray Signals appends one canvas. You can mount several studies independently.

## Try it

Unzip the download, run `python3 -m http.server 8000 --bind 127.0.0.1` in that directory and open the [silent example](http://127.0.0.1:8000/web/example.html). Tap Bass, wait for a line to grow, then tap Melody. Switch to Aestus Lagoon and try the same two signals.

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

## Drive a mount

- `view.frame(seconds, pulses = [], values = {})` draws at the given time in seconds. Send each due pulse once. Keep calling through rests. Hold the clock and skip calls to pause. Passing an earlier time starts a new run.
- `view.frame(null)` restores the opening image and clears pending activity. Use it before a forward seek to skip the intervening passage.
- `view.canvas` is the mounted canvas. CSS controls the size of the parent. The two responsive studies track resize automatically. The five fixed-size studies keep their proportions.
- `view.dispose()` removes the canvas, disconnects observers and terminates the worker. Cancel the host's animation callback when leaving. To switch, dispose the old mount and mount the new study.
- `options.reducedMotion` defaults to the browser preference at mount time. Pass a boolean to override it. Remount to apply a change. Setup errors throw. A rendering failure disposes the mount and calls `options.onError(error)`, which defaults to logging. When worker rendering is unavailable the studies can draw on the main thread.

```js
view.frame(2.15, [
  { name: 'clock', t: 2, beats: 0.25 },
  { name: 'bass', t: 2.1, pitch: 700, amount: 0.8 },
  { name: 'drum', source: 'kick' },
], { pigment: 0.6 })
```

- Voice names are `bass`, `melody`, `chord`, `pluck` and `drum`. An optional `t` is the onset in seconds on the same timeline, defaulting to the current frame time. Send future events when they become due. Unsupported names and future events are ignored. Simultaneous attacks keep their order.
- `amount` is strength from 0 to 1, default 1. Zero is silent. Optional `pitch` is in cents, with 1200 per octave. The studies use pitch class. Optional `duration` is in seconds. A `source` string can distinguish gestures such as kick and hat.
- The `clock` pulse is independent of note attacks. Send a tick at each beat, or set `beats` to the fraction since the previous tick, e.g. 0.25 for sixteenths. The default is 1. Keep sending ticks through rests for continuous tempo-driven movement.
- Set defaults in `options.values`. Per-frame values override them for that frame. Continuous controls range from 0 to 1.5 and default to 1. Send the current value every frame while overriding it. Substrate keeps existing pigment on the sheet.

## Choose a study

The module exports `version`, `studies` (an array of names), `studyInfo(name)` and `mountStudy(root, name, options?)`. Names are case sensitive. `studyInfo` returns read-only metadata or `undefined` for an unknown name. Each entry has `name`, `inputs`, `credit` (artist and href, or null for an original), and `control` (key, label, min, max, initial, or null).

| Study | Accepted inputs | Optional value |
| --- | --- | --- |
| SF12 | bass, melody, pluck | |
| Tidal | bass, melody | |
| Epicycle | bass, melody | |
| Overtone | all five voices and clock | `lens` adjusts refraction |
| Substrate | all five voices and clock | `pigment` adjusts new washes |
| Aestus Lagoon | all five voices and clock | `swell` adjusts wave height |
| Flow | all five voices and clock | `drift` sets speed, `pattern` chooses among eight particle fields |

## Flow

[Steer a silent morph](http://127.0.0.1:8000/web/example.html?study=Flow&blend) or pick a name in the example’s Pattern menu. The eight names are Turbulence, Journey, Prominence, Spill, Spiral, Windblown, Echoes and Flōra. Use `studyInfo('Flow').patterns` to build the menu and `.rotation` for the default order. Flow credits Akshay Nair in `studyInfo('Flow').credit`. Link `credit.text` to `credit.href` in your player.

```js
const view = mountStudy(element, 'Flow', { values: { pattern: 'Prominence' } })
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
- A pair mixes the currents and starting positions before tracing. At 0 and 1 it produces the individual patterns. The current dominant name is available as `view.canvas.dataset.pattern`.
- Bass releases fresh particles. Melody turns nearby strands, chord changes the broad bends, pluck sweeps across the field and drum splits some trails. Pitch class in cents places the gesture. With no pitch the renderer assigns positions in a repeatable sequence.
- Time and clock ticks advance the ink. Set `drift` to zero to isolate the voices. Reduced motion holds one pattern, allows manual choices and limits attacks to gentle colour changes.

## Migrating from 0.1.0

The 0.2.0 browser API continues to work. Moving from 0.1.0 requires a host change. The [0.1.0 kit](https://github.com/ragesoss/stray-signals/releases/tag/v0.1.0) remains available for hosts that call `installModeCollapse()`. Update the host integration before replacing its scripts. The app now mounts a study in its own element, sends due pulses instead of the raw event queue and manages its own UI. No page patch is required by the library.

## Source and credits

The shared library and original work use BSD-2-Clause. SF12, Overtone and Aestus Lagoon adapt [Igor Spasić’s Gȧrt](https://github.com/igr/gart/tree/b1d72bb12787bf58975272a1e7d43d32d7f31dc3) under BSD-2-Clause. Substrate is an independent interpretation of [Jared S Tarbell’s growth rule](https://www.jaredstarbell.com/algorithms/substrate/). It includes no Tarbell or XScreenSaver code or artwork. Flow adapts [Akshay Nair’s particle studies](https://git.ediblemonad.dev/art-playground-love/tree/art/flow?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) under MIT. Keep his notice with the library. See `manifest.json` and `licences/stray-signals.txt` for the credits, changes and notices.

Extract `licences/stray-signals-source.zip` separately. Run `npm ci`, `npm test` and `npm run release` with Node 22 and Python 3. The build checks source pins and produces the ZIP and checksum in `dist/`. The [full project](https://github.com/ragesoss/stray-signals/tree/v0.3.0) also includes the development gallery and host previews.
