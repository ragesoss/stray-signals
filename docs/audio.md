# Playing an audio file

[Open Stray Signals](https://ragesoss.github.io/stray-signals/). Choose or drop a local recording, pick a visualization and press Play. Audio playback and analysis happen in your browser. No file is uploaded. File support depends on the browser’s decoders.

For offline use, [download the player](https://github.com/ragesoss/stray-signals/archive/refs/heads/gh-pages.zip), unzip it and open `index.html` in a browser. The drawings, previews, photographs, worker and notices are all in that one file. External links to the artists and code need a connection.

- Return to **Gallery** to pick another drawing by sight, use the title menu or step through works with the arrows. The recording keeps playing.
- **Placard** shows the artist, algorithm, musical response, date and code. For a collection, leave Cycle on to see which prints are blending or select a print for its own placard. You can [link directly to a print](https://ragesoss.github.io/stray-signals/#study=Flow&pattern=Echoes).
- Use the panel button on larger screens to give the drawing more room. Fullscreen shows only the drawing. Move the pointer or tap to reveal the exit button.
- Open **Signals** to see what the player hears and adjust the drawing’s response.
- Each trace shows about 3½ seconds of attacks sent to the drawing. Taller marks mean stronger gestures. Toggle a voice with its name. Dimmed rows are inputs that the current drawing ignores.
- Each slider sets both sensitivity and strength. Try muting everything except Melody in Substrate, then add Bass. Reset restores the signal controls. Sound volume and mute are independent.
- Pause freezes the drawing. Seeking or repeating a track starts a fresh drawing at the new time. There is no attempt to reconstruct the picture that would have accumulated earlier in the recording.

## Using a microphone

Choose **Use microphone** and allow access when the browser asks. The drawing follows an instrument, a voice or music playing in the room. The sound is analysed as it arrives. It is never recorded, uploaded or sent to the speakers.

- The line in the player shows the input level. If it stays empty, check which microphone the browser is using.
- Pause turns the microphone off and holds the drawing. Press it again to continue. Choosing a file also turns the microphone off.
- The player asks the browser to leave out echo cancellation, noise suppression and automatic gain. These are designed for calls and remove much of the music. Some headsets and phones apply their own processing anyway.
- Music from nearby speakers works best when it is clearly louder than the room. Raise a voice’s slider if it responds too little.
- Browsers offer the microphone only to pages served over HTTPS, from localhost or opened from disk. An embedded player also needs `allow="microphone"` on its frame.

## Running from a checkout

Keep the [local server](usage.md#try-the-gallery) running when using [audio.html](http://127.0.0.1:8000/audio.html). The development page loads a drawing worker when you switch works.

Run `npm ci` and `npm run build:audio` to make `dist/audio-player.html` and a ZIP containing the same file. GitHub Pages serves that HTML as `index.html` from the root of the `gh-pages` branch. The gallery previews in [audio-prints](../audio-prints/) are still frames rendered by the studies. The build checks them against the release catalogue. The player is independent of the browser library release.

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

A microphone has room noise and no mastered level, so live input passes through a noise floor first. Each frequency bin follows its own quietest moments. Sound at least 26 dB above that floor reaches the detector. It takes just under a second to learn the room. A steady drone eventually becomes part of the floor, while new attacks continue to register.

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

Poll once per animation frame and share the result across any active drawings. The optional sensitivity values range from 0 to 2, defaulting to 1. Set `clock: 0` to withhold beat ticks. The returned `bpm` is an estimate when a beat is established. Call `signals.setVolume(0.5)` to adjust the output level, `signals.reset()` to discard recent analysis and `signals.dispose()` when retiring the element. For live input, create `analyseMicrophone(onEnded)` in a user gesture. `await signals.start()` asks for permission and resolves to the input’s name, or `undefined` if `stop()` was called while waiting. It rejects with the browser’s `getUserMedia` error. Pass audio constraints such as `{ deviceId }` to choose an input. `read(levels)` works as above and adds a `level` from 0 to 1. `stop()` releases the device and holds `signals.time`, so a later `start()` continues the same drawing. `onEnded` runs if the device is disconnected.

The [player source](../audio-player.js) handles file replacement, transport and cleanup.
