# Unravel · Stray Signals 0.19.0

[Download the evaluation add-on](https://github.com/ragesoss/stray-signals/releases/download/v0.19.0/stray-signals-unravel-0.19.0.zip) · [SHA-256](https://github.com/ragesoss/stray-signals/releases/download/v0.19.0/stray-signals-unravel-0.19.0.zip.sha256) · [Source](https://github.com/ragesoss/stray-signals/tree/v0.19.0/covers) · [Credits and terms](#credits-and-terms)

A written tune gives a 256 × 256 print its identity. Transpose the whole line or change the band and the opening stays the same. As the played notes depart from the score, the print changes. Play the written line again and the image finds its way home. A faithful repeat leaves it still.

This optional download is for **noncommercial research and evaluation**. The host supplies the music and chooses when to offer a cover. The regular player and study list never load Unravel. The archive contains the renderer and its dependencies. It contains no finished covers, scores or recordings.

## Memory and playback

**One active model increased desktop browser memory by roughly 550–620 MiB.** This is the change in process-tree resident memory (RSS), including shared pages. It is a rough observation, neither a heap measurement nor an upper bound. A small display and long intervals between prints still leave the model resident.

| Cost | Observation | Implication for a player |
| --- | --- | --- |
| First load | About 61 MB of model and runtime files plus 296 kB of calibration. The first print took 1.5–3.3 seconds locally. | Keep this directory outside preloads, service worker precaches and the ordinary player bundle. Leave the thumbnail visible during startup. |
| Active playback | Three new prints over 20 seconds of busy playback in muted Chrome and phone-width WebKit on desktop. Neither transport stalled. | Keep just one worker active and reuse it across tune changes. Changing the interval reduces CPU work. It does little for resident memory. |
| Phones and tablets | No physical phone or iPad measurements yet. A narrow desktop viewport tests layout. | Check actual devices for memory pressure, tab reloads and audio dropouts during long sessions, backgrounding and repeated opens. |

For a light player, render the opening in advance and deploy only the image. For live experiments, load after an explicit choice, keep the still under the canvas and skip mounting for reduced motion. On failure, leave the music playing and return to the still. Call `dispose()` on close. Pausing or calling `stop()` keeps the worker available. The browser decides when to reclaim memory after termination.

## Generate a still

Extract the ZIP and serve the parent of `unravel/` over HTTPS or localhost. Keep the directory intact, including the notices. Serve JS and MJS as JavaScript and WASM as `application/wasm`. The renderer uses a module worker and WebAssembly SIMD. It runs locally and creates no audio context.

In a build-time browser, supply the current edition before an arrangement rotates pickups or repeats sections. Use written beats, including negative pickups, and pitches in cents relative to a common reference. A constant pitch offset has no effect.

```js
const { openingPNG } = await import('./unravel/study.js')
const canonical = {
  beats: tune.metre * tune.parts.reduce((a, b) => a + b, 0),
  notes: [...(tune.pickup ?? []), ...tune.melody].map(([at, length, midi]) =>
    [at, length, (midi - 60) * 100]),
}
const blob = await openingPNG(canonical) // image/png
```

Save the Blob using the host's asset workflow. Process a batch sequentially. Each call closes its worker on completion or error. Serving the PNG alone needs no Unravel JavaScript, model or WASM on the listener's device. Model use at build time is subject to the same evaluation terms.

## Follow Mode Collapse

The optional adapter follows [Mode Collapse at a0d241c](https://github.com/ragesoss/mode-collapse/tree/a0d241c/web). Use the current score at Play, including any edits made before playback. Pass `data.current`, optional `data.original`, the host key offset and the canonical current edition from above. Keep an existing thumbnail if the score is unavailable.

```js
// Inside the listener's opt-in action. Keep a separate image under square.
const { coverHost, edition } = await import('./unravel/mode-collapse.js')
const cover = coverHost({
  onError(error) {
    console.warn(error)
    cover.dispose()
  },
})
cover.setScore(edition(data, key, canonical))
cover.play()
cover.restore(square)

// From the audible clock, with newly due events in chronological order.
cover.frame(audibleSeconds, dueEvents)

// When the listener closes the sleeve, stop forwarding events and call
// cover.dispose()
```

- Give the square a size and `position: relative`. Set its canvases to `position: absolute; inset: 0; width: 100%; height: 100%`. An optional `isPlaying` callback enables a short crossfade. An optional host-owned `analyser` can supply a trailing mix window. Pulse-only playback works without it.
- Send steps through rests as well as the lead, bass and chord attacks. Use increasing positions across repeats, with each event's actual speed. Echoes and doubles do not count. The melody sets the extent of a change. Accompaniment can steer the texture. No event from the future is needed.
- Keep the adapter across arrangement or style changes. Call `setScore` for edits. During play the original comparison stays frozen. Use `{newTune: true}` as the second argument for a new tune. Pause by freezing the clock. Resume with any missed events. Call `stop()` to return to the latest edition.
- For a visual remount, call `restore(square)` on the same adapter. It keeps the current musical state without an ever-growing event log. To seek, or to opt in mid-performance, pass the prefix through that instant via `cover.frame(t, prefix, {seek: true})`. Include steps and accompaniment. For exact audio steering on a seek, pass the corresponding trailing `window` from `windowFrom(analyser)` if available.
- The default interval is six seconds between changed prints. A reset or full return can restore the opening sooner. The worker queues only the latest pending print. The listener still processes every due event. Use `values: {interval: 12}` for longer holds.

Other hosts can import `studyInfo` and `mountStudy` from `unravel/study.js`. The study name is `Evolving covers`. Supply `melody: {written, canonical}` at mount or via `setMelody`. The written line uses the same format as the canonical score with pickups moved to loop end. Send `frame(seconds, pulses)` with [Stray Signals melody and clock pulses](https://github.com/ragesoss/stray-signals/blob/v0.19.0/release/README.md#melody-input). Call `frame(null)` to reset and `dispose()` to close.

## Credits and terms

- The [Far afield 1,000 kimg generator](https://github.com/ragesoss/stray-signals-collection/releases/tag/far-afield-1000) was trained on Stray Signals prints of Harmonium after [Jeff Palmer](https://jpalmer.dev/2022/07/harmonium/) and Kaleidoblot after [Akshay Nair](https://ediblemonad.dev/creative-coding/kaleidoblot). [Mode Collapse](https://github.com/ragesoss/mode-collapse) arranged and varied [Sage Ross’s tunes](https://github.com/ragesoss/mode-collapse/tree/a0d241c/tunes) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [collection study](https://ragesoss.github.io/stray-signals-collection/gan/openings/) supplies the 16 selected seeds, measured profiles and seven reference contours. Unravel maps the heard lead onto the trained weights.
- The split generator (`field.onnx`, `ink.onnx`, `brushes.bin` and `kernels.json`) exposes mutable convolutions and recalculates their normalization. It is distributed under the [NVIDIA Source Code License for StyleGAN3](https://github.com/NVlabs/stylegan3/blob/c233a919a6faee6e36a316ddd4eddababad1adf9/LICENSE.txt). Section 3 restricts use to noncommercial research or evaluation. Retain the full `runtime/nvidia-license.txt` and notices when redistributing.
- The original Stray Signals JavaScript is BSD-2-Clause (see `LICENSE`). ONNX Runtime Web 1.22.0 includes its MIT licence and third-party notices in `runtime/LICENSE` and `runtime/ThirdPartyNotices.txt`.

## Rebuild and checks

From the tagged Stray Signals checkout, run `npm test` for the source tests. Rebuild the add-on with `npm run release:unravel -- /path/to/extracted/unravel`. The build pins the calibration, generator, runtime and notices by SHA-256. It copies only the reviewed inputs, the current JS modules and documentation. From inside the extracted directory, use `sha256sum -c SHA256SUMS` to check those files.

To check the graph conversion independently, run `python3 covers/split.py far-afield-1000.onnx out` with ONNX 1.19.1 and NumPy. Use the browser export from the linked generator release. Compare the two graphs, kernel pack and layout with `covers/inputs.sha256`. The fixed map in `openings.json` stores the calibrated profiles, reference vectors and 512 Gaussian coordinates for each of the 16 seeds. It excludes the source scores.

The seven reference openings matched the studio PNGs with mean absolute error below 0.08 and maximum channel error 3 on a 0–255 scale. The split graph matched two bent PyTorch examples within one channel level. After the written return the browser recovered its opening byte for byte. Live steering uses the played line and optionally the current mix. The original offline experiment had paired recordings, so the early live response is gentler and the deep textures differ.
