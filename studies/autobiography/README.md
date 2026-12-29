# Autobiography

Find the four flecks of gold in a row just above and to the right of the red heart of [Igor Spasić’s print](https://github.com/igr/gart/blob/main/arts/igor/autobiography.png). On 25 January 2022, one commit started four projects in Gȧrt. Play a low C on the bass and watch that January swell under the other years.

## Reading the cut

Each ring is one year, read clockwise from New Year’s Day at twelve o’clock. All five use the local time in Belgrade. The width follows the amount of code added and removed. Frequent commits darken and roughen the wash. Each week with a commit contributes a fine line of grain.

| Year | Commits | Active weeks | Gold flecks | Voice |
| --- | ---: | ---: | ---: | --- |
| 2022 | 29 | 7 | 9 | Bass |
| 2023 | 53 | 5 | 6 | Chords |
| 2024 | 162 | 26 | 13 | Drums |
| 2025 | 293 | 45 | 17 | Melody |
| 2026 | 399 | 45 | 8 | Plucks |

Each commit makes a nick at the angle of its date. The nick turns orange when the net loss is large enough. The exact test is `(deleted − added) / (added + deleted + 1) > 0.1`. A new arts folder’s first Kotlin file earns a fleck of gold in place of the nick. Grain bends around the gold. Find the 2023 August cluster below the heart on the left. The first fleck in it is Pale Circles.

## Playing the rings

Each voice starts a swell on its own ring. The bass reaches out from the heart, chords open a broad arc and drums rise sharply in the middle year. Look for a gold streak in the melody and a quick pale glint at the rim for plucks. Each swell pushes the younger rings out a little less than the previous one. The flecks and cuts move with their year, catching the light as the crest passes.

C at zero cents strikes the middle of January. Each semitone moves ahead one calendar month. A pitch halfway between C and C sharp lands on 1 February. Drums get the extra day of February 2024. The same pitch class an octave up starts in the same month and travels faster. Unpitched attacks follow the gold in each year in order.

Strength controls pressure and light. Duration holds the crest for up to eight seconds at normal speed. Drift ranges from half speed to 1.25 times speed. Reduced motion leaves every boundary and mark in place, fading the colour at the starting date. Clock pulses leave the drawing alone. Playback uses the host’s seconds and each note’s timestamp, including when several frames arrive together.

## Source and adaptation

Spasić [committed the print on 14 December 2026](https://github.com/igr/gart/commit/cbb365248e3ef5ae4c19046882873059ec42fc62). The history ends on 11 December at `d9c492437d0321133b1f43f75c457a7e4d1d9e81`. The unmodified files here come from Gȧrt revision `5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5` under its [BSD 2-Clause licence](upstream/LICENSE).

| Credit | Work |
| --- | --- |
| Igor Spasić | [Autobiography.kt](upstream/Autobiography.kt), [History.kt](upstream/History.kt) and [history.tsv](upstream/history.tsv) |
| Gȧrt | [Noise functions](https://github.com/igr/gart/tree/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/gart/src/main/kotlin/dev/oblac/gart/noise), including simplex noise after Stefan Gustavson, [math helpers](https://github.com/igr/gart/tree/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/gart/src/main/kotlin/dev/oblac/gart/math) and [paper colours](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/gart/src/main/kotlin/dev/oblac/gart/color/BwColors.kt) |
| Stray Signals | [History packing](generate.py), [growth](growth.js), [noise](noise.js), [mineral](mineral.js), [movement](movement.js), [Canvas renderer](index.js) and [tests](index.test.js) |

The browser grows the same five rings from the 936 rows, keeping the original seed, 53 project births, palette, offset and vertical stretch. The [reference image](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/igor/autobiography.png) stays upstream. For playback the renderer samples 2,048 angles instead of 16,384 and softens crowded lines at 1,024 pixels square. The original renders nine samples per pixel at 1,200 pixels. Individual fibres, paper grain and the edges of the cuts differ.

On first use the renderer computes the pigment and grain once. Each frame solves the new boundaries along each ray, samples the grain at its fractional depth between those boundaries and redraws the bright cuts. Every frame starts from the same material so repeated playing preserves the fine detail.

## Checks

From the repository root, run `node studies/autobiography/index.test.js`. To regenerate [history.js](history.js), run `python3 studies/autobiography/generate.py`. Inside [upstream](upstream/) run `sha256sum --check SHA256SUMS`. The renderer needs no build step or external data. Checked with Node 22.22.2 and muted headless Chromium using OffscreenCanvas, five simultaneous voices and a pixel comparison after reset.
