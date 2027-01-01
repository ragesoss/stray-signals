# Playing an audio file

[Open Stray Signals](https://ragesoss.github.io/stray-signals/). Choose or drop a local recording, pick a visualization and press Play. Audio playback and analysis happen in your browser. No file is uploaded. File support depends on the browser’s decoders.

For offline use, [download the site](https://github.com/ragesoss/stray-signals/archive/refs/heads/gh-pages.zip), unzip it and open the top-level `index.html` in a browser. Keep the folder together to follow links to other pages. The audio player itself contains its drawings, previews, photographs, worker and notices. External links to the artists and code need a connection.

- Return to **Gallery** to pick another drawing by sight, use the title menu or step through works with the arrows. The recording keeps playing.
- **Placard** shows the artist, algorithm, musical response, date and code. For a collection, leave Cycle on to see which prints are blending or select a print for its own placard. You can [link directly to a print](https://ragesoss.github.io/stray-signals/#study=Flow&pattern=Echoes).
- Use the panel button on larger screens to give the drawing more room. Fullscreen shows only the drawing. Move the pointer or tap to reveal the exit button.
- For fine lines, try **Pale Circles** or **Orb2** fullscreen. When hardware acceleration is available, these drawings and Kaleidoblot, Entropy, Flow and Fractals use [WebGL 2](../release/README.md#playback-quality). Entering fullscreen while paused redraws that same instant at the new size.
- Open **Signals** to see what the player hears and adjust the drawing’s response.
- Each trace shows about 3½ seconds of attacks sent to the drawing. Taller marks mean stronger gestures. Toggle a voice with its name. Dimmed rows are inputs that the current drawing ignores.
- Each slider sets both sensitivity and strength. Try muting everything except Melody in Substrate, then add Bass. Reset restores the signal controls. Sound volume and mute are independent.
- Pause freezes the drawing. Seeking or repeating a track starts a fresh drawing at the new time. There is no attempt to reconstruct the picture that would have accumulated earlier in the recording.

## The painted scroll

[Open The painted scroll](https://ragesoss.github.io/stray-signals/#study=The+painted+scroll) and start a recording. Follow a ridge from the blank right edge through the ink drawing and into colour. Watch the broad brush sweep down the paper and back up. Melody adds tapered strokes to the hills and trees. Listen for a bass note just after a melody note to see the wet paint pulled sideways.

**By phrase** uses [Far afield](../walk/README.md) to follow the rhythm and contour of the playing. **By chord** associates palettes with the strongest pitch class when the recorded harmony changes. A return to that pitch class can bring back the same palette. Tap a swatch to hold it for new paint. Earlier sections keep their colours.

**New scroll** starts a landscape from a numeric seed and four palettes. Try seed `61` with **Ukiyo-e**. The four swatches come from three Hokusai prints and one by Hiroshige. Each slot can take any of [105 palettes](../upstream/palettes/README.md). Copy the page address to share the settings. The recording stays on your device.

## Playing the logo

The S in the header follows the same pitched attacks as the drawing. Open [Light & Ink](https://ragesoss.github.io/stray-signals/#study=Light+%26+Ink) to make the marks the main work. In **Placard**, choose M, S or the pair. Try **Quarter turns** and set the tonic to the key of the recording. The player starts in A. Select **Custom** to set the root, third and fifth independently. The address keeps the colours and mark. **Copy API settings** copies the options for [a host player](hosts.md#the-mode-collapse-mark). Neither includes the audio.

The [print studio](https://ragesoss.github.io/stray-signals/unison/) plays the extended *Mode Collapse* performance, compares the six presets across twelve keys and exports SVG and PDF.

## Using a microphone

Choose **Use microphone** and allow access when the browser asks. The drawing follows an instrument, a voice or music playing in the room. The sound is analysed as it arrives. It is never recorded, uploaded or sent to the speakers.

- The line in the player shows the input level. If it stays empty, check which microphone the browser is using.
- Pause turns the microphone off and holds the drawing. Press it again to continue. Choosing a file also turns the microphone off.
- The player asks the browser to leave out echo cancellation, noise suppression and automatic gain. These are designed for calls and remove much of the music. Some headsets and phones apply their own processing anyway.
- Music from nearby speakers works best when it is clearly louder than the room. Raise a voice’s slider if it responds too little.
- Browsers offer the microphone only to pages served over HTTPS, from localhost or opened from disk. An embedded player also needs `allow="microphone"` on its frame.

## Playing a written melody

Two links below the audio controls let you try written melodies without opening a recording or sharing your microphone.

- **[Play an evolving tune](https://ragesoss.github.io/stray-signals/walk/?study=Harmonium)** opens Far afield in Harmonium. Press Play to hear the tune. Jump ahead and switch between **Evolve** and **Original** to see how the music reshaped the drawing. You can also load a Mode Collapse tune with **Open JSON**.
- **[Compare 81 prints](https://ragesoss.github.io/stray-signals/walk/gallery/)** opens the silent gallery. Each column takes a different melody as the starting point for the original prints. Select a cell to see the prints for that tune’s chords.

In [Entropy](https://ragesoss.github.io/stray-signals/walk/?study=Entropy), choose **Print set** to watch the melody rewrite the prints, then **Live blend** to see how the chords move between them. The [Kaleidoblot player](https://ragesoss.github.io/stray-signals/walk/?study=Kaleidoblot) also offers **Phrases**. The whole band can change the drawing on a repeat. For note-by-note changes, choose **Melody**.

These pages use written notes. In the audio player the **Melody** control follows individual pitches detected in sound. It has no score to compare them against.

## Building the site

For development, run the [local server](usage.md#try-the-gallery) and open [audio.html](http://127.0.0.1:8000/audio.html). To build the standalone files, run `npm ci` once. The [gallery previews](../audio-prints/) are still frames rendered by the studies. The build checks them against the release catalogue.

| Command | Output |
| --- | --- |
| `npm run build:site` | `dist/site/` and `dist/site.zip` with the audio player, print studio, Far afield and the melody gallery linked together |
| `npm run build:audio` | `dist/audio-player.html` and a ZIP of that one file, with a link to the online print studio |
| `npm run build:walk` | `dist/far-afield.html` with the gallery embedded, plus standalone galleries for Entropy, Flow and Kaleidoblot |

The melody player includes Slipway. To include Sage Ross’s extended *Mode Collapse*, [prepare the performance](../walk/README.md#run-from-a-checkout) **before** building. Check the build reports both titles. The gallery always includes all nine tunes as visual parameters.

Preview [the built site](http://127.0.0.1:8000/dist/site/) with `npm start` or open `dist/site/index.html` from disk. Check both links, the **Stray Signals** return links and a link to an existing study such as `#study=Entropy`. GitHub Pages serves the contents of `dist/site/` from the root of the `gh-pages` branch, including `.nojekyll`. Building locally leaves that branch and the published site untouched.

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

The [browser kit](https://github.com/ragesoss/stray-signals/releases/latest) includes the adapter as `web/stray-signals-audio.js` from version 0.13.0. It is optional and separate from the drawings. The [browser API](../release/README.md#sound-input) has a complete microphone page and describes each method.

For a recording, create the adapter once per media element, in a user gesture. It connects the element to a new audio context with a volume control after analysis. Reuse the element and adapter for subsequent files.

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

Poll once per animation frame and share the result across any active drawings. The optional sensitivity values range from 0 to 2, defaulting to 1. Set `clock: 0` to withhold beat ticks. The returned `bpm` is an estimate when a beat is established. Call `signals.setVolume(0.5)` to adjust the output level, `signals.reset()` to discard recent analysis and `signals.dispose()` when retiring the element.

The [player source](../audio-player.js) handles file replacement, transport and cleanup.
