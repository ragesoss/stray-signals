# Using Stray Signals

[About the project](../README.md) · [Play your own audio](audio.md) · [Try the gallery](#try-the-gallery) · [Use it in a music player](#use-it-in-a-music-player) · [Build from source](#build-from-source)

**[Open the audio player](https://ragesoss.github.io/stray-signals/)** to play a recording from your device or follow live music through your microphone. Choose a visualization and press Play. Open **Placard** to read about the work or **Signals** to adjust the drawing’s response. [How it listens and how to use it offline](audio.md).

In [Harmonium](https://ragesoss.github.io/stray-signals/walk/?study=Harmonium&t=255), compare **Original** and **Evolve** at the same moment. Try [Far afield](https://ragesoss.github.io/stray-signals/walk/?study=Entropy) to hear a melody rewrite the prints in Entropy. The [silent gallery](https://ragesoss.github.io/stray-signals/walk/gallery/) compares eight Mode Collapse tunes and Slipway in all 81 pairings.

## Try the gallery

From the root of this checkout, start a local web server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

If you have npm, `npm start` runs the same command. The gallery needs no dependency install or build. The local links below work while the server is running.

**Start with [One phrase, three drawings](http://127.0.0.1:8000/docs/phrase.html).** Press Play. SF12, Overtone and Reflections receive the same sixteen notes, then four seconds of rest. Drag to 3.65 seconds for the view in the README. During the rest, watch which marks linger. The [whole example](phrase.html) runs on the same browser API a music player uses.

**Try [Far afield](http://127.0.0.1:8000/walk/?study=Entropy).** Start with **Repeat tune** in Entropy. The chords move between the same prints each time. Switch to **Path A**, jump ahead and select **Print set** to see what the new melody has changed. Compare **Original** and **Evolve** at the same instant. Try Kaleidoblot, Flow and Harmonium on the same performance. The [listening notes](../walk/README.md) include the extended Mode Collapse performance and instructions for loading a tune of your own.

**Visit [Melody against melody](http://127.0.0.1:8000/walk/gallery/).** In this silent gallery each row supplies a melody, each column the tune that gives the original Entropy prints. Follow a row, then try **Reverse pairing**. The nine diagonal cells all show the original. Choose **Quartet** to see four prints at once.

**Open the [gallery](http://127.0.0.1:8000/?demo=mc#study=SF12).** Tap Bass, then Melody. Press Play to follow a silent simulation of Mode Collapse. Switch to the String Band for a slower waltz. These are two sets of timed events. The gallery produces no audio and needs no microphone.

- Choose a title or use the arrows to switch drawings while the music clock continues. Pause freezes time. Stop returns to the opening.
- Open **ⓘ** beside a title for the artist, the drawing rule and the musical changes. Follow the linked line count to read the code. **Collection** below the player includes originals you can visit on the artists’ sites.
- The gallery follows the browser’s reduced motion preference. Some drawings hold still and respond with changes of ink. Some motion controls disappear.

**[Play six Gȧrt prints](http://127.0.0.1:8000/studies/?gart).** Choose **Manual only**. In Pale Circles, touch a stack and drag across the page. Switch to Rugae, select Bass and C2, and play a strong note. Use **Compare** to watch the same note open the threads of Awaking.

**[Visit the study room](http://127.0.0.1:8000/studies/)** to compare two drawings on a shared phrase. The [study room guide](../studies/README.md) explains the blend grids and the playable threads. The [release ZIP](https://github.com/ragesoss/stray-signals/releases/download/v0.20.0/stray-signals-0.20.0.zip) includes `kaleidoblot-check.html`, `flow-check.html`, `entropy-check.html`, `autumn-leaves.html`, `soundings.html`, `gart.html`, `entropy.html`, `licium.html`, `harmonium.html`, `study-room.html` and `swirl-preview.html`. All eleven open directly from disk after extraction.

### Things to try

Gallery links select the silent Mode Collapse demo. Other links open a study’s own controls or the study room.

| Study | Try this |
| --- | --- |
| [SF12](http://127.0.0.1:8000/?demo=mc#study=SF12) | Follow one particle through a bass note. A melody note can bend a fragment into a tight spiral. |
| [Overtone](http://127.0.0.1:8000/?demo=mc#study=Overtone) | Lower Refraction to zero. Watch the spaces between strings as you bring it back up. |
| [Aestus Lagoon](http://127.0.0.1:8000/?demo=mc#study=Aestus%20Lagoon) | Lower Swell and tap Drums to see two ripples separate. Add Bass and follow one crest across the water. |
| [Substrate](http://127.0.0.1:8000/?demo=mc#study=Substrate) | Before pressing Play, tap Bass once and Melody several times. Each note adds a line. Watch the washes spread. |
| [Entropy](http://127.0.0.1:8000/entropy.html) | Choose Bloom and add B, then D. Switch to Single print, set Drift to zero and move Response to see how far the notes can bend the petals. |
| [Harmonium](http://127.0.0.1:8000/harmonium.html) | Follow the amber melody. The drum turns D in one drawing and A in the other. Drag the slider back to compare the turns. |
| [Autumn leaves composite](http://127.0.0.1:8000/studies/?study=Autumn+leaves+composite&pattern=Surfacing) | Select **Manual only** and drag across the sheet. Try the same notes in **Equal parts**. [Read how the 2008 print was made](../studies/autumn-leaves/README.md). |
| [Soundings](http://127.0.0.1:8000/soundings.html) | Scrub to **Gather the rain** and tap River. Select **Hold print** to follow the melody out to sea. **Link to this isle** saves the island by name. |
| [The painted scroll](http://127.0.0.1:8000/audio.html#study=The+painted+scroll) | Choose audio and tap **Sadaie**. Watch the new wash catch up to the ink. Switch to **By phrase** and follow the next ridge through the change of colour. |
| [Flow](http://127.0.0.1:8000/?demo=mc#study=Flow) | Tap Bass to release particles. Follow the currents as Prominence becomes Spiral, or select Windblown to stay by the water. |
| [Reflections](http://127.0.0.1:8000/?demo=mc#study=Reflections) | Set Drift to zero. Tap Bass to draw the light inwards, then Drums to trace six bounces in the mirror. |
| [Glider](http://127.0.0.1:8000/?demo=mc#study=Glider) | Press Play and try C, E and G. Then try F♯ before the travellers meet. Watch for 68 in place of 13. |
| [In Passing](http://127.0.0.1:8000/?demo=mc#study=In%20Passing) | Enlarge Six. Tap F♯ and watch the last pencil slip ahead of its companions. |
| [Harmongraph](http://127.0.0.1:8000/studies/?study=Harmongraph&grid=1) | Pick any pair of prints. Move the blend slowly through the middle of a phrase. |
| [Licium Waves](http://127.0.0.1:8000/licium.html) | Choose **Catch the print** and press Play to watch it unravel. Drag across the threads or [compare both versions](http://127.0.0.1:8000/studies/?study=Licium+Waves&compare=Licium). |
| [Constraints](http://127.0.0.1:8000/studies/?study=Constraints&grid=1) | Watch the next fork as you change the turning rule. |
| [Kaleidoblot](http://127.0.0.1:8000/studies/?study=Kaleidoblot&grid=1) | Move from p3 to p2 slowly. Watch the hinges open as the two inks meet inside each wedge. |
| [Fractals](http://127.0.0.1:8000/studies/?study=Fractals&grid=1) | Follow the small bud between Candle flame and Ornaments. |
| [Systems](http://127.0.0.1:8000/studies/?study=Systems&grid=1) | Turn a landscape into a circuit by moving from Geomorphology to Electronics. |

For finer control, [vary the note rate in Substrate](http://127.0.0.1:8000/example.html?study=Substrate&melody) or move between any two patterns within [Flow](http://127.0.0.1:8000/example.html?study=Flow&blend) or [Entropy](http://127.0.0.1:8000/example.html?study=Entropy&blend) by hand.

### Read the collection

The programme notes pair close observations with ideas for playing the works. Some pieces remain links to the originals.

- [What keeps moving after the note ends?](../collection/after-the-note.md) follows lights, pencils and a strip of paper.
- [How much time fits in a print?](../collection/gart.md) looks at four drawings by Igor Spasić.
- [Which marks belong to which voice?](../collection/studies.md) explores eight Gȧrt adaptations.
- [How far can a note travel?](../collection/through-the-print.md) follows six more prints from a stack of circles to five years of code.
- [Growth from a single line](../collection/substrate.md) follows Jared S Tarbell’s Substrate.
- [What does a returning chord remember?](../collection/harmonium.md) explores a musical interpretation of Jeff Palmer’s Harmonium.
- [Where does the rain go?](../collection/soundings.md) follows the rivers of Sage Ross’s The Ruby Trader.
- [What survives a change of pattern?](../collection/ediblemonad.md) visits Akshay Nair’s Entropy, Flow and Circles.
- [How many centres can one note have?](../collection/digital-kaleidoscopes.md) proposes a second kaleidoscope study based on Leif Gehrmann’s code.
- [The painted scroll](http://127.0.0.1:8000/audio.html#study=The+painted+scroll) draws Lingdong Huang’s landscape as the music plays. Phrases or chords change the palette of Adam Hyland’s Red Sky oil. [Try silent signals](http://127.0.0.1:8000/#study=The+painted+scroll) or [read about the brush](../collection/red-sky.md).

## Use it in a music player

Any browser app can drive the drawings. Your app decides which musical events matter, chooses the drawing and keeps time. Stray Signals draws into an element on the page. A player can send just one instrument, several parts, or the timing of notes without their pitches.

**Choose the guide that matches your files.**

| Edition | What it contains |
| --- | --- |
| [v0.20.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.20.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.20.0/release/README.md#unravel) | Unravel switches to Spindle with CC0 weights and BSD software. Replace the complete optional add-on and regenerate matching stills. |
| [v0.19.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.19.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.19.0/release/README.md#unravel) | [Unravel 0.19.0](https://github.com/ragesoss/stray-signals/blob/v0.19.0/covers/README.md) adds a separate research and evaluation download for evolving covers. Loading one model increased desktop browser memory by roughly 550–620 MiB. Hosts can render stills in advance. |
| [v0.18.3 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.18.3) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.18.3/release/README.md#harmonium) | [Harmonium](https://ragesoss.github.io/stray-signals/walk/?study=Harmonium&t=60) keeps earlier strokes through busy passages. New lines grow gradually as the curves and colours evolve over several phrases. |
| [v0.18.2 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.18.2) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.18.2/release/README.md#drive-a-mount) | Touch screens use smaller drawing buffers during playback. Kaleidoblot reuses its ink textures where supported and The painted scroll keeps moving between brush passes. |
| [v0.18.1 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.18.1) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.18.1/release/README.md#the-painted-scroll) | [The painted scroll](https://ragesoss.github.io/stray-signals/#study=The+painted+scroll) moves smoothly as the brush sweeps down and up the paper. Melody adds tapered strokes and bass drags the wet oil sideways. |
| [v0.18.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.18.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.18.0/release/README.md#the-painted-scroll) | [The painted scroll](https://ragesoss.github.io/stray-signals/#study=The+painted+scroll) draws an endless landscape. Each phrase or chord can bring a new palette to the paper. |
| [v0.17.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.17.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.17.0/release/README.md#light--ink) | [Light & Ink](https://ragesoss.github.io/stray-signals/#study=Light+%26+Ink) plays either logo or both on the same pulses as another drawing. Choose from six palettes or supply your own colours. |
| [v0.16.1 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.16.1) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.16.1/release/README.md#kaleidoblot) | [Kaleidoblot](https://ragesoss.github.io/stray-signals/walk/?study=Kaleidoblot&t=34.2) keeps radial symmetry through chord changes, passing notes and melody evolution. |
| [v0.16.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.16.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.16.0/release/README.md#kaleidoblot) | [Kaleidoblot](https://ragesoss.github.io/stray-signals/walk/?study=Kaleidoblot&t=2.4) opens several folds at once around the centre. The return chord takes a different path through the same inks. |
| [v0.15.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.15.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.15.0/release/README.md#harmonium) | [Harmonium](https://ragesoss.github.io/stray-signals/walk/?study=Harmonium&t=255) remembers the opening melody and rhythm as each phrase changes the curves and colours. Kaleidoblot has independent controls for centre movement and zoom. |
| [v0.14.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.14.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.14.0/release/README.md) | [Melody input](hosts.md#following-a-written-melody) lets Entropy, [Flow](https://ragesoss.github.io/stray-signals/walk/?study=Flow) and [Kaleidoblot](https://ragesoss.github.io/stray-signals/walk/?study=Kaleidoblot) remember the last performance. Six studies support [display-sized WebGL 2 playback](../release/README.md#playback-quality). |
| [v0.14.0-melody.1 prerelease](https://github.com/ragesoss/stray-signals/releases/tag/v0.14.0-melody.1) · [Melody input](https://github.com/ragesoss/stray-signals/blob/v0.14.0-melody.1/release/README.md#melody-input) | [Send a written melody](hosts.md#following-a-written-melody) and let a performance revise it during playback. Entropy uses this input alongside the existing chord map. |
| [v0.13.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.13.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.13.0/release/README.md) | [Sound input](../release/README.md#sound-input) lets a page follow a microphone or a recording. It is a separate, optional module. [Try it in the player](https://ragesoss.github.io/stray-signals/). |
| [v0.12.1 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.12.1) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.12.1/release/README.md) | [Autumn leaves composite](https://ragesoss.github.io/stray-signals/#study=Autumn+leaves+composite&pattern=Surfacing) uses less GPU time for colour and focus effects at full resolution. |
| [v0.12.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.12.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.12.0/release/README.md) | [Flow playback](../release/README.md#flow-renderer) prefers WebGL 2 for all eight prints and their morphs. [Compare the renderers](https://github.com/ragesoss/stray-signals/releases/download/v0.12.0/flow-check.html) or [steer a pair](../release/README.md#flow). |
| [v0.11.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.11.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.11.0/release/README.md) | [Entropy playback](../release/README.md#entropy-renderer) prefers WebGL 2 and falls back to Canvas. Try the [keyboard](https://github.com/ragesoss/stray-signals/releases/download/v0.11.0/entropy.html) or the [comparison](https://github.com/ragesoss/stray-signals/releases/download/v0.11.0/entropy-check.html). |
| [v0.10.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.10.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.10.0/release/README.md) | 25 studies and 77 playable selections. [Autumn leaves composite](../release/README.md#autumn-leaves-composite) adds seven patterns and an [offline demo](https://github.com/ragesoss/stray-signals/releases/download/v0.10.0/autumn-leaves.html). |
| [v0.9.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.9.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.9.0/release/README.md) | 24 studies and 70 playable selections. [Soundings](../release/README.md#soundings) adds an island generator and a [standalone demo](https://github.com/ragesoss/stray-signals/releases/download/v0.9.0/soundings.html). |
| [v0.8.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.8.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.8.0/release/README.md) | 23 studies and 69 playable selections. [Six prints from Gȧrt](../release/README.md#six-prints-from-gȧrt) include an offline keyboard and a shared phrase. |
| [v0.7.0 guide](https://github.com/ragesoss/stray-signals/blob/v0.7.0/release/README.md) | In [Entropy](../release/README.md#entropy), shared notes blend ten prints. Each melody note sends a bend through the contours. |
| [v0.6.0 guide](https://github.com/ragesoss/stray-signals/blob/v0.6.0/release/README.md) | Licium Waves starts with straight threads. Each note shapes a travelling wave. |
| [v0.5.0 guide](https://github.com/ragesoss/stray-signals/blob/v0.5.0/release/README.md) | Includes Harmonium and the earlier Licium Waves, where notes follow fixed curves. |
| [v0.4.0 download](https://github.com/ragesoss/stray-signals/releases/tag/v0.4.0) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.4.0/release/README.md) | 16 studies and 62 playable selections. The release credits the original artists and links to the code for each drawing. |
| [Development gallery](../catalogue.js) | The library plus five Gȧrt previews. |
| [v0.3.0 guide](https://github.com/ragesoss/stray-signals/blob/v0.3.0/release/README.md) | The last release with the original Tidal and Epicycle experiments. Their names now select Glider and In Passing respectively. |

From a release ZIP, serve `web/stray-signals.js` and `web/stray-signals-worker.js` together on the same origin. Keep their notices. For Autumn leaves composite, serve `web/autumn-leaves/` beside them. This study needs WebGL 2. Save the following page beside them, or try the [existing example](../example.html) at the repository root. Give the drawing a container with a height.

```html
<div id="art" style="height: 60vh"></div>
<script type="module">
  import { mountStudy } from './stray-signals.js'

  const view = mountStudy(document.querySelector('#art'), 'SF12')
  view.frame(0)
  view.frame(1.25, [
    { name: 'bass', t: 0.5, amount: 0.9 },
    { name: 'melody', t: 1, pitch: 700 }
  ])
</script>
```

This draws one moment and holds it. During playback, call `view.frame(seconds, pulses)` on each animation frame with the **audible** time and only the new events due by then. Keep future events in the player. Send each attack once. A rest advances time with an empty list. Pause holds time. Use `view.frame(null)` to stop and reset, and `view.dispose()` when removing a drawing.

- [Browser API](../release/README.md) covers voices, pitch, clock ticks, controls, pattern changes, credits and playback quality for this checkout.
- [From a note to a mark](interface.md) traces a single event through the code.
- [Host examples](hosts.md) show how two existing players supply time and events, including the optional preview tools.

## Build from source

Use Node 22, npm and Python 3 at the root of this checkout.

```sh
npm ci
npm test
npm run release
```

The build writes a versioned ZIP and checksum to `dist/`. It checks source revisions, code credits and bundle inputs against the [release selection](../release/selection.json). Review the [individual licences and notices](../LICENSING.md) before distributing a build. [Building the site](audio.md#building-the-site) packages the player, Far afield and the melody gallery separately from the browser kit.
