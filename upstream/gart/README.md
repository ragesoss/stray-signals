# Gȧrt studies

Igor Spasić, [Gȧrt revision b1d72bb12787bf58975272a1e7d43d32d7f31dc3](https://github.com/igr/gart/tree/b1d72bb12787bf58975272a1e7d43d32d7f31dc3). Unmodified Kotlin references and [BSD 2-Clause licence](LICENSE). No upstream prints, fonts or binaries are packaged. Stray Signals wrote the browser adaptations and musical mappings in [gart.js](../../gart.js) and [print-worker.js](../../print-worker.js). SF12 has its own [model](../../chamber.js), [renderer](../../sf12.js) and [worker](../../stray-signals-worker.js). Serve with Python 3 via npm start. No Kotlin build is needed.

- [Aestus.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/pixelmania/src/pixelmania/aestus/Aestus.kt)
- [Butterfly.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/rects/src/butterfly/Butterfly.kt)
- [Flight.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/pixelmania/src/pixelmania/flight/Flight.kt)
- [Fractions.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/retro/src/retro/fractions/Fractions.kt)
- [OverlappingPath.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/lines/src/lines/tapes/OverlappingPath.kt)
- [Overtone.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/retro/src/retro/overtone/Overtone.kt)
- [RectsOver.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/rects/src/rects/rectover/RectsOver.kt)
- [RetroColors.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/gart/src/main/kotlin/dev/oblac/gart/color/RetroColors.kt)
- [SF11.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/sf/src/sf/SF11.kt)
- [SF12.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/sf/src/sf/SF12.kt)
- [TapesB.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/lines/src/lines/tapes/TapesB.kt)
- [conformalWarp.kt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/gart/src/main/kotlin/dev/oblac/gart/pixels/conformalWarp.kt)

## Comparison

Compared the resting Canvas compositions with the artist’s thumbnail references at this revision. Use the credit link on each study to compare the full print. The studies keep the aspect ratio and the main marks. Canvas antialiasing, fixed browser random sequences and reduced detail change individual edges. Four drawings use cached ink and translucent highlights. Fractions redraws geometry around fixed centres. Those five use a 400 ms decay. [Aestus Lagoon](../../lagoon.js) carries a field of dots on independently moving waves. [Overtone](../../overtone.js) resamples a bank of vibrating strings on the audible clock. [SF12](../../docs/interface.md#sf12) develops its traces over time. Stop restores the opening frame.

| Work | Correspondence and changes |
| --- | --- |
| TapesB | Seven and eight vertices, folded 120-unit strips and clipped scratch lines. Fixed traversal, simpler grain and different folds. |
| Aestus Lagoon | Lagoon palette, 281.6-unit bands, smoothed crests and depth-dependent dots. Seeded spacing replaces cell relaxation. A rolling current, travelling wakes and spray respond to five voices. |
| Flight | Offset tiles and lines with the tiled log-polar transform. Approximate palette and nearest sampling. |
| Butterfly | Clipped Voronoi scales, diagonal growth, pupil waves and ridges. Simplified sites, gradients and colour field, without the shadow pass. |
| Rects Over | The [current adaptation](../../studies/rects-over/README.md) uses a later revision of Gȧrt. It recomputes the intersection polygons as each corner moves. This folder retains the source of the earlier preview. |
| Overtone | 45 strings with the original harmonic spacing, frame, leaf width, colours and disc at rest. Notes mix adjacent modes, chords change the spacing and the disc moves and refracts the pattern with the beat. |
| Fractions | Reduced fractions, mirrored circles, gap and stationary sun. Each part contracts a different size class. |
| SF11 A | 18 concentric ray sets with unshifted targets. Trigonometric colour field and approximate tangent wedges. |
| SF12 | The original step, magnetic bend, momentum loss, scattering, bubble spacing, strays and registration marks. A continuous beam replaces the fixed set of rays. Attacks choose collision sites in time, with occasional red families and fading tracks. Neutral pair decays are omitted. |

For updates, verify the reference hashes with `sha256sum -c SHA256SUMS` here. Compare at rest, after each attack and after Stop in the same browser. Update the pin, references, notice and browser code together so the previous revision can be restored.
