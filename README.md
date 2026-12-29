# Stray Signals

A curated collection of generative art to play with music.

Some pieces already listen. Others began as prints, instruments or experiments. We collect them for what they do to the eye, then ask what a musician could bring to them.

## Overtone · Five parts and a moving sun

Run `npm start` and [try the silent study](http://127.0.0.1:8000/?demo=mc#study=Overtone). Tap a voice before pressing Play to watch a single attack ring out. Bass splits the broad leaves. Melody moves the knots in the middle. Arpeggios run through the narrow strings and drums open a moving gap. Chords change the spacing.

In the [local Mode Collapse preview](#play-the-full-mode-collapse-gallery), try [Trance](http://127.0.0.1:8013/?study=Overtone#trance) for all five parts. Open **Voices** and turn off the visual parts one by one. The sun keeps time even with all five off. Drag **Refraction** to zero to see the original spacing, then bring it up to watch the gaps bend through the disc. Stop restores the print.

## SF12 · A plate from the chamber

Start the [local Mode Collapse preview](#play-the-full-mode-collapse-gallery), then [open SF12](http://127.0.0.1:8013/?study=SF12#night-drive) and press **Play**. Watch a particle enter from the left. The next bass note can turn it onto a wide arc. When the melody answers, follow the same arc into a tight spiral. The red tracks belong to one collision and its descendants.

Try [Disco](http://127.0.0.1:8013/?study=SF12#disco) for fast exchanges or [Dawn](http://127.0.0.1:8013/?study=SF12#dawn) to let the plate clear. The [silent study](http://127.0.0.1:8000/#study=SF12) also lets you trigger the two parts yourself.

## Play the studies

Run `npm start` from this directory (Python 3 required), then open [the local gallery](http://127.0.0.1:8000/). No install or build step. Run `npm test` with Node 22 to check cue timing, mappings and the collection.

Press **Play** for a silent demonstration. Switch between a sparse string band waltz and a busier synth pattern. Both include a long rest. Choose a study by title or use the arrows while the clock continues. Tap Bass or the answering part to light it yourself. Pause freezes the image and Stop returns to the start. Reduced motion fixes the curves in place.

*Tidal* and *Epicycle* are original Stray Signals studies. The [Gȧrt programme](collection/studies.md) adds nine playable adaptations of Igor Spasić’s code, including [Overtone](collection/after-the-note.md#overtone). Select a study and tap each voice to explore its response. [Source pin, licence and changes](upstream/gart/README.md).

## Mode Collapse release

[Download v0.1.0](https://github.com/ragesoss/stray-signals/releases/tag/v0.1.0) and [install or upgrade the four-study kit](release/README.md) in a Mode Collapse checkout. **SF12**, **Tidal**, **Epicycle** and **Overtone** use the existing stage, event queue and audible clock. Wheel stays available throughout playback. The host builds the scripts with its normal versioned assets.

Run `npm ci` and `npm run release` with Node 22 and Python 3 to create the ZIP and checksum in `dist/`. [Study rights and source pins](release/selection.json) travel with the kit.

## Play the full Mode Collapse gallery

From a fresh checkout, supply a built Mode Collapse site and a new destination directory. The preview keeps the input site’s preset list.

```sh
node integrate.js mc /path/to/mode-collapse/_site .mode-collapse
npm run mode
```

Open [the local Disco preset](http://127.0.0.1:8013/#disco), press **Play**, then switch between **Wheel** and **Art** above the stage. The menu opens any of the 11 studies. Most use bass and melody. Overtone has a separate visual mixer. On narrow screens the bottom Wheel tab contains both views.

## Connect live events

For the 11-study development preview, start from an **unminified static web build** of the player. Choose one command and supply the directory containing its index and scripts, plus a new destination outside that directory.

```sh
node integrate.js ud /path/to/band-web /tmp/band-with-art
node integrate.js mc /path/to/mode-web /tmp/mode-with-art
```

Serve the new directory with the same server and URL layout as the original build. For the string band, open **Stray Signals** on the host page. Start the host performance to drive the art. In the band, **Stop visuals** or Escape returns to the host without stopping its music. The standalone gallery stays silent. [Live inputs and test scope](docs/hosts.md).

## First selection · What keeps moving after the note ends?

Start with two lights in the dark. Follow them into a tangle of lines, then see how much movement a still print can hold. The titles open the originals. The [programme notes](collection/after-the-note.md) suggest ways to play them.

| Work | Artist or project | What to watch |
| --- | --- | --- |
| [Glider](https://protonk.github.io/swirl/glider/) | Protonk · Swirl | Two lights approach a triangle. Turn one over and see who gets out. |
| [In Passing](https://protonk.github.io/swirl/) | Protonk · Swirl | Four sets of pencils write and erase at different rates. Watch Five and Six together. |
| [One ant](https://protonk.github.io/swirl/sky/) | Protonk · Swirl | Hold a finger on a bright filament to see a single observer’s view. |
| [Unrolled](https://protonk.github.io/doors/) | Protonk · Doors | Catch a spinning strip while a pair of lights is still travelling. |
| [Borealis](https://pulsrviz.app/#preset=borealis) | 1337raspberry · Pulsr | A fold of the northern lights rises from a lake in time with the sound. |

### Two prints to return to

- [Ferrofluid](https://www.reddit.com/r/generative/comments/1ykiyoh/ferrofluid/) · u/MagazineCrafty6629 · Stripes bend into a maze. Where might a change of harmony leave an island of dots?
- [Overtone](https://www.reddit.com/r/generative/comments/1y10xkc/overtone_kotlin_code/) · Igor Spasić · A string divides into two leaves, then three. All that vibration fits in a still image.

## Second selection · How much time fits in a print?

[Four prints by Igor Spasić](collection/gart.md) from **Gȧrt**. Follow a gesture across the page in *Lira*, watch a knot come undone in *Ansa*, follow the swell in *Unda* and read the lifetime of an orbit in *Mora*.

## About the collection

The collection currently links to the artists’ work. The gallery renders selected Gȧrt studies from code. Other musical interpretations remain proposals.

- **Found something?** [Add a work](CURATING.md). A link, a credit and a good observation are enough to start.
- **Want to make a piece playable?** [Read the starting brief](BRIEF.md). The first two intended hosts are the Ugly Duckling String Band and Mode Collapse.
- **Working on a player?** See the [draft interface](docs/interface.md) and [notes on both hosts](docs/hosts.md).

## Licence

Original Stray Signals code is available under [BSD-2-Clause](LICENSE). Keep [Igor Spasić’s notice](upstream/gart/LICENSE) with the Gȧrt adaptations. The Mode Collapse patch uses [GPL-3.0-or-later](release/GPL-3.0.txt). See [licensing the collection](LICENSING.md) for the scope of each licence and how to add a study.
