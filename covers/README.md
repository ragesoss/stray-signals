# Unravel · Stray Signals 0.20.0

[Download Unravel](https://github.com/ragesoss/stray-signals/releases/download/v0.20.0/stray-signals-unravel-0.20.0.zip) · [SHA-256](https://github.com/ragesoss/stray-signals/releases/download/v0.20.0/stray-signals-unravel-0.20.0.zip.sha256) · [Spindle v1, 8,000 kimg](https://github.com/ragesoss/stray-signals-collection/releases/tag/spindle-v1-8000) · [Credits and terms](#credits-and-terms) · [Build the add-on](#rebuild-and-checks)

A written tune gives a 256 × 256 print its identity. Transposing the whole line or changing the band preserves the opening. When the performed notes depart from the score, shape and ink change. Repeating the same alteration leaves a stable mark. A complete written return restores the opening.

This optional add-on supports commercial use. The ordinary player and study list load none of it. The host supplies the tune. The ZIP contains the renderer, weights, calibration and notices. It contains no finished covers, scores or recordings.

## Moving from 0.19.0

Replace the entire `unravel/` directory and invalidate any caches of the previous one. Keep `openingPNG`, `mountStudy` and `coverHost` calls as they are. Spindle gives the same tune a different image. Regenerate stills with this edition before enabling live changes, and include the model version in image cache keys. If you need an exact historical image, retain the original PNG and its provenance. The [older release](https://github.com/ragesoss/stray-signals/blob/v0.19.0/covers/README.md) retains its own terms.

## Memory and playback

**One active worker added roughly 42–43 MiB of desktop browser RSS.** The earlier 0.19.0 observation was 550–620 MiB. Both figures sum resident memory over browser processes, including shared pages. They are rough measurements, not limits.

| Cost | Local observation | Implication for a player |
| --- | --- | --- |
| First load | About 2.57 MB of runtime files. First paint took 130–150 ms across three opens in desktop Chrome 155. | Exclude the add-on from preload and service worker precaches. Keep the thumbnail visible through startup. |
| Active playback | Peak increase of 47.5 MiB. Three changed prints took 75–81 ms each. A muted recording advanced for 21.2 seconds without a reported wait or stall. | Use one worker, keep the six-second interval and reuse the worker across edits. This short local run cannot establish sustained audio performance. |
| After closing | RSS remained 26–31 MiB above baseline 900 ms after termination. | Call `dispose()` on close. Pausing and `stop()` keep the worker. Browser memory reclamation can lag. |

For phones and tablets, start with a pre-rendered still. Test sustained playback, repeated opens, backgrounding and memory pressure on physical devices before offering live rendering. Physical iPad measurements are still outstanding. Load the worker only after an explicit choice. Respect reduced motion. Keep the still and music available if loading or inference fails.

## Generate a still

Extract the ZIP and serve the parent of `unravel/` over HTTPS or localhost. Keep the directory intact, including the notices and `spindle/inputs.sha256`. Serve JS and MJS as JavaScript and WASM as `application/wasm`. Allow the worker to fetch the checksum list, JSON files and binary weights from the same origin. The renderer uses a module worker and WebAssembly SIMD. It runs locally and creates no audio context.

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

Save the Blob using the host's asset workflow. Process a batch sequentially. Each call closes its worker on completion or error. Serving the PNG alone needs no Unravel JavaScript, model or WASM on the listener's device.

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

Other hosts can import `studyInfo` and `mountStudy` from `unravel/study.js`. The study name is `Evolving covers`. Supply `melody: {written, canonical}` at mount or via `setMelody`. The written line uses the same format as the canonical score with pickups moved to loop end. Send `frame(seconds, pulses)` with [Stray Signals melody and clock pulses](https://github.com/ragesoss/stray-signals/blob/v0.20.0/release/README.md#melody-input). Call `frame(null)` to reset and `dispose()` to close.

## How the performance changes the cover

Spindle blends 16 calibrated seeds with the relative pitch contour of the written melody, producing 128 coordinates. The listener maps confirmed differences to 384 positions per turn. Spindle’s 32 px convolution changes the shape, and its 256 px convolution changes the ink. The latter includes the last ten completed positions. An optional trailing audio window and accompaniment can steer the ink. Each print starts from the original weights. No edit accumulates in the model.

## Credits and terms

- Sage Ross released [Spindle v1 at 8,000 kimg](https://github.com/ragesoss/stray-signals-collection/releases/tag/spindle-v1-8000) for commercial and noncommercial use. Retain the [Spindle BSD-2-Clause licence](spindle/LICENSE.txt) and [notices](spindle/NOTICES.md) with the software. The weights, layout, profiles and bend calibration carry [CC0 1.0](spindle/CC0-1.0.txt) to the extent of the contributor’s rights. Stray Signals host code remains BSD-2-Clause. The add-on includes its own `LICENSE`.
- Spindle places no model-specific restrictions or credit requirement on finished prints. Rights in the tune, other source material and any recognizable content remain separate. These terms do not cover redistribution of the training set or change the terms of the earlier generator.
- The studio trained Spindle from random weights on Stray Signals prints of Harmonium after [Jeff Palmer](https://jpalmer.dev/2022/07/harmonium/) and Kaleidoblot after [Akshay Nair](https://ediblemonad.dev/creative-coding/kaleidoblot). [Mode Collapse](https://github.com/ragesoss/mode-collapse) arranged and varied [Sage Ross’s tunes](https://github.com/ragesoss/mode-collapse/tree/81764a810fcbdaa62ebdba099eb80c03ae595389/tunes), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- `opening.js` adapts Spindle’s `melody.mjs` to return the seed proportions for the opening callback. Unravel supplies the live listener, worker protocol, integrity checks and canvas conversion. The browser renderer, kernel, model data and notices come from the pinned ZIP unchanged.

## Rebuild and checks

From the Stray Signals source checkout, download [spindle-v1-8000.zip](https://github.com/ragesoss/stray-signals-collection/releases/download/spindle-v1-8000/spindle-v1-8000.zip). Its SHA-256 is `a5797dac3c5f90c9cfc1a67d2624bd2590559a95cacd249c97a680f4aea5b53e`. Supply the ZIP, the extracted Spindle directory or the extracted `unravel/` directory to the build. No training environment is required.

```sh
npm test
npm run release:unravel -- /path/to/spindle-v1-8000.zip
unzip dist/stray-signals-unravel-0.20.0.zip -d dist/check
(cd dist/check/unravel && sha256sum -c SHA256SUMS)
node covers/check-spindle.mjs dist/check/unravel /path/to/spindle-v1-8000
```

The last command needs the extracted original Spindle ZIP for its reference cases. It checks ten draws, exact recovery and rejection of mismatched inputs. All ten reference prints and nine separate studio openings matched within one level per RGB channel on the test machine. Different hardware or runtimes may round differently.
