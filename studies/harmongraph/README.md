# Harmongraph HA–HH

Igor Spasić’s [Gȧrt](https://github.com/igr/gart/tree/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph) · [BSD 2-Clause licence](LICENSE) · [Stray Signals browser port](index.js)

Look along the diagonal. A line changes ink as it crosses from charcoal to paper. The same rule holds for all eight lettered prints. Each draws hundreds of copies of a curve with a small change in starting phase between copies. In HH that change simply rotates the curve. In HC the two stacks of curves open and close at different rates. The common construction lets a player take a phrase from one drawing to the next and see what the formula changes. The numbered sketches and Ansa have their own constructions and are outside this selection.

## Playing the prints

Begin with HH. Play one low note and watch the round opening tip as the horizontal swing gets ahead. Play a melody note twice, then move it by half an octave. The bend moves to the opposite group of pencils. A pluck catches a narrower group and runs the other way. When there is no pitch, successive notes of the same part take turns around the cycle.

Chords change how far the two swings drift apart along each stroke. A held chord sustains the new twist for up to five seconds before release. Each drum hit sends a short contraction along all the paths at once. In HB this takes it from the long spokes to the centre of the rose.

Gestures die away in a rest. Seconds keep the phases moving and each clock beat adds a small advance over the following second. Set `values.drift` to zero at the start to play against the still print. Reset restores the opening. Reduced motion holds the geometry and changes only the density of the ink.

## Moving between prints

The Harmongraph collection plays HA through HH in order. It uses the same [phrase timing](../../patterns.js) as Entropy. After six seconds a chord can start a change once seven beats or eight seconds have passed. A bass attack can take over after twelve beats or eleven seconds. After fifteen seconds any attack can start it. The new drawing takes 4.8 seconds to arrive. A rest lets a change finish. Reduced motion keeps the current selection until the player chooses another.

Pass the following choices as `values.pattern` on each frame. Omitting the value restores the full cycle. The eight separate studies still play their individual prints.

| Choice | Result |
| --- | --- |
| `'HH'` | Hold the ring. |
| `['HC', 'HD', 'HH']` | Cycle from the two stacks to the bands to the ring. |
| `{ from: 'HH', to: 'HA', mix: 0.5 }` | Hold the halfway fold between ring and blue sheet. Move the mix from zero to one to reach HA. |

Every pair shares the same musical gestures throughout a transition. The renderer pairs pencils in order around the phase circle, then interpolates the harmonic coefficients along their paths before drawing a single thread. A new path keeps vertices from both originals so that HB’s long straight segments stay sharp. Extra pencils enter under light pressure. HC’s second sheet unfolds from the centre. The diagonal stays fixed as the inks mix.

## Sources

The dates link to the Git commits for the displayed PNGs, using the author date in UTC. The counts include comments and blank lines at revision `b1d72bb12787bf58975272a1e7d43d32d7f31dc3`. The individual counts cover each main sketch.

| Print | Kotlin | Lines | Print revision |
| --- | --- | ---: | --- |
| [HA](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/hA.png) | [hA.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/src/harmongraph/formulas/hA.kt) | 52 | [2025-07-30](https://github.com/igr/gart/commit/96eed7f45f0d43d9d4832c7770608f8fb0d2badf) |
| [HB](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/hB.png) | [hB.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/src/harmongraph/formulas/hB.kt) | 81 | [2025-07-31](https://github.com/igr/gart/commit/821b90955c9b8720ce6054bb614d84bca313a19c) |
| [HC](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/hC.png) | [hC.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/src/harmongraph/formulas/hC.kt) | 76 | [2025-07-31](https://github.com/igr/gart/commit/5fc49798fa4d520985790e986a1f7f8716d1e628) |
| [HD](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/hD.png) | [hD.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/src/harmongraph/formulas/hD.kt) | 65 | [2025-07-31](https://github.com/igr/gart/commit/f11e2418e244a638301d7a532ef64cdabd97a56b) |
| [HE](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/hE.png) | [hE.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/src/harmongraph/formulas/hE.kt) | 57 | [2025-07-31](https://github.com/igr/gart/commit/6728613ff24d9b3e073fea99816ab99cc9bead4c) |
| [HF](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/hF.png) | [hF.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/src/harmongraph/formulas/hF.kt) | 59 | [2025-07-31](https://github.com/igr/gart/commit/d8729dcdb5b30dca114aeb2528b399aa7fe61507) |
| [HG](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/hG.png) | [hG.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/src/harmongraph/formulas/hG.kt) | 55 | [2025-07-31](https://github.com/igr/gart/commit/d8729dcdb5b30dca114aeb2528b399aa7fe61507) |
| [HH](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/hH.png) | [hH.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/src/harmongraph/formulas/hH.kt) | 54 | [2025-07-31](https://github.com/igr/gart/commit/d8729dcdb5b30dca114aeb2528b399aa7fe61507) |

The shared diagonal and line routines in [h.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/src/harmongraph/formulas/h.kt) add 60 lines of Kotlin. HA calls the first routine in [harmongraph.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/gart/src/main/kotlin/dev/oblac/gart/harmongraph/harmongraph.kt), a 57-line helper. The 23-line [RetroColors.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/gart/src/main/kotlin/dev/oblac/gart/color/RetroColors.kt) supplies the palette. The adaptation has 550 lines of JavaScript in [index.js](index.js), excluding tests. The shared [pattern selector](../../patterns.js) and [clock](../../timing.js) are counted separately.

## Translation and comparison

Stray Signals translated the Kotlin equations, pencil counts, phase increments, colours and opacities. The musical interpretation and rasterizer are new. For each step, five samples recover the constant, first and second harmonics of the starting phase. The pencils reuse those coefficients, including the double angle from multiplying two waves in HE and HF.

The browser uses a 768-pixel square in place of the 1024-pixel print. It sums the coverage of the threads before choosing the ink on each side of the diagonal. This changes fine edges and the darkest intersections compared with Skia. HB stops after 100 of 1,000 steps because the rest of the rose lies within two pixels of its centre. No original images are bundled.

The eight opening frames were compared to the pinned thumbnails and checked again under a five-part attack in Chromium. The collection matches those eight opening frames pixel for pixel. All 28 pairwise midpoints were checked at rest and with musical input. Run `node studies/harmongraph/index.test.js` from the repository root to check the diagonal, individual gestures, simultaneous parts, octave equivalence, reduced motion, missed frames, rests, reset, selection and morphs.
