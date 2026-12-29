# Systems · Akshay Nair

[Original collection](https://ediblemonad.dev/creative-coding/systems) · [Pinned source](https://git.ediblemonad.dev/art-playground-love/tree/art/walker?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) · [MIT notice](LICENSE)

Look at a pair of parallel strokes in *Theology*. The two other sides of the little rectangle between them are empty. Connect those sides instead and every corner still has the same number of neighbours. A note can change where a path goes without changing how much of the grid it visits.

## The ten prints

Nair's [walker.fnl](https://git.ediblemonad.dev/art-playground-love/tree/art/walker/walker.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) shuffles a grid, takes the first free point and tries its four neighbours in order. It marks each point visited. When the walk stops, the next path starts at the first free point left in the original shuffle. All ten prints on the gallery page use this walker, so the study includes them in gallery order. The repository also contains a Fibonacci experiment in p9 that the gallery omits.

| Print | Sketch | Lines | Grid | What to look for |
| --- | --- | ---: | --- | --- |
| Geomorphology | [p4](https://git.ediblemonad.dev/art-playground-love/tree/art/walker/p4.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 72 | 260 × 195 | Horizontal sun, sine horizon and two bands of water |
| Phytology | [p1](https://git.ediblemonad.dev/art-playground-love/tree/art/walker/p1.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 74 | 200 × 200 | Green increases as the square of distance along a path |
| Papyrology | [p10](https://git.ediblemonad.dev/art-playground-love/tree/art/walker/p10.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 63 | 144 × 108 | Prime columns and rows, excluding 2 and 3 |
| Urbanism | [p3](https://git.ediblemonad.dev/art-playground-love/tree/art/walker/p3.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 79 | 160 × 120 | Two discs carve a crescent above the skyline |
| Electronics | [p11](https://git.ediblemonad.dev/art-playground-love/tree/art/walker/p11.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 49 | 120 × 90 | A strip of upright contacts and a six-point colour threshold |
| Manufacturing | [p2](https://git.ediblemonad.dev/art-playground-love/tree/art/walker/p2.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 51 | 160 × 160 | Simplex noise steers the pipes, blue on every fifth path |
| Engineering | [p6](https://git.ediblemonad.dev/art-playground-love/tree/art/walker/p6.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 59 | 240 × 240 | Bundles of six fine lines |
| Epidemiology | [p8](https://git.ediblemonad.dev/art-playground-love/tree/art/walker/p8.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 44 | 160 × 120 | Fully random priorities and a dot on each departing square |
| Hematology | [p5](https://git.ediblemonad.dev/art-playground-love/tree/art/walker/p5.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 51 | 160 × 160 | Amplified noise can exhaust the allowed directions |
| Theology | [p7](https://git.ediblemonad.dev/art-playground-love/tree/art/walker/p7.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 49 | 80 × 80 | The same field as Phytology at a coarser scale |

The ten Fennel sketches total 591 lines. The shared walker adds 96 for 687 lines, counting comments and blanks. This count excludes the artist's general libraries. Dates refer to source commits. Nair added [p1–3](https://git.ediblemonad.dev/art-playground-love/commit/art/walker?id=8cedf9a352e944ab43f05f0674b220702e3bdc41) and [p4](https://git.ediblemonad.dev/art-playground-love/commit/art/walker?id=0a20def70606f0a3dac162e8ced0a57e1e48ff67) on 26 November 2026, then [p5–7](https://git.ediblemonad.dev/art-playground-love/commit/art/walker?id=76f507cb37750fdffe29e2df0434ccc98dad7e1d), [p8](https://git.ediblemonad.dev/art-playground-love/commit/art/walker?id=052d0c44e3e36a9d592a0466c689905d35f50144) and [p9–11](https://git.ediblemonad.dev/art-playground-love/commit/art/walker?id=c551ccb3f7bb4a0bb72c5b0f3841d37c1c327de8) on 27 November. The collection date marks the last of those additions.

## Playing the walks

Stray Signals added the switches. Bass sends a front from the bottom. A melody pitch selects paths by their starting column, repeating at the octave. Chords carry a change across the page and can hold a group of switches until the next chord. Plucks run along the paths, picking out bends. A drum starts a ring at the centre. Overlapping gestures can turn a pair that neither would have moved alone. In Epidemiology the two dots trade ink in place.

The beat and Drift set the speed of a slower current along the trails. Set Drift to zero to see a single gesture complete its journey in a rest. Try a chord in Theology and then a pluck. The new connections survive the pluck. Reduced motion holds the drawing in place with a small tint on attacks. The [shared score](../../patterns.js) handles automatic changes and manual pairs. In a transition the paper changes across a curved boundary. The two sets of strokes enter or leave according to their position in their own walks.

## Port and comparison

[walker.js](walker.js) follows Nair's one-based direction choices, including out-of-range ranks. It uses the seed-zero xorshift64* sequence and draws the kth remaining point using a tree of counts. [noise.js](noise.js) carries over the two gradient fields from [Flow](../../flow.js). [print.js](print.js) caches the pixels touched by each possible stroke. [index.js](index.js) colours them and exchanges the connections in time with the host.

Compare the opening frame with the gallery's 3840 × 2880 prints. The Canvas version starts with the completed walks at 1200 × 900. Floating-point thresholds, stroke ends and antialiasing can differ. Engineering and Theology approximate the six overlaid strokes with their outermost offsets and freeze the jitter. The port draws every pattern locally without fetching images, playing audio or running LÖVE.

Run `node studies/systems/index.test.js` in the project root for the grid, transition, signal, reset and reduced-motion checks.
