# Licium and Licium Waves

Igor Spasić’s [print](https://github.com/igr/gart/blob/main/arts/lines/licium.png) lets you read a sort from top to bottom. Pick a thread at the foot and follow it back to the shuffle. A single trade high on the page can change which colours meet much farther down. That makes this a good drawing for hearing what an earlier chord does to the same melody.

## Source

Spasić [committed the print on 9 December 2026](https://github.com/igr/gart/commit/d90c5771387c60b98a08b30d7a6abab4ef570730). The date refers to that commit. The references below use the collection’s Gȧrt revision `b1d72bb12787bf58975272a1e7d43d32d7f31dc3`. The original sketch and palette are covered by the [BSD 2-Clause notice](LICENSE).

| Credit | File | Language | Lines |
| --- | --- | --- | ---: |
| Igor Spasić | [Licium.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/lines/src/lines/licium/Licium.kt) · [unmodified copy](Licium.kt) | Kotlin | 113 |
| Stray Signals | [Canvas port and both musical responses](index.js) | JavaScript | 542 |
| Stray Signals | [Licium tests](index.test.js) | JavaScript | 91 |
| Stray Signals | [Licium Waves tests](waves.test.js) | JavaScript | 222 |

Counts include comments and blank lines. Shared toolkit files are outside the sketch count. The ink stops come from [Ocellus, palette 183](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/gart/src/main/kotlin/dev/oblac/gart/color/palettes/cool.kt).

## From the print to a performance

We matched the colours at both ends of the [pinned print](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/lines/licium.png) to recover the seed-2 shuffle. The browser starts from those 56 indices and runs Spasić’s comb sort. Each pass divides the gap by 1.3 and rounds down until it reaches one. Each thread hangs straight for 35% of a row. A cubic curve takes it to the next slot. A dark stroke under each coloured stroke separates the crossings, with warm threads on top. Canvas draws at 1024 square without Skia’s supersampling. The reference image is not bundled.

### Licium

- Chords exchange three pairs of slots after pass six. Melody trades one or two pairs after pass eight. Plucks exchange a pair after pass eleven. Pitch class selects the slots and strength sets the distance. Unpitched notes step through the width.
- The sort runs again below each exchange. Try repeating a melody note while its first exchange still holds. The second trade can undo the first. During a rest the knots come out, starting with the short plucks. The lower rows follow a little later. Extra passes needed to finish a busy phrase share the last bend so the foot stays sorted.
- Bass stretches successive rows from the top. Drums compress them from below. Time and clock ticks carry a slower wave through the spacing. Drift controls this wave independently of attacks. Reduced motion keeps the original paths and changes ink density alone.

### Licium Waves

The performer imagined the print as an instant in the motion of a set of straight threads. Each thread hangs at its place in the sorted gradient. Subtract that position from its column at every pass of the comb. Those differences give each bend a target. The wave changes shape on the way there and keeps changing as it leaves.

[Try the silent phrase](http://127.0.0.1:8000/licium.html). Choose **Catch the print**, then press Play. All 56 threads move through the print and come out straight. To try a single pitch, choose **Straighten** and tap the top or bottom half. Drag across the threads to strum them.

- The 56 pitches run from −2400 to +3100 cents in semitone steps. At either edge, read across by pitch class, then by octave within each group. Other inputs round to the nearest semitone and fold by octave to the nearest available register. Unpitched events step 13 strands at a time within each voice.
- Bass and pluck travel up. Chord, melody and drum travel down. A pulse can set `direction` to `'up'` or `'down'`. The study room uses `pitchAtEdge(fraction)` to identify a resting pitch, measuring the horizontal fraction across the whole square including the margins.
- A broad swing and a faster ripple run through the same wave. The two advance at different rates and fade differently. A single strike can spread out, break into smaller folds and close again. The renderer recalculates both the sideways reach of each bend and the spacing between bends from the distance travelled.
- Voice sets the two rates and their relative strengths. Stronger attacks reach farther and bring out the faster ripple. Long notes give the folds more room. Duration is measured in seconds relative to the beat at the attack. The last two clock ticks give the tempo. Repeating a pitch within three beats changes its starting phase.
- The curves of the comb sort guide the motion throughout. Their influence peaks after the wave front travels 1,054 units. At full strength the two oscillations recede at that instant and each bend reaches its target. Two extra turns ahead of the shuffle let a wave enter from a straight edge, even on the one thread that the sort leaves in place.
- Two waves on one thread share a centreline. We sample the cubic bends at common heights. Opposing displacements cancel and bends in the same direction reinforce each other within the width of the cloth. Moving threads pass above the resting ones. The warm colours still cross on top among active threads.
- Voice controls the length of the wave. Drift adjusts speed from 420 to 720 page units per second, with 620 at the default setting. A melody wave with no duration has a 170-unit lead before the 884-unit print. At default speed, 56 simultaneous full-strength upward melody attacks recreate the print after (170 + 884) / 620 = 1.7 seconds. The waves keep going until they leave the page.
- A clock tick alone leaves the threads still. Reduced motion in the player keeps the geometry straight and tints each sounding thread. The dedicated comparison opens paused on the print when reduced motion is requested.

## Checks

Run `node studies/licium/index.test.js` and `node studies/licium/waves.test.js` from the repository root. The tests compare the colours, drawing order, endpoints and cubic handles at 1.7 seconds with Licium’s opening frame. They also cover both directions, strength, overlapping notes, fast strums, rests, dropped frames and reduced motion.
