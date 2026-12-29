# Playing the collection in two hosts

[Starting brief](../BRIEF.md) · [Draft interface](interface.md)

These are source observations and proposed integration points. Neither player implements this interface yet. The initial targets are the web band and the standalone synth. They can both drive an event-based work without any new audio analysis.

## Ugly Duckling String Band (UD)

Source snapshot · `dobro-transcription` at `6c17523fb6117a5b66e28791c5146671fd0ce88b`. Paths below are relative to that checkout.

- **Read the stage’s existing feed.** `band/web/host.js` (`look`) emits `notes` and `beat` through the page’s state stream. `band/ugly_duckling/static/band-stream.js` maps engine time to page time using ticks. Reuse the page’s clock conversion, initial state fallback and duplicate handling. Add a listener at the host boundary without opening another stream. Keep the contract in `band/ugly_duckling/contract.py` authoritative.
- **What a note means.** Each triple is `[member, timeSeconds, velocity01]`. `stage.Activity.record` in `band/ugly_duckling/stage.py` groups notes within 30 ms of the first in a strum into one attack with the strongest velocity. Pass one attack through. Use a stable cue ID, for example the stream sequence plus row index. Preserve the player’s actual offsets against the beat. Pitch and duration are absent here.
- **What a beat means.** A beat has an index, time, optional tempo and optional position in the bar (1 is the downbeat). State carries further context in `band/web/state.py`. A chord label can be supplied when known. A repeated state update need not trigger a new chord. A change of engine, stream gap or new Start requires a fresh time reference.
- **Protect the band.** `host.js` (`pull`, `began`) schedules short stereo buffers ahead and already accounts for output latency where available. Do not advance the drawing when a buffer arrives. For a spectrum, tap the scheduled mix in parallel or timestamp analysis of those buffers for their audible times. Leave the audio path and scheduling budget alone. A remote stage with no local mix can still show the event pieces. Its input meters are a different signal.

## Mode Collapse (MC)

Source snapshot · [ragesoss/mode-collapse at 2680288](https://github.com/ragesoss/mode-collapse/tree/2680288b6957717483c1dc56682adcfca0bc6b22). This is the standalone browser instrument.

- **Use the existing event queue.** [Room.events](https://github.com/ragesoss/mode-collapse/blob/2680288b6957717483c1dc56682adcfca0bc6b22/ambient/room.py#L77-L82) supplies scheduled events and an estimate of the conductor time now audible. The page’s `/api/events` call is local to the browser. [pollEvents](https://github.com/ragesoss/mode-collapse/blob/2680288b6957717483c1dc56682adcfca0bc6b22/web/page.js#L894-L907) runs about every 250 ms while visible and playing. Follow its clock and [frame loop](https://github.com/ragesoss/mode-collapse/blob/2680288b6957717483c1dc56682adcfca0bc6b22/web/page.js#L1568-L1589). Fan out events without consuming the wheel’s queue. Use `seq` within the run. Wait for a clock reference when `audible` is absent.
- **Keep the timing.** In [the conductor](https://github.com/ragesoss/mode-collapse/blob/2680288b6957717483c1dc56682adcfca0bc6b22/ambient/conductor.py#L414-L499), `step.k` is a zero-based sixteenth within a bar. For the current three- and four-beat bars, emit a beat on every fourth step, with `inBar = 1 + k / 4` on those steps. Use the individual events’ `t` for swung parts. A `bass` event can carry strength in `v`. A `melody` event can give timing and pitch information alone. The wheel’s `at` gives an interval in cents relative to the key, without an octave. Treat echo effects drawn by the page separately from played attacks.
- **Protect the synth.** [Engine.prepare](https://github.com/ragesoss/mode-collapse/blob/2680288b6957717483c1dc56682adcfca0bc6b22/web/engine.js#L31-L44) connects Csound through a guard to the speakers. An optional analysis branch can read the guard’s output. Keep the original connection and reuse the host’s latency estimate. Visual changes must leave Evolve, locks, preset URLs and the current performance intact.

## A demanding second input

Pulsr’s [wallpaper build](https://github.com/1337raspberry/pulsrweb/blob/2d5383f525d6e61707d1af381d8dedc6151ac829/wallpaper.html) accepts host-supplied levels. Its [input conversion](https://github.com/1337raspberry/pulsrweb/blob/2d5383f525d6e61707d1af381d8dedc6151ac829/src/wallpaper/sound.js) expects 64 left values followed by 64 right values, about 30 updates per second. It interprets frequency spacing and amplitudes differently by platform. A vector of 128 arbitrary FFT bins would give the wrong response. Pin one conversion, verify it with known signals and document the profile. Keep this convention inside the Pulsr adapter. Set `still` before the first frame so a long rest cannot turn into a simulated performance.

## Checks for either player

- Bundle approved pieces locally and load on selection. Opening a catalogue entry must never start sound or request microphone or screen access. No raw audio, score, settings or player credentials belong in a work.
- Replay synthetic events silently at different frame rates. Include simultaneous attacks, tempo changes, a rest longer than four seconds, rapid switches, Stop during load, restart and return from a hidden tab. Look for a doubled strum, early cue, stale glow or a backlog of flashes.
- Test phone and desktop layouts, reduced motion, keyboard exit, missing graphics support and renderer failure. Leave the chart or wheel reachable. Compare playback scheduling with visuals off and on. Drop visual frames or reduce resolution before risking a missed audio deadline.
