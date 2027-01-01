# Kaleidoblot · Akshay Nair

[The six original films](https://ediblemonad.dev/creative-coding/kaleidoblot) · [LÖVE source at 0b30f1d](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) · [MIT notice](LICENSE)

A set of mirrors can turn a straight line into a curved triangle or a single pool of ink into a wreath. All six works use the same folding procedure. Keeping the set lets a player try the same gesture against six different materials. The gallery lists the works without individual titles, so this study uses their file names and opens in the gallery’s order of p3, p2, p6, p1, p4, p5.

## Source record

Akshay Nair wrote the GLSL compute shaders and Fennel drivers. The table links to the exact files, with physical line counts including comments and blanks. The dates come from the [source history](https://git.ediblemonad.dev/art-playground-love/log/art/kaleidoscope?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) and indicate the first commit for each piece. The collection date is the earliest of these. The gallery does not give publication dates.

| Work | GLSL lines | Fennel lines | Code date |
| --- | ---: | ---: | --- |
| p1 | [90](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p1.glsl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [35](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p1.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [2026-12-04](https://git.ediblemonad.dev/art-playground-love/commit/art/kaleidoscope?id=92872f1bf3c04bb1261a59757f6061c7bca52a44) |
| p2 | [45](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p2.glsl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [35](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p2.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [2026-12-04](https://git.ediblemonad.dev/art-playground-love/commit/art/kaleidoscope?id=a9f17735f5269bf59a82cfbd648d12876f4f894e) |
| p3 | [46](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p3.glsl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [35](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p3.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [2026-12-05](https://git.ediblemonad.dev/art-playground-love/commit/art/kaleidoscope?id=051fba7f8374f43dbced322208b7c767cb0a4f7d) |
| p4 | [50](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p4.glsl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [34](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p4.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [2026-12-05](https://git.ediblemonad.dev/art-playground-love/commit/art/kaleidoscope?id=84f1426fbb6289022aa4e9796bc1550e81bbdb8a) |
| p5 | [37](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p5.glsl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [35](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p5.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [2026-12-05](https://git.ediblemonad.dev/art-playground-love/commit/art/kaleidoscope?id=43de89657d07f1f60505bc5155ac2a881e11380e) |
| p6 | [54](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p6.glsl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [35](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/p6.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [2026-12-05](https://git.ediblemonad.dev/art-playground-love/commit/art/kaleidoscope?id=43de89657d07f1f60505bc5155ac2a881e11380e) |
| [Shared fold and antialiaser](https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope/base.glsl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 92 | — | |
| Total | 414 | 209 | |

The count excludes the general [shader library](https://git.ediblemonad.dev/art-playground-love/tree/lib/shaders?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f). The port follows the value noise, octave weights and random sequence in `noise.glsl`, distances in `sdf.glsl` and complex functions in `complex.glsl`. The upstream [notice](https://git.ediblemonad.dev/art-playground-love/plain/LICENSE?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) is preserved here. New Stray Signals contributions use [BSD-2-Clause](../../LICENSE). The study ships no video, still images, LÖVE runtime or audio.

## WebGL 2 playback

In touch playback, the six ink layers keep their original sampling densities as the screen rotates. Where floating-point render targets are available, p1–p3 sample their static noise fields once and release the source table. The changing ink, notes and folds still draw on each frame. A browser without floating-point render targets calculates the fields while painting. The moving Canvas fallback on touch screens uses a 480 × 360 grid with half-density cells.

[The brush](gl.js) and [shaders](shaders.js) draw the active cells separately, then trace one reflected address per display pixel for the entire chord. The two renderers share the music, mirrors, palettes and seeds. The GPU draws all sixteen p4 exposures into a grid before combining them. It computes the escape classes in p6 once, so a turn or a change in colour can reuse them.

[Compare Canvas and WebGL 2](../../docs/kaleidoblot-check.html) with the same note held. The check covers six single prints, all fifteen pairs, both directions between G and D and all six inks together. It compares titles, blend weights and pixels. It allows greater pixel differences in mixtures containing p6 because single-precision iterations can change the escape class close to a fractal boundary.

## The Canvas port

[The renderer](index.js) folds each point into a sector with half-angle π/n. Inside the third mirror, circle inversion multiplies the vector from its centre by the squared radius divided by squared distance. We retain the shader’s 16-pass limit and reflect any remaining negative coordinates into the first quadrant. We store the addresses, evaluate just the part of the cell that the screen can see and interpolate between samples at 960 × 720. This replaces the original capture at 1920 × 1440 with 16 samples per pixel. Fine lines and small marks at the rim differ.

[The motifs](motifs.js) use the original scales, colour families and time relationships with these adaptations.

- **p1** uses two flat mirrors tilted by −π/6. For (3,3) the circle formula has a negative radicand. Skipping the inversion yields the six wedges in the film. The three noise layers keep their distinct scales. We omit the abrupt red and green channel jumps.
- **p2** uses (8,3). Two moving noise fields cross thresholds at different levels. We soften those boundaries over a narrow interval. In p1 and p2 the nested noise offsets stay attached to the cell as the music bends the sampling positions.
- **p3** uses (16,3). Keep the two trigonometric nets and the radial mask. Limit the smallest noise divisor and let the oscillation continue across the film’s loop point.
- **p4** uses (6,4). Each of the original 16 exposures draws 160 moving circles and ovals with its own sequence of random values. We average 16 small rasters before folding. The seeded positions and overlaps vary with floating-point arithmetic.
- **p5** uses (7,3). The box ends lie beyond the cell, so distance to the nearest long edge gives the same parallel strokes. A soft edge keeps the lines legible at this scale.
- **p6** uses (8,3). Iterate the sum of complex cosine, tangent and a reciprocal offset from zero. The step length sets the escape test. The palette is constant past iteration 90, so we stop there and cache the colours in the rotating plane. A smooth return sweep keeps the camera near the arc in the film.

## Playing the mirrors

The [shared collection score](../../patterns.js) moves the ink in host time. A clock changes its speed. Drift can slow it to a standstill while leaving the notes active. Bass presses a travelling crease into the cell. Melody pitch steers a curl, a pluck catches a narrow band and drums corrugate the edges. A chord tilts the ink and leaves its angle for the next note. Every reflection carries these changes.

During a rest the short bends subside and the current pattern continues. At a phrase change the angle between the mirrors, the tilt, scale and position of the circular mirror all change continuously. Both inks use the same folded address across the whole sheet. The centre of the circle travels a short arc off the axis, even between p2 and p6 where the mirror orders agree. On the way into p1 its radius dwindles to zero. The lattice remembers the noise at each point while the mirrors uncover new parts of the cell. Both respond until the boundary has passed. The host can also choose a fixed name, playlist or a pair and mix through `values.pattern`. Reduced motion holds the geometry and automatic cycle still, leaving a small warm ink change on attacks.

The straight mirrors meet at the centre of the canvas by default. The circular mirror can still move off axis, changing the outer folds. Set `values.movingCenter` to `true` to let the remembered melody move the meeting point too. Zoom is independent and on by default. With `values.zoom` set to `false`, every print uses p3’s opening magnification, even through chord changes.

With a [chord map](../../release/README.md#kaleidoblot), several inks can meet in one wedge. The [mirrors](mirrors.js) combine the angles, centres, offsets, tilts and twists in proportion to the chord weights. Each pair contributes to the arc of the inversion circle. Every active ink samples the same folded address.

Watch the sixteen spokes of p3 open in eight pairs as p2 comes in. Each print folds the angle around the pole along evenly spaced lines. Where two sets of folds pull in opposite directions, their disagreement bows the intervening surface so a whole sector can’t flatten into a ring.

Every set of folds active at once must share a rotation smaller than a full turn. Seven and eight have none in common. As p5 leaves, each of its seven spokes splits in two. At three quarters of the ink, p5 has fourteen spokes. Now it can admit eight while keeping a half-turn repeat. On arrival the pairs close together again. The same rule takes p1 through six spokes. The ink itself follows the chord weights all the way through, even if a new chord interrupts the change.

The melody can open the wedge continuously. For p2, p3 and p6 the drawing shares the angle between multiples of four spokes. For p4 it uses even counts. For p1 and p5 the melody can open the pairs within each original sector. Both renderers fold the incoming angle before the circular mirror acts, even for a single print. That keeps the repeat when the circle moves off axis or the rim winds around the pole. A saved performance can therefore give a different evolved print from v0.16.0.

On G → D, the note D stays put. G and B give way to F♯ and A. The [turn](turns.js) adds the intervals from each departing pitch to each arriving pitch on a small Tonnetz. A fifth points right and the two thirds point along the diagonals. The horizontal component sweeps the sheet, while the vertical component opens the wedge and winds the rim. On D → G both components change sign. The melody and bass can tip that balance on the next visit.

The [chord score](../../chords.js) measures how much weight passed between each pair of prints in the last 1.8 seconds. The bend peaks halfway through an isolated change and fades to zero on arrival. A passing note can bend a turn already in progress. A held mixture settles. A host that supplies just print names and a mix gets a turn from the sounding voices and the order of the pair. Silent manual comparisons keep the same midpoint in either direction.

A [remembered melody](../../print-melody.js) changes the mirrors and each original motif before the chord blend. The pools in p1 acquire borders and veins. In p2 the cool layer opens into bands. The fine net in p3 cuts through the amber loops. The lights in p4 gather into chains. The box edges in p5 braid together. In p6 the sampling path through the escape plane bends. All six can return to their original rules as the written melody comes back. [Compare the six prints in Far afield](../../walk/README.md#kaleidoblot).

Run `node studies/kaleidoblot/index.test.js` from the repository root. The tests cover each pattern, isolated voices, pitch, holding and resuming, time batching, the beat clock, manual and automatic changes, rests and reduced motion. They check for a common rotation across all fifteen pairs and compare rotated pixels through interrupted and evolved blends.
