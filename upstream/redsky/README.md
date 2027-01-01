# {Shan, Shui}* and Red Sky

[Play The painted scroll](https://ragesoss.github.io/stray-signals/#study=The+painted+scroll) · [Programme notes](../../collection/red-sky.md) · [Lingdong Huang’s scroll](https://lingdong-.github.io/shan-shui-inf/?seed=2018) · [Adam Hyland’s paintings](https://protonk.github.io/redsky/)

## The painted scroll in Stray Signals

Run `npm start` from the project root and open [The painted scroll](http://127.0.0.1:8000/audio.html#study=The+painted+scroll) with your own audio or [the silent gallery](http://127.0.0.1:8000/#study=The+painted+scroll) with the built-in signals. The [browser API](../../release/README.md#the-painted-scroll) mounts the same drawing. Each host supplies the clock and the musical pulses. The [adapter](../../redsky/mount.js) assigns each change of palette to its place on the paper before the workers draw. The landscape, oil and 105 palettes are local.

## Drawing and paint

The [generator](../shan-shui/README.md) takes a numeric seed. The same seed gives the same landscape as the music changes. The scroll opens at horizontal offsets of 845, 365 and 172 pixels for seeds 2018, 61 and 221 respectively. Other seeds start at zero.

The [drawing worker](../../redsky/landscape.js) builds overlapping strips 320 pixels wide. The same paths yield an ink image, a layer map and a timing map for the contours and finer marks. Each strip includes the first 30 columns of blank paper for the next one. The bare paper enters at the right of the 960 × 420 view. The marks appear as that paper moves left.

The [brush](../../redsky/strokes.js) alternates downstrokes and upstrokes. A pass takes 52 pixels of travel, about 1.6 seconds at the usual pace. Each bristle has its own reach and load. The [paint worker](../../redsky/river.js) schedules contact every quarter pixel and keeps the left 640 columns in one circular Red Sky oil film. New palettes overlap for 32 pixels of travel. Red Sky mixes the two eight-pigment recipes before contact.

Melody notes start smaller, tapered strokes. Each site remembers its section’s colours. A bass note sweeps across a recent melody stroke or the edge of the wash, picking up paint that is still mobile. The light on fresh oil lasts about a fifth of a second. Set paint stays with its paper. Sites that leave the view are recycled and the departed pigment is accounted for separately.

The [display](../../redsky/display.js) follows the host clock between finished paintings. Each painting includes twelve extra columns of blank paper at the right edge. The display samples that painting at a fractional offset on each refresh. It always uses the last complete painting as the source, so fine marks stay sharp.

In playback mode several workers can paint horizontal bands. Every brush lifts at the end of a row. Each band uses its own rows of the original paper texture and follows the same sequence of random draws for strokes. The display waits for all bands before showing new paint. Oil binds during rests without changing colour, so the renderer evaluates Red Sky’s drying rule at the next brush contact or film inspection.

## What the music controls

The [listener](../../redsky/current.js) follows Far afield in two ways.

- **By phrase** uses its [whole-band listener](../../walk/listen.js) with a span of 1.5. The first change needs 42 units of attack strength. Later phrases require 21 and at least 4.5 seconds. Melody attacks count one and a half times. The lead’s relation to the bass, the spacing of attacks and the plucks and drums turn the listener’s direction. Three sectors of that direction choose among the other three palettes. A rest cannot start a change.
- **By chord** assigns the four palettes in order of first appearance. A known chord brings back its colour. For an audio file we have the strongest pitch class of each persistent change in harmonic profile. We give those colours at least 2.5 seconds each. This is an approximation of harmony.
- **Hold color** keeps the selected palette on the incoming brush. Both listeners keep following the performance. Switching back to either resumes its present choice.

## Sources and checks

The five modules under [site/lib](site/lib/) and the [MIT notice](LICENSE) are unchanged from [Red Sky at 1efeb9f](https://github.com/Protonk/redsky/tree/1efeb9fb424dbafb30f9ac2f6fbf5c54f2197cf6). The [palette notes](../palettes/README.md) identify the three collections and the prints.

Run `sha256sum -c scroll-SHA256SUMS` from the upstream directory to check the included source files and notices. Run `npm run test:redsky` from the project root for the landscape, listening, timing, pigment balance, palette transitions, replay, reduced motion and worker tests.
