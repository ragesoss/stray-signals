# Awaking

Follow a thread outwards in [Igor Spasić’s print](https://github.com/igr/gart/blob/main/arts/circledots/awaking.png). It curls and doubles back around the centre, runs straight for a long stretch, then ties itself into the fine white rim. Try a single pluck and watch the rim fold into nine points.

## Source

Spasić [committed the print on 5 November 2025](https://github.com/igr/gart/commit/bcc954430b49e12d2752d23ac033fac5d6da6d63). The adaptation uses Gȧrt revision `5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5`. The [Kotlin source](upstream/awaking.kt) and [BSD 2-Clause licence](upstream/LICENSE) are unmodified. The [reference image](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/circledots/awaking.png) stays upstream.

| Credit | Work |
| --- | --- |
| Igor Spasić | [awaking.kt](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/circledots/src/circledots/awaking/awaking.kt), [easing](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/gart/src/main/kotlin/dev/oblac/gart/gfx/ease.kt) and [cardinal splines](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/gart/src/main/kotlin/dev/oblac/gart/smooth/cardinalSpline.kt) |
| Stray Signals | [Canvas adaptation and musical response](index.js) · [tests](index.test.js) |

## From the print to a performance

A hexagon of radius 800 extends beyond the edges of a 1024-pixel square. The first vertex sits at 15 radians. Spasić samples 200 positions around the perimeter and places 80 knots along each ray from the centre. Halfway along, Gȧrt’s `CubicInOut` jumps from half to three quarters of the radius, backs up a little, then continues to the vertex. That gap between knots makes the straight part of each thread.

Each knot wanders by up to 20 pixels on each axis. A cardinal spline joins the knots at tension 0.1, with 50 steps between knots. The program then takes 500 evenly spaced samples by distance. The ink changes every 16 strokes, cycling through the nine greys of `cool37`. Strokes 100 to 200 get a second, translucent pass ten pixels wide. After 200 two-pixel strokes the pen drops to one pixel and finally to a fading hairline.

The browser fixes the random offsets with seed 20251105. It draws the 99,800 segments directly into Canvas image data, blending fractional pixel coverage at the edges. The one-pixel brush also serves as the hairline. Individual curls and the edges of the broad wash differ from Skia’s rendering.

- Bass opens the drawing broadly. A drum sends a faster, shorter wave. A melody lifts two opposing arms, a chord six and a pluck nine. The central tangle opens first, followed by the outer spray.
- Every attack sends a bright front down the splines. Each thread has its own travel time and sideways motion. A second note can ignite the middle while the first still dances along the rim. Every eighth distance sample carries a travelling bend and a finer kink. The pen interpolates between them, adding the bends where two gestures meet.
- Pitch aims the arms continuously around the centre, one turn per 1200 cents. Higher notes turn faster. An unpitched attack starts at zero cents. Strength controls extension. Duration delays release by up to eight seconds at default speed.
- Drift ranges from half speed to 1.25 times speed. After release, only a pale point remains. Clock pulses leave it alone. Reduced motion holds the geometry of the full print still and fades the ink.

## Checks

The entry point is [index.js](index.js) and needs no build. Run `node studies/awaking/index.test.js` at the repository root and `sha256sum --check SHA256SUMS` inside [upstream](upstream/). Checked with Node 22.22.2 and muted headless Chromium. The browser check compared the full reduced-motion drawing with the print, exercised the five voices alone and together, and verified that the opening pixels returned after release.
