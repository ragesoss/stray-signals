# Entropy · Akshay Nair

[Original collection](https://ediblemonad.dev/creative-coding/entropy) · [Source revision 0b30f1d](https://git.ediblemonad.dev/art-playground-love/tree/art/entropy?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) · [MIT notice](LICENSE) · [SHA256SUMS](SHA256SUMS)

The reference files are the ten unmodified compute shaders and the Fennel driver for Echoes. They are excerpts from the artist’s LÖVE project. Run the upstream project for the original shader libraries and capture tools. The browser loads no external assets or code.

| File | Original | Main change in the Stray Signals adaptation |
| --- | --- | --- |
| p1.glsl | Accretion | Bend mirrored folds around a travelling axis. |
| p2.glsl | Stains | Cross two moving bands of ink and leave red flecks in the weave. |
| p3.glsl | Mitosis | Move the rows of dividing cells and soften the poles of the tangent. |
| p4.glsl | Halo | Tip the nested arches and shift their point of contact. |
| p5.glsl | Separation | Change the direction of the marks inside a breathing annulus. |
| p6.glsl | Butterfly | Open the paired wings and vary the intervening arcs. |
| p7.glsl | Bloom | Let harmony bring out different orders of petals. |
| p8.glsl | Friction | Slide a disc across three competing families of contours. |
| p9.glsl, p9.fnl | Echoes | Pack a new seeded group of circles whose radii change independently. |
| p10.glsl | Bubblegum | Let the two crossing oscillations drift out of phase. |

[entropy.js](../../entropy.js) evaluates the geometry on a grid, interpolates contour coordinates and samples seeded coloured ink at 960 × 720. The browser uses its own noise, line filtering, packing and grain. The colours, line density and small details differ from the high resolution originals. The time evolution, five voices, beat response, reduced motion and Cycle transitions are by Stray Signals.

The [WebGL 2 painter](../../entropy-gl.js) shares the score, seeded ink, circle packing and melody bends with Canvas. Its [fragment shaders](../../entropy-shaders.js) evaluate the ten adapted rules and combine the results at native resolution. Playback prefers WebGL 2 where available and falls back to Canvas. The original LÖVE compute shaders above remain the references for both painters. [Try the GPU version](http://127.0.0.1:8000/entropy.html?renderer=webgl2) or [compare the two](http://127.0.0.1:8000/docs/entropy-check.html).

The [silent keyboard](../../entropy.html) assigns triads or fifths to the prints. [chords.js](../../chords.js) uses shared pitch classes to weight their contour fields. This mapping and the changes to each print’s geometry in response to notes are Stray Signals additions.

Run `npm start` for the [silent player](http://127.0.0.1:8000/entropy.html). Run `npm test` and `npm run release` with Node 22 and Python 3 to check the adaptation and build the local library.
