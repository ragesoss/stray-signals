# Rects Over

Find an edge in [Igor Spasić’s print](https://github.com/igr/gart/blob/main/arts/rects/rects-over.png) and follow it with your eye. An edge that disappears behind one sheet may come back as the side of a triangle a few inches away.

In the [study room](http://127.0.0.1:8000/studies/?gart&study=Rects+Over), hold a chord and play short notes at its pitch. Look for a narrow strip of colour where two corners pass each other. The next time those edges meet, the same colour will come back.

## Source

Spasić [committed the print on 28 May 2024](https://github.com/igr/gart/commit/fc297cea3b65068feb3d46195e4e6e5b6966a376). The [Kotlin drawing](upstream/RectsOver.kt) and [BSD 2-Clause licence](upstream/LICENSE) are unchanged from [Gȧrt revision 5ce5e32](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/rects/src/rects/rectover/RectsOver.kt). The PNG stays upstream.

The [Canvas adaptation](index.js) takes one repeatable draw, seeded with 20240528. The arrangement differs from the published print. Each of 196 squares starts on a grid spaced 1024/12 pixels apart. Its centre and four corners each wander by up to 20 pixels in both directions. Half the side length ranges from 60 to 150 pixels. The pile is shuffled once.

The left edge of each shape selects one of ten colours from [cool22](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/gart/src/main/kotlin/dev/oblac/gart/color/palettes/cool.kt), with a random offset from −2 through +2. Each pair keeps the ink chosen for its opening intersection. Pairs that meet later use the farther right of the two original left edges. The outlines stay three pixels wide. A 20-pixel frame of warm black covers the cut edges.

The browser clips each quadrilateral against the four edges of the other. Both dimensions of the resulting polygon must exceed ten pixels for it to appear. The colour and outline fade in over the next ten pixels to soften the crossing. A coarse map tracks which parts of the paper are covered. The painter skips hidden intersections, draws the remaining ones in shuffle order and inks each sheet’s outer edge once. These choices affect antialiasing along the outlines.

## Playing the pile

Pitch rounds to the nearest semitone. Starting at zero cents in the lower left, the twelve pitch classes run left to right in three rows of four. Each octave lifts the centre of the response by 48 pixels, up to four octaves either way. Unpitched attacks step five places around the twelve positions, independently for each voice.

| Voice | What to follow |
| --- | --- |
| Bass | Alternate layers slide in opposite directions. |
| Melody | The top right corner lifts ahead of the other three. |
| Chord | The four corners spread out from the centre. |
| Pluck | The top left corner pulls out and springs back. |
| Drum | All four corners press inward and rebound. |

The nearest sheets respond first. Strength controls the distance and duration holds the gesture for up to eight seconds before release. Overlapping notes add their pulls before a smooth limit keeps each sheet convex. Drift sets the speed from half to 1.25 times normal. Timing uses the host clock in seconds. Clock pulses alone leave the drawing still. Reduced motion holds all the edges still and lightens the selected sheets and overlaps.

## Checks

Run `node studies/rects-over/index.test.js` from the repository root. Run `sha256sum --check SHA256SUMS` inside [upstream](upstream/). The [tests](index.test.js) cover the grid, clipping, ink, timing, mixed voices, reset and reduced motion. A muted headless Chromium check on OffscreenCanvas confirmed that the settled image matches the opening in both motion modes.
