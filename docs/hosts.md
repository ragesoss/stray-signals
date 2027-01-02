# Connecting a music player

[Usage guide](usage.md) · [Browser API](../release/README.md) · [From a note to a mark](interface.md)

A player can use Stray Signals anywhere it can provide a sized element, an audible clock and a list of events. The player owns the transport, the choice of studies, and which voices reach the drawing. It can keep the same music running when a listener changes views.

## Album covers

[Unravel](../covers/README.md) uses [Spindle at 8,000 kimg](https://github.com/ragesoss/stray-signals-collection/releases/tag/spindle-v1-8000) with BSD-2-Clause software and CC0 weights and calibration. Replace the entire previous add-on and regenerate any thumbnails that will switch to live rendering. The score API stays the same and the pixels change. The host can serve a finished image without any model files.

Live rendering fetches about 2.57 MB and added **42–43 MiB of browser RSS** with one active worker in a short desktop test. Wait for an explicit choice, keep the still visible during setup, avoid preloading, and call `dispose()` on close. Check sustained audio and memory on physical phones and tablets before offering live rendering there.

## Choosing a mapping

The two development previews make different choices for the same five visual parts. These are examples from [voices.js](../voices.js). A host could choose to send only the fiddle, or map two different instruments to the same part.

| Pulse | Mode Collapse | Ugly Duckling String Band |
| --- | --- | --- |
| `bass` | Bass and held bass onsets | Bass |
| `melody` | Melody | Fiddle or dobro |
| `chord` | Harmony changes and stabs | Guitar |
| `pluck` | Arpeggios and glints | Banjo |
| `drum` | Drum hits, with the drum type in `source` | Mandolin |
| `clock` | Sixteenth notes, `beats: 0.25` | Whole beats, `beats: 1` |

Check `studyInfo(name).inputs` for each work. For example, SF12 uses bass, melody and pluck. It ignores clock ticks. For concrete timing examples, see [one gesture in two players](interface.md#one-gesture-in-two-players).

[Harmonium](../release/README.md#harmonium) remembers the played opening through ordinary pulses. Keep the mount across repeats. Send pitches in cents, bass durations in seconds and clock ticks with the elapsed beats. Include repeated chord attacks. After a reset, replay the attacks in order from the start to recover the accumulated ink. No tune or genre identifier is needed.

## The Mode Collapse mark

[Watch the M with Kaleidoblot](https://ragesoss.github.io/stray-signals/walk/?study=Kaleidoblot&mark=m&palette=quarter&t=34.2). Give the logo a sized element in the header. Feed it the shared note stream **before** filtering for the main drawing. Leave the host in charge of time, including pauses and seeks.

```js
import { mountLogo } from './stray-signals-logo.js'

const logo = mountLogo(document.querySelector('#mc'), {
  values: { mark: 'm', medium: 'rgb', transparent: true, relativePitch: true }
})

function display(time, pulses, key, palette = 'triad') {
  logo.frame(time, pulses, { tonic: key, palette })
}
```

Here `key` is the tonic in semitones from C. Use `relativePitch: true` with Mode Collapse’s key-relative cents, including `chord.tones`. For example, A minor in A is `{ name: 'chord', tones: [0, 300, 700] }`. For pitches already transposed to sound from C, omit `relativePitch`. A single chord root also works. A recording uses the normal audio adapter. Read it once and share its output with both views.

Call `logo.frame(null)` on stop or discontinuity, replay up to 3.95 seconds of recent attacks on a seek and call `logo.dispose()` on teardown. The [Light & Ink API](../release/README.md#light--ink) also accepts custom trios and separate screen and paper colours.

## Following a written melody

The [melody input](../release/README.md#melody-input) lets a host give a drawing the tune before the first note sounds. Check `studyInfo(name).supportsMelody`. Entropy uses it to reshape the prints while the [chord map](../release/README.md#chords-as-print-choices) continues to blend them. [Kaleidoblot](../release/README.md#kaleidoblot) accepts the same chord maps and changes the mirrors and inks before folding. [Flow](../release/README.md#flow) uses it to change the sources of ink and the currents on each print while the host steers the blend between two prints. The [other Far afield experiments](../walk/README.md#how-the-other-drawings-change) follow groups of attacks in that player.

For a host such as Mode Collapse, keep the opening line even when the editor changes the score.

1. At the start of the tune, pass `melody: { written }` to `mountStudy`. The line has a beat count and one `[beat, lengthInBeats, cents]` triple per lead onset. Use the same pitch reference for notes and pulses. With middle C as zero, convert MIDI pitches with `(midi - 60) * 100`. Leave out echoes and doubled voices.
2. To see a tune against a different starting point, use `melody: { written, binding }`. For example, make Slipway the written line and Mode Collapse the binding. The binding is the line that would give the original prints. Leave it out for any tune to begin on those prints.
3. As each attack becomes audible, send the performed pitch, its `length` in beats and its `position` in beats from the beginning of playback. Keep position increasing across repeats. Send positions on clock ticks through rests, too. A skipped onset is erased as playback crosses it. An improvised note and a score edit enter the picture in exactly the same way.
4. Keep the same mount through repeats. Save `view.melody` to carry the remembered line into a new mount. To replay the movement too, reset and feed the original timed pulses from the start, including clock ticks. A host loading a different tune can call `view.setMelody` with the new starting line.

An ordinary `melody` attack still works on its own. A microphone or recording can supply these gestures through the [audio adapter](audio.md#how-it-listens). It cannot supply the written line or identify which pass is playing.

## Development previews

Use [`mountStudy`](../release/README.md#try-it) for a new integration. The optional [preview tool](../integrate.js) demonstrates how two specific builds exposed their events before the library was packaged. It depends on details of those players’ scripts. It may reject newer builds or a site that already includes Stray Signals.

For these previews, use v0.10.0 or later. The tool copies the Soundings modules and all sixteen Autumn leaves photographs. The preview tool at the v0.9.0 tag omits Soundings from the copy, which prevents the gallery from loading. The [v0.9.0 browser kit](https://github.com/ragesoss/stray-signals/releases/tag/v0.9.0) includes Soundings and runs independently of this tool.

Start with a clean, unminified static build of either host, including its `index.html`. Use a **new destination outside the input directory**. Choose the matching command from the repository root. The tool edits the copy and leaves the input site alone. Precompressed files and integrity manifests would need to be regenerated.

### Mode Collapse preview

```sh
node integrate.js mc /path/to/mode-collapse/_site .mode-collapse
npm run mode
```

Open the [Disco preset](http://127.0.0.1:8013/#disco) and press Play. This host plays audio. Switch between **Wheel** and **Art** above the stage. On narrow screens both views are under the Wheel tab. Try [SF12 in Night Drive](http://127.0.0.1:8013/?study=SF12#night-drive) or [Overtone in Trance](http://127.0.0.1:8013/?study=Overtone#trance). Where available, **Voices** controls which parts the drawing receives. Muting a visual voice leaves the sound alone.

Mode Collapse uses [mode-stage.js](../mode-stage.js) in the existing stage. The build step finds the versioned app folder from index.html and inserts a call with the wheel’s own time just before the queue drains. The stage reads due attacks, skipping visual echoes. SF12 also uses held bass onsets, arpeggios and glints. The hidden wheel continues updating so its state is current when you switch back. The art renderer is disposed on return. The adapter leaves preset links and audio scheduling alone.

An earlier test of the local generative edition ran in muted Chromium with Disco, Dawn and Night Drive. It confirmed nonzero Web Audio output, incoming bass and melody attacks, changing Overtone and SF12 frames and continued playback when switching back to the wheel. It covered desktop and phone layouts. Physical speaker latency remains unmeasured.

### String Band preview

```sh
node integrate.js ud /path/to/band-web /tmp/band-with-art
```

Serve the copy with the same server and URL layout as the original band build. Open **Stray Signals** on the host page and start the performance. **Stop visuals** or Escape closes the drawing while the band keeps playing.

The string band uses a same-origin iframe and band-stream.js. Its bridge sends time, run status, reset flag and relevant attacks. The receiving timeline filters overlapping snapshots. Stop visuals closes the iframe. The band integration has been checked with silent fixtures only.

## Where the events come from

The following notes refer to the source revisions named below. They document each player’s clock and event format for anyone maintaining an adapter.

### Ugly Duckling String Band (UD)

Source snapshot · `dobro-transcription` at `6c17523fb6117a5b66e28791c5146671fd0ce88b`. Paths below are relative to that checkout.

- **Read the stage’s existing feed.** `band/web/host.js` (`look`) emits `notes` and `beat` through the page’s state stream. `band/ugly_duckling/static/band-stream.js` maps engine time to page time using ticks. Reuse the page’s clock conversion, initial state fallback and duplicate handling. Add a listener at the host boundary without opening another stream. Keep the contract in `band/ugly_duckling/contract.py` authoritative.
- **What a note means.** Each triple is `[member, timeSeconds, velocity01]`. `stage.Activity.record` in `band/ugly_duckling/stage.py` groups notes within 30 ms of the first in a strum into one attack with the strongest velocity. Pass one attack through. Use a stable cue ID, for example the stream sequence plus row index. Preserve the player’s actual offsets against the beat. Pitch and duration are absent here.
- **What a beat means.** A beat has an index, time, optional tempo and optional position in the bar (1 is the downbeat). State carries further context in `band/web/state.py`. A chord label can be supplied when known. A repeated state update need not trigger a new chord. A change of engine, stream gap or new Start requires a fresh time reference.
- **Protect the band.** `host.js` (`pull`, `began`) schedules short stereo buffers ahead and already accounts for output latency where available. Do not advance the drawing when a buffer arrives. A remote stage with no local mix can drive the drawings from the same timed events.

### Mode Collapse (MC)

Source snapshot · [ragesoss/mode-collapse at 2680288](https://github.com/ragesoss/mode-collapse/tree/2680288b6957717483c1dc56682adcfca0bc6b22). This is the standalone browser instrument.

- **Use the existing event queue.** [Room.events](https://github.com/ragesoss/mode-collapse/blob/2680288b6957717483c1dc56682adcfca0bc6b22/ambient/room.py#L77-L82) supplies scheduled events and an estimate of the conductor time now audible. The page’s `/api/events` call is local to the browser. [pollEvents](https://github.com/ragesoss/mode-collapse/blob/2680288b6957717483c1dc56682adcfca0bc6b22/web/page.js#L894-L907) runs about every 250 ms while visible and playing. Follow its clock and [frame loop](https://github.com/ragesoss/mode-collapse/blob/2680288b6957717483c1dc56682adcfca0bc6b22/web/page.js#L1568-L1589). Fan out events without consuming the wheel’s queue. Use `seq` within the run. Wait for a clock reference when `audible` is absent.
- **Keep the timing.** In [the conductor](https://github.com/ragesoss/mode-collapse/blob/2680288b6957717483c1dc56682adcfca0bc6b22/ambient/conductor.py#L414-L499), `step.k` is a zero-based sixteenth within a bar. For the current three- and four-beat bars, a host can emit a whole beat on every fourth step. The five-part preview instead sends every step as a `clock` pulse with `beats: 0.25`. Use the individual events’ `t` for swung parts. A `bass` event can carry strength in `v`. A `melody` event can give timing and pitch information alone. The wheel’s `at` gives an interval in cents relative to the key, without an octave. Treat echo effects drawn by the page separately from played attacks.
- **Protect the synth.** [Engine.prepare](https://github.com/ragesoss/mode-collapse/blob/2680288b6957717483c1dc56682adcfca0bc6b22/web/engine.js#L31-L44) connects Csound through a guard to the speakers. Keep the original connection and reuse the host’s latency estimate. Visual changes must leave Evolve, locks, preset URLs and the current performance intact.

## Checks for either player

- Bundle approved pieces locally and load on selection. Opening a catalogue entry must never start sound or request microphone or screen access. No raw audio, score, settings or player credentials belong in a work.
- Replay synthetic events silently at different frame rates. Include simultaneous attacks, tempo changes, a rest longer than four seconds, rapid switches, Stop during load, restart and return from a hidden tab. Look for a doubled strum, early cue, stale glow or a backlog of flashes.
- Test phone and desktop layouts, reduced motion, keyboard exit, missing graphics support and renderer failure. Leave the chart or wheel reachable. Compare playback scheduling with visuals off and on. Drop visual frames or reduce resolution before risking a missed audio deadline.
