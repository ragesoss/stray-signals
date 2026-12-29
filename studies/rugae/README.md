# Rugae

Trace the white line in [Igor Spasić’s print](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/cell/rugae.png). It winds through every fold. Play a note to watch the line bend in two places as a pair of ripples travel away from the strike.

## Source and process

Spasić [committed Rugae on 15 June 2026](https://github.com/igr/gart/commit/5188fda9a4581463be9522f0e6c8a5484477888e). This adaptation follows [Gȧrt revision 5ce5e32](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/cell/src/rugae/Rugae.kt). The [Kotlin drawing](upstream/Rugae.kt) and [BSD 2-Clause licence](upstream/LICENSE) are unmodified. The source PNG stays upstream.

[The simulation](growth.js) starts with 50 points around (600, 624), seeded with 47. Each point follows the midpoint of its neighbours while pushing away points within 44 pixels that are more than two links away. Long edges split. Gȧrt’s simplex noise field favours some places over others for extra divisions. The ring grows to 12,000 points. The browser calculates each pair’s force once and uses the native square root. Small numerical differences change individual curls.

[The canvas drawing](index.js) records every fifth step and the final ring. The source runs 1,200 steps, making 241 contours. The browser runs 640 steps for 129 contours to shorten the wait for the first frame. That leaves more charcoal visible around the perimeter, fewer fine teal lines and a warmer centre. The first 91 contours keep their places on the original double pass through the cool85 palette. Later contours sample the remaining colours with wider strokes. The final ring takes a gold blur and a two-pixel ivory line. To compare the full growth, pass 1200 as the second argument of `print` in the painter. The colour and width calculations adapt to the longer run. The worker shows the growing contours while it prepares the print. Notes arriving during that time keep their original timestamps. With reduced motion the finished print appears in one step.

## Playing the drawing

- Zero cents starts above the centre. Each semitone turns clockwise by 30 degrees. Each octave moves 54 pixels out, up to four octaves in either direction. A note lands at the nearest point on the living edge. Unpitched hits step through the spokes by voice and accumulated clock beats. The clock alone leaves the print still.
- Two waves travel in opposite directions along the ring, measured by arc length. The stronger front advances with the ring for bass and pluck, against it for melody, chord and drum. Bass travels 540 pixels per second at normal speed. Pluck travels twice as fast. Strength shapes both light and displacement. Duration delays the release by up to eight seconds.
- The edge pushes along its local normal. Neighbouring folds yield within 60 pixels. The browser samples the cached pen strokes through this displacement field on each frame. Overlapping voices combine before sampling. Once the last ripple subsides, the original pixels return.
- Drift ranges from half speed to 1.25 times speed. Reduced motion fixes the geometry and lets light rise and fade at the strike.

## Checks

Run `node studies/rugae/index.test.js` at the repository root and `sha256sum --check SHA256SUMS` inside [upstream](upstream/). The [tests](index.test.js) cover growth, palette, travel, voice differences, drift, timing, reset and reduced motion. A muted headless Chromium check used OffscreenCanvas to compare the opening and the return to silence after five overlapping voices.
