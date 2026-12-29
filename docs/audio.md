# Playing an audio file

[Open the player](http://127.0.0.1:8000/audio.html) after starting the [local server](usage.md#try-the-gallery). Or run `npm ci` and `npm run build:audio` in a checkout to make `dist/audio-player.html`. That single file includes the drawings, photographs, worker and notices. Open it directly in a browser. The adjacent ZIP contains the same file.

Choose a local recording and press Play. Playback and analysis happen in your browser. File support depends on the browser’s decoders. No file is uploaded. Only links to artists and source code need a connection.

- Pick a drawing from the title menu, or step between studies with the arrows. The recording keeps playing. Open the credit for the artist, algorithm and code.
- For a collection, choose a print or leave Cycle on. You can also open a [particular study and pattern](http://127.0.0.1:8000/audio.html?study=Flow&pattern=Echoes).
- Each trace shows about 3½ seconds of attacks sent to the drawing. Taller marks mean stronger gestures. Toggle a voice with its name. Dimmed rows are inputs that the current drawing ignores.
- Each slider sets both sensitivity and strength. Try muting everything except Melody in Substrate, then add Bass. Reset restores the signal controls. Sound volume and mute are independent.
- Pause freezes the drawing. Seeking or repeating a track starts a fresh drawing at the new time. There is no attempt to reconstruct the picture that would have accumulated earlier in the recording.

## How it listens

The [audio adapter](../stray-signals-audio.js) reads two Web Audio spectra. It measures increases in energy across frequency bands and waits for a local maximum before emitting a pulse. The thresholds follow the recent level of each band. A sustained sound can keep a drawing in motion after its initial strike.

| Signal | Evidence in the recording |
| --- | --- |
| Bass | New energy between roughly 34 and 165 Hz with a substantial share of the overall sound |
| Melody | A prominent new midrange peak |
| Chord | A persistent change in the relative strengths of the twelve pitch classes |
| Pluck | A bright, concentrated attack |
| Drum | A short, broad burst with high-frequency content |
| Clock | Four attacks that suggest a regular beat, followed while the timing remains consistent |

These are overlapping estimates. A guitar attack might strike both Melody and Pluck. Pitch uses cents relative to C4. A chord gesture carries one prominent pitch class, which may differ from the root. Dense mixes, irregular rhythms and missed browser frames can produce extra or missing attacks. The adapter doesn't identify instruments or recover a score.

## Using the adapter in a host

This experimental companion lives in the checkout, separate from the published study API. Create it once per media element, in a user gesture. It connects the element to a new audio context with a volume control after analysis. Reuse the element and adapter for subsequent files.

```js
import { analyseAudio } from './stray-signals-audio.js'
import { mountStudy } from './stray-signals.js'

const view = mountStudy(stage, 'Flow', { quality: 'playback' })
let signals, frame
play.onclick = async () => {
  signals ??= analyseAudio(audio)
  await Promise.all([signals.resume(), audio.play()])
}
audio.onplaying = () => {
  cancelAnimationFrame(frame)
  function draw() {
    if (audio.paused) return
    if (!audio.seeking) {
      const { time, pulses } = signals.read({ bass: 0.6, drum: 0 })
      view.frame(time, pulses)
    }
    frame = requestAnimationFrame(draw)
  }
  draw()
}
audio.onseeking = () => view.frame(null)
```

Poll once per animation frame and share the result across any active drawings. The optional sensitivity values range from 0 to 2, defaulting to 1. Set `clock: 0` to withhold beat ticks. The returned `bpm` is an estimate when a beat is established. Call `signals.setVolume(0.5)` to adjust the output level, `signals.reset()` to discard recent analysis and `signals.dispose()` when retiring the element. The [player source](../audio-player.js) handles file replacement, transport and cleanup.
