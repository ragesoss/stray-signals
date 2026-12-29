# Rugae

Trace the white line in [Igor Spasić’s print](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/cell/rugae.png). It winds through every fold. Play a note to watch the line bend in two places as a pair of ripples travel away from the strike.

## Source and process

Spasić [committed Rugae on 15 June 2026](https://github.com/igr/gart/commit/5188fda9a4581463be9522f0e6c8a5484477888e). This adaptation follows [Gȧrt revision 5ce5e32](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/cell/src/rugae/Rugae.kt). The [Kotlin drawing](upstream/Rugae.kt) and [BSD 2-Clause licence](upstream/LICENSE) are unmodified. The source PNG stays upstream.

[The simulation](growth.js) starts with 50 points around (600, 624), seeded with 47. Each point follows the midpoint of its neighbours while pushing away points within 44 pixels that are more than two links away. Long edges split. Gȧrt’s simplex noise field favours some places over others for extra divisions. The ring grows to 12,000 points. The browser calculates each pair’s force once and uses the native square root. Small numerical differences change individual curls.

[The canvas drawing](index.js) records every fifth step and the final ring. The source runs 1,200 steps for 241 contours. The browser runs 640 steps for 129 contours. That leaves more charcoal visible around the perimeter, fewer fine teal lines and a warmer centre. The worker shows the growing contours while it prepares the scene. Notes arriving during that time keep their original timestamps. With reduced motion the finished print appears in one step.

The first 96 contours form the paper. By then the last edge has split, so a point can be followed through the rest of its history. The live drawing renders eight of these later contours from the bottom up. The lower pens join alternate vertices. The gold and ivory pens on the crest visit all 12,000. Each point remembers its two neighbours, the direction of growth and the nearest opposing fold within 44 pixels. The pressure calculation uses the original midpoint tension and an approximation to repulsion based on that contact. Frame time determines the forces, so a dropped frame leaves the shape at the correct age.

## Playing the drawing

In the [study room](http://127.0.0.1:8000/studies/?gart&study=Rugae), select **Manual only**. Try a soft Bass at C5, then a strong one at C2. Switch to Chords and play C, F, G, C. Listen with a host by sending the following pulses on the host clock.

```js
view.frame(0, [
  { name: 'chord', pitch: 0, amount: 0.8, duration: 2 },
  { name: 'bass', pitch: -1600, amount: 1, duration: 0.35 },
])
view.frame(0.08)
```

Keep calling `frame` between notes. Send each note once. Zero cents is the host’s reference pitch.

- Bass sends a pressure wave **across** the folds from beneath the point where its pitch touches the white line. The disturbance takes 157 ms to climb from the deep contour to its descendants on the surface. Depth increases as pitch falls from +1000 to −1400 cents. Strength and depth together determine the reach. A soft or high attack stays local. At the lowest, strongest end the crest travels through the whole sheet at 1,410 pixels per second. Each fold moves out, falls into the trough and settles as the wave passes. A long note sustains the travelling ripples after the kick.
- A chord root sets a colour by pitch class. Send its duration for a sustained colour. Strength governs the angle through which the ink turns around the neutral axis, preserving the white edge. The transition takes 320 ms. When several pitches arrive at the same instant their directions on the colour wheel combine, weighted by strength. If they cancel, the lowest pitch class sets the colour. A later chord takes over from the current hue. After release, the print returns to the original palette.
- Zero cents starts above the centre. Each semitone turns clockwise by 30 degrees. Each octave moves 54 pixels out, up to four octaves in either direction. A note lands at the nearest point on the living edge. Unpitched hits step through the spokes by voice and accumulated clock beats. The clock alone leaves the print still.
- Two waves travel in opposite directions along the ring, measured by arc length. The stronger front advances with the ring for bass and pluck, against it for melody, chord and drum. Bass travels 540 pixels per second at normal speed. Pluck travels twice as fast. Strength shapes both light and displacement. Duration delays the release by up to eight seconds.
- The edge pushes along its local normal. Neighbouring folds yield within 60 pixels. Overlapping voices combine at the vertices before the pens draw the folds. Once the last ripple subsides, the original pixels return.
- Drift ranges from half speed to 1.25 times speed. Reduced motion fixes the geometry and lets light rise and fade at the strike. The palette turns through a smaller angle.

## Checks

Run `node studies/rugae/index.test.js` at the repository root and `sha256sum --check SHA256SUMS` inside [upstream](upstream/). The [tests](index.test.js) cover growth, palette, travel, voice differences, drift, timing, reset and reduced motion. A muted headless Chromium check used OffscreenCanvas to compare the opening and the return to silence after five overlapping voices.
