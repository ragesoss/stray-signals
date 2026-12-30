# Study room

[Try the drawings](http://127.0.0.1:8000/studies/) · [Open two together](http://127.0.0.1:8000/studies/?study=Licium+Waves&compare=Licium)

The study room puts 50 playable selections on one clock. Open `study-room.html` from the release ZIP to use it offline. The links here assume you are serving the repository with `npm start`.

## Playing in silence

Choose a series at the top. Open the title menu to select a drawing. **Compare** puts a second drawing on the same clock. Changing either drawing restarts the common phrase. The address bar keeps the selections and any chosen blend.

The phrase introduces five voices over six bars, then leaves two bars of space. Tap any voice to mute it. The clock continues through rests. Change **Drift** to see the same timing in a slower or faster drawing. Space pauses and resumes. With reduced motion enabled, the room opens paused.

A pattern menu offers **Cycle** and individual works. Choose a starting pattern and **Blend into** a second one. Drag the percentage to change the rule while the drawing is running. Each collection interprets that change in its own way.

- [Harmongraph](harmongraph/README.md) follows the same pair of inks through eight constructions by Igor Spasić. Open the [blend grid](http://127.0.0.1:8000/studies/?study=Harmongraph&grid=1) to select one of the eight originals or any of the 28 midpoints. The pencils move between the two formulas before the ink touches the page.
- [Licium](licium/README.md) gives two performances of his comb sort. In **Licium Waves**, select **Manual only**, set the strength and drag across the straight threads. Each pitch sends the bends of the sort along its own thread. **Both** sends waves from opposite ends of one thread.
- [Constraints](constraints/README.md) follows eight of Akshay Nair’s rules for turning a pen. Change the rule and watch the new growth.
- [Kaleidoblot](kaleidoblot/README.md) folds one moving wedge into six kinds of mirrored drawing. In the [blend grid](http://127.0.0.1:8000/studies/?study=Kaleidoblot&grid=1), the row is the outer pattern and the column is the one opening at the centre.
- [Fractals](fractals/README.md) follows the same small bud between Candle flame, Ornaments and Scars. Drag from [Candle flame to Scars](http://127.0.0.1:8000/studies/?study=Fractals&pattern=Candle+flame&to=Scars&mix=0.5) to see its neighbours multiply.
- [Systems](systems/README.md) follows ten walks that visit each square at most once. Pick Geomorphology and Electronics in the [blend grid](http://127.0.0.1:8000/studies/?study=Systems&grid=1) to watch a landscape become a circuit. Notes let parallel paths trade partners.

## Autumn leaves composite

[Play Surfacing](http://127.0.0.1:8000/studies/?study=Autumn+leaves+composite&pattern=Surfacing), or open `autumn-leaves.html` offline. Choose **Manual only** and drag across the picture. Move the dial towards **Abstract** to keep all sixteen photographs equally bright. **Tune** lets a note change the colour, focus and motion separately. [The recovered Picasa projects](autumn-leaves/README.md) show how Sage Ross made the print in 2008.

## Six prints by Igor Spasić

[Open the six together](http://127.0.0.1:8000/studies/?gart) or open `gart.html` in the release. Select **Manual only** to stop the automatic notes. Choose a voice, octave and strength, then play on the keys. Zero cents is C4. With **Compare** the same notes reach both drawings.

- [Pale Circles](pale-circles/README.md) gives every stack a pitch. Hover to read the pitch. Tap a stack, then drag across the grid. Follow the melody by its vermilion ink.
- [Rugae](rugae/README.md) grows before your eyes. Try Bass at C2, then C5. Choose Chords to change the ink beneath the white edge.
- [Awaking](awaking/README.md) sends sparks through 200 threads. Tap twice and let the last flash die back to a point.
- [Orb2](orb2/README.md) sends a red curl clockwise with the melody and a teal one back with a pluck.
- [Rects Over](rects-over/README.md) gives each crossing its own colour. Find a sliver of peach and follow its corners.
- [Autobiography](autobiography/README.md) turns Gȧrt’s history into rings. Follow a year from January at the top to the last changes of December.

## Browser API

For an app, import from `stray-signals.js` in the release’s `web/` directory. Use `studyInfo(name).patterns` for the available titles and `collectionInfo(name).pieces` for the pieces and their placards. The room’s eight individual Harmongraph shortcuts correspond to `Harmongraph` with `values.pattern` set to `HA` through `HH`. The [API guide](https://github.com/ragesoss/stray-signals/blob/v0.13.0/release/README.md) lists all controls.

```js
import { mountStudy, placardFor } from './stray-signals.js'

const view = mountStudy(element, 'Licium Waves')
view.frame(0)
view.frame(0.1, [{ name: 'melody', pitch: 700, amount: 1, direction: 'up' }])
view.frame(0.6)
console.log(placardFor('Constraints', 'p2'))
```

Supply seconds on the host clock, with just the new pulses due at that time. A pulse can specify an earlier `t` in the same units. The names are `bass`, `melody`, `chord`, `pluck` and `drum`, with `amount` from zero to one and optional `pitch` in cents. A separate `clock` pulse carries `beats`. Send `view.frame(null)` to return to the opening and `view.dispose()` when removing the view.

For **Licium Waves**, 56 semitones from −2400 to +3100 cents each own a thread. Bass and pluck move up by default. Melody, chord and drum move down. The optional `direction` on an attack overrides that choice. The review labels zero cents as middle C. The host chooses the tonic.

The third argument to `frame` supplies values. `drift` ranges from 0 to 1.5 and defaults to 1. For a patterned study, `pattern` accepts an individual name, an ordered list or a pair such as `{ from: 'p2', to: 'p8', mix: 0.38 }`. In the browser kit, read `view.blend` for the names and weights of the displayed patterns or `view.canvas.dataset.pattern` for the dominant name.

## Reproducing the review

From the repository root, run `npm start` to serve the room and `node studies/test.js` to check the studies. With the project’s development dependencies installed, `python3 studies/build.py` produces `dist/study-room.html` for offline viewing and `dist/study-room.zip` with the HTML, source and notices. No recordings, remote fonts or network requests are needed to draw.
