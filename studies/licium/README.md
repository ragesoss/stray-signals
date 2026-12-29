# Licium and Licium Waves

Igor Spasić’s [print](https://github.com/igr/gart/blob/main/arts/lines/licium.png) lets you read a sort from top to bottom. Pick a thread at the foot and follow it back to the shuffle. A single trade high on the page can change which colours meet much farther down. That makes this a good drawing for hearing what an earlier chord does to the same melody.

## Source

Spasić [committed the print on 9 December 2026](https://github.com/igr/gart/commit/d90c5771387c60b98a08b30d7a6abab4ef570730). The date refers to that commit. The references below use the collection’s Gȧrt revision `b1d72bb12787bf58975272a1e7d43d32d7f31dc3`. The original sketch and palette are covered by the [BSD 2-Clause notice](LICENSE).

| Credit | File | Language | Lines |
| --- | --- | --- | ---: |
| Igor Spasić | [Licium.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/lines/src/lines/licium/Licium.kt) · [unmodified copy](Licium.kt) | Kotlin | 113 |
| Stray Signals | [Canvas port and both musical responses](index.js) | JavaScript | 509 |
| Stray Signals | [Licium tests](index.test.js) | JavaScript | 91 |
| Stray Signals | [Licium Waves tests](waves.test.js) | JavaScript | 116 |

Counts include comments and blank lines. Shared toolkit files are outside the sketch count. The ink stops come from [Ocellus, palette 183](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/gart/src/main/kotlin/dev/oblac/gart/color/palettes/cool.kt).

## From the print to a performance

We matched the colours at both ends of the [pinned print](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/lines/licium.png) to recover the seed-2 shuffle. The browser starts from those 56 indices and runs Spasić’s comb sort. Each pass divides the gap by 1.3 and rounds down until it reaches one. Each thread hangs straight for 35% of a row. A cubic curve takes it to the next slot. A dark stroke under each coloured stroke separates the crossings, with warm threads on top. Canvas draws at 1024 square without Skia’s supersampling. The reference image is not bundled.

### Licium

- Chords exchange three pairs of slots after pass six. Melody trades one or two pairs after pass eight. Plucks exchange a pair after pass eleven. Pitch class selects the slots and strength sets the distance. Unpitched notes step through the width.
- The sort runs again below each exchange. Try repeating a melody note while its first exchange still holds. The second trade can undo the first. During a rest the knots come out, starting with the short plucks. The lower rows follow a little later. Extra passes needed to finish a busy phrase share the last bend so the foot stays sorted.
- Bass stretches successive rows from the top. Drums compress them from below. Time and clock ticks carry a slower wave through the spacing. Drift controls this wave independently of attacks. Reduced motion keeps the original paths and changes ink density alone.

### Licium Waves

The performer proposed giving each thread a pitch and sending a disturbance along it in either direction. This second study uses the same print, [source](Licium.kt) and [licence](LICENSE). The stationary sort gives each pitch a permanent route. Try the same pitch from both ends. Two crests meet halfway along the thread, even when that puts their meeting high on the page.

- The 56 pitches are semitones from −2400 to +3100 cents. Read the sorted hem by pitch class from left to right, then by octave within each group. The first eight groups have five registers each, the last four have four. A melody from 0 to 1100 cents therefore spans nearly the whole page. Other inputs round to the nearest semitone and fold by octave to the nearest available register. Unpitched events step 13 strands at a time within each voice.
- Bass and pluck travel up from the hem. Chord, melody and drum travel down from the shuffle. A pulse can set `direction` to `'up'` or `'down'`. The exported `pitchAtEdge(fraction, direction)` returns cents for the nearest starting thread, with the horizontal fraction measured across the whole square including the margins.
- Each path has a table of cumulative distances along the straight sections and sampled cubic bends. The crest lifts its thread above the crossing. Overlapping waves on that thread add their sideways displacements before a smooth limit keeps the neighbouring threads legible. The ends stay anchored.
- Voice controls wavelength and strength controls displacement. Drift adjusts speed from 420 to 720 page units per second, with 620 at the default setting. Each packet leaves at the other end. A long rest restores the print and a clock tick alone leaves it still. Reduced motion changes only the selected thread’s colour.

## Checks

Run `node studies/licium/index.test.js` and `node studies/licium/waves.test.js` from the repository root. To compare the print in a browser, reset with no pulses and Drift at zero. In muted Chromium the opening frame matched all 56 sampled colours at the foot. The mean absolute difference per RGB channel was below one level on a 0–255 scale. The two studies produced identical opening pixels, and Licium Waves returned to them after a long rest.
