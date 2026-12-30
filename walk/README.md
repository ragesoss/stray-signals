# Far afield

[Play Far afield](https://ragesoss.github.io/stray-signals/walk/) · [Stray Signals](../README.md) · [What makes a drawing playable?](../BRIEF.md)

Watch the chord change in [Entropy](https://ragesoss.github.io/stray-signals/walk/?study=Entropy&t=3.6). The red flower of A minor gives way to the split lines of E major. Halfway through, listen for a note that belongs to a third chord. You may see some of its ink. Now go to [the last turn](https://ragesoss.github.io/stray-signals/walk/?study=Entropy&t=618). The same chords connect four very different prints.

![Four moments in each performance. Amber spokes wind into a violet star, four changing contour prints follow the harmony, strands part into eddies and a crowded sheet of strokes opens up.](paths.webp)

*Kaleidoblot, Entropy and Flow after Akshay Nair, then Harmonium after Jeff Palmer. Each row follows Path A of Sage Ross’s Mode Collapse. Left to right at 0:05, 1:48, 4:43 and 10:23 with Long phrases.* [Open the last column in Flow](https://ragesoss.github.io/stray-signals/walk/?study=Flow&t=623).

## Melody against melody

[Open the gallery](https://ragesoss.github.io/stray-signals/walk/gallery/) or choose **Gallery** beside the binding menu in Entropy. Each row plays one of the eight [Mode Collapse tunes](https://github.com/ragesoss/mode-collapse/tree/b2855ab0c621e55b631e653df6cafc2d43fc1075/tunes) or Slipway. Each column sets the melody that gives the original prints. Look down the diagonal for the originals. Select a cell and reverse the pairing, compare the [first four prints together](https://ragesoss.github.io/stray-signals/walk/gallery/?print=Quartet) or open the set assigned to that row’s chords. The arrow keys move between cells. Export a single print, a chord set or a labelled grid.

The gallery shows the written lines before any variations. It ships with [visual coefficients](gallery/pairs.js), so it runs silently without a score library. The main lines include all repeated sections and omit separate pickups. To regenerate the coefficients from a local Mode Collapse checkout, run `node walk/gallery/prepare.js ../ambient-synth`. Run `npm run build:gallery` for the standalone `dist/entropy-gallery.html`. The full player build includes this gallery too.

When reviewing new drawing rules, look along a row for prints you would choose to hang beside the originals. Some pairings still look like intermediate states between familiar prints. A useful next experiment is to let a change in the melody create a new arrangement of marks, such as a second centre that divides the field, while keeping the chord blend and the return to the original line intact.

The gallery’s **Notes & credits** lists the tunes and their sources. [Cedar Point Reel](https://lessonswithmarcel.com/product/cedar-point-reel-marcel-ardans-intermediate/) uses an AI-generated melody chosen, arranged, harmonized, named and tabbed by Marcel Ardans. No licence was given.

## One melody in the memory of another

![Four Entropy prints in each row. The opening flower, split lines, circles and wings take different forms on the two paths and under another melody.](prints.webp)

*Columns follow Bloom, Mitosis, Echoes and Butterfly. From the top, the opening of Mode Collapse, Path A at 10:23, Path B at 10:23, then Slipway played against a binding to Mode Collapse at 0:00. Each print is shown at rest. [Play the second row](https://ragesoss.github.io/stray-signals/walk/?study=Entropy&print=set&t=623).*

Select **Print set** for the whole sheet, or one chord for a single print. Try these comparisons.

- [Takes](https://ragesoss.github.io/stray-signals/walk/?study=Entropy&route=takes&print=set&t=192) plays a variation twice and returns to the written melody. On **Take 2** the sheet changes. By **Again** the changes have settled. It holds still for the repeat. On **Written** the opening prints come back a note at a time. These are small variations from the editor, standing in for an improvising lead.
- [Slipway against Mode Collapse](https://ragesoss.github.io/stray-signals/walk/?study=Entropy&piece=slipway&bind=mode&print=set) starts with the last row. [Reverse the pairing](https://ragesoss.github.io/stray-signals/walk/?study=Entropy&piece=mode&bind=slipway&print=set) to see the difference. **This tune as written** binds the opening line of the selected performance to the original prints.
- **Live blend** brings back the motion of the band. The gold lines under the names show the share of each print. **Original** bypasses the melody changes while preserving exactly that blend. **Save print** and **Save set** export PNGs.

### What carries over from one pass

The [shared melody memory](../melody.js) begins with the whole written melody, even when the first performance takes liberties. Each sounding lead note writes pitch and length at its onset. A fill adds a place. A clock or lead crossing an unplayed onset clears it. A displaced note can do both. The rest of the previous take stays on the page until its turn. An identical repeat changes nothing. Returning to the written line restores the opening set, including when it was drawn against a different binding.

To compare two tunes we stretch the binding to the span of the performance. Each has four equal sections. Within each section, missing and extra notes count toward the distance, as do changes of register, pitch and note length. A nearby displacement of less than a quarter beat gets partial credit. **Apart** is the mean of the four distances, rounded to a percentage. Two equally distant melodies can make very different prints. Their pitches, onsets and lengths also contribute signed differences to the positions, angles, folds and inks. The player eases overlapping revisions for 0.7, 1.4 or 2.8 seconds according to the phrase setting. There is no bonus for the number of passes or edits.

The [chord mapping](prints.js) assigns the played chords in order of first appearance to Entropy’s rotation, cycling after ten. In Mode Collapse these are Am → Bloom, E → Mitosis, Dm → Echoes and E7 → Butterfly. All the chord tones and the passing notes feed the existing [chord score](../chords.js). A chord wholly contained in the current one sits out, so E major leaves room for E7. The picture leans into the next chord over the last half of the current one, up to 2.4 seconds. The melody changes each print's contour construction and inks before they enter this blend. The CPU painter in the experiment uses the same geometry for a moving print and its still.

A host can use the [browser melody API](../release/README.md#melody-input). The offline player can also call [`memory(score, span, binding)`](../entropy-melody.js) with a score containing `beats`, `seconds` per beat and `notes` as triples of starting beat, length in beats and pitch in cents from middle C. The binding defaults to that score. Feed `hear(batch)` the clock and melody pulses in order. At a fixed tempo the timestamps and durations suffice. A host can also give pulses a `position` in beats since the performance began and lead notes a `length` in beats to keep expressive timing separate. The memory uses one lead note per onset at 960 ticks per beat. Query `at(t)` with audible time in seconds. No edit list or future performance is needed.

## Try the comparison

1. Play **Path A**. The gold marks follow the lead. Switch drawings while the music runs. Each one can recover the whole performance so far.
2. Jump to **120 edits**. Switch between **Original** and **Evolve**. The music keeps playing. Both versions still respond to individual notes.
3. Choose **Hold here**, then go back to the opening. The new construction gets the opening phrase. **Save rules** keeps the study and four sets of coefficients in a small JSON file. **Open JSON** restores them. The file contains no notes, audio or picture. Harmonium grows fresh ink each time you give those rules a different history.
4. Return to **Evolve**. Try **Path B** at the same late passage. The paths share the score through edit 80. **Repeat tune** repeats the opening score over the same backing for the same duration. In Entropy the print set stays fixed on Repeat tune while the live chord blend keeps moving.
5. Try **Open audio** with a local recording. It stays on your device. Choose **Short phrases** for a shorter excerpt. The detector needs enough attacks to make a change. With reduced motion enabled the player starts on Original.

## Run from a checkout

Run `npm start` from the project root and open [the player](http://127.0.0.1:8000/walk/). The page starts silent. It includes [Slipway](slipway.json), a four-bar study written for this experiment, with 64 edits and a fork after edit 20. The hosted player also includes the longer performance. To make it from a Mode Collapse checkout with the melody editor, run the following from the Stray Signals root, then reload.

```sh
node walk/prepare.js ../ambient-synth
```

[Mode Collapse](https://github.com/ragesoss/mode-collapse/blob/b2855ab0c621e55b631e653df6cafc2d43fc1075/tunes/mode-collapse.json) was composed by Sage Ross, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [Mode Collapse editor](https://github.com/ragesoss/mode-collapse/blob/b2855ab0c621e55b631e653df6cafc2d43fc1075/tools/melody_walk.py) makes the variations. [Preparation](prepare.js) uses the local tune, seed 1, Full, step size 0.5, fixed chords, linked repeats and protected arrivals. It checks the compact lead against every checkpoint on both paths before writing the ignored file `walk/mode.js`. Append `slipway` to the command to regenerate the short study instead.

For a self-contained local copy, run `npm ci` if needed, then `npm run build:walk` from the root. Open `dist/far-afield.html` directly in a browser. The builder includes the extended arrangement when `walk/mode.js` is present. No other files or server are needed to play it. Use [the site build](../docs/audio.md#building-the-site) for links between the audio player, Far afield and the gallery.

We play the opening and every tenth edit through 160, with a fork at 80. Seventeen passes of 96 beats at 150 BPM plus a three-second release last 10:55.8. [Our arrangement](score.js) uses written lead timings, pitches and lengths with a fixed backing drawn from the chord symbols. It leaves out swing, double stops, ornaments and instrumental interpretation. The [electric piano](audio.js) uses local Web Audio synthesis. This page runs separately from the live Mode Collapse site and the released browser kit.

**Open JSON** adds a plain Mode Collapse tune to both the performance and binding menus. You can load more than one. Use a main melody with its bar chart, or the compact [Slipway format](slipway.json). For charts up to 256 beats and 512 notes the player takes the repeating main line, skips a separate pickup and divides bars evenly between chord symbols. A slash repeats the previous chord. It plays plain tunes five times. Major, minor, seventh, major seventh, minor seventh, ninth, minor ninth, diminished and suspended fourth chords are supported.

**Open JSON** also reads a fixed-chord `walk.json` from that editor. The player accepts up to 256 edits, 1–128 beats, 30–240 BPM and no negative pickup. It samples up to 17 scores along each path. The two melody paths and the repeated opening are comparisons within this arrangement.

## How the other drawings change

Kaleidoblot, Flow, Harmonium and the recording fallback in Entropy use a [listener](listen.js) that receives the ordinary [timed pulses](../docs/interface.md). It knows nothing of the title, destination, edit count or end time. Each note still makes the short gesture of the existing study. A second, slower response counts the strength of attacks, giving melody one and a half times the weight. Short, Medium and Long collect 14, 28 and 56 units respectively. The opening takes twice as much. A clock tick has no vote.

Once there is enough music and the previous change has finished, the next attack that meets the threshold revises one of four parts in turn. The lead’s climb and alternating intervals turn it. Its last pitch against the bass helps choose a position. Wide intervals and gaps extend its reach. Plucks and drums shift the angle. Each change starts from the previous version and takes 3, 6 or 12 seconds. A rest lets it settle. Pause holds the moment. On the extended Path A with Long phrases, the first change begins at 31.2 seconds and there are 43 changes. Path B makes 39.

[Four constructions](drawings.js) take those measurements in different directions.

| Starting point | What changes across phrases | What a single attack still does |
| --- | --- | --- |
| [Kaleidoblot p3](../studies/kaleidoblot/README.md) | The wedge opens through fractional orders, the circle moves off axis and the shared pole moves. Mirrors wind with radius. The fine net begins cutting holes in the broad one. | Melody curls ink in the cell. Every copy inherits the curl. |
| [Entropy](../upstream/entropy/README.md) | Bloom grows competing centres, the splits of Mitosis curve around a pole, Echoes draws its discs into a chain and Butterfly grows new creases. | A passing tone can pull in another print. Bass presses the bands of Bloom. |
| [Flow, Prominence](../upstream/flow/README.md) | Four vortices steer the vector field before integration and draw the launch sites onto broken ellipses. | Bass jets encounter those same vortices. Drum hits split trails. |
| [Harmonium](../collection/harmonium.md) | The chord root selects a changing field. A returning pitch can lift earlier strokes of that voice over that chord, leaving room to draw again. | A drum turns the next stroke. Existing ink stops its two tips. |

The first three adapt work by Akshay Nair. See the linked source records and [Kaleidoblot](../studies/kaleidoblot/LICENSE), [Entropy](../upstream/entropy/LICENSE) and [Flow](../upstream/flow/LICENSE) notices. Harmonium is an independent interpretation of [Jeff Palmer’s account](https://jpalmer.dev/2022/07/harmonium/). The new musical rules and the comparison are by Stray Signals.

## Replay checks

A host can call `listen([], span)` and feed `hear(batch)` the audible pulses once each, in order. The player has the whole event list, so it can prepare the changes up front. Sampling `at(t)` needs only changes caused by events up to that instant. The [drawing worker](view.js) batches intervening notes when it skips a paint. Seeking backward or changing studies replays the prefix. Rebuilding a long Harmonium sheet can take a second or two.

For a recording, the browser decodes to 44.1 kHz. A [worker](analyse.js) measures two spectra on a fixed 20 ms hop and feeds the [existing detector](../stray-signals-audio.js). We retain that sorted event list for every replay. The detector estimates the parts in a mix. Without a chart, Entropy lets groups of attacks reshape Bloom. It has no known melody or chord voicings to compare. A recording of the synth can give different pulses from the player’s own event stream.

Run `npm test` for the [replay, fork, silence and analysis checks](walk.test.js) and all 15 Kaleidoblot pairs. In muted Chrome on the extended walk, all four drawings matched pixel for pixel at 5:26, during the last shared pass. At 10:30.75 the paths differed in every study, and a rewind followed by a direct seek matched Path A with intermediate frames. These checks used the same browser and canvas sizes.
