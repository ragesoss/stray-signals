# Constraints · Akshay Nair

[Original prints and process recordings](https://ediblemonad.dev/creative-coding/constraints) · [Pinned source](https://git.ediblemonad.dev/art-playground-love/tree/art/constraints?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) · [MIT notice](upstream/LICENSE) · [Checksums](upstream/SHA256SUMS)

Watch the top edge of p2. Each pen that reaches it starts the next arc with exactly the same heading. In p4 the pens still agree at the wall, then immediately scatter. All eight prints use the same branching walk. Keeping the whole series lets a player change the turning rule while a line is still growing.

## Source

The [file history](https://git.ediblemonad.dev/art-playground-love/log/art/constraints?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) dates the sketches and a recording fix to **12 November 2026**. This is a code date. The gallery gives no publication date for the prints.

The nine unmodified files under [upstream](upstream) total 314 lines of Fennel, including blank lines. Each pattern credit counts its own file. The collection counts the common walker once. The [Canvas adaptation](index.js) adds the five voices and a continuous cycle. The API measures its JavaScript separately from the tests. Stray Signals contributions use [BSD-2-Clause](../../LICENSE). No gallery images or recordings are included.

| File | Fennel lines | Rule |
| --- | ---: | --- |
| [constraints.fnl](https://git.ediblemonad.dev/art-playground-love/tree/art/constraints/constraints.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 116 | Start at −60°. Turn clockwise along each wall. Give each successful step a 4% chance to fork. |
| [p1](https://git.ediblemonad.dev/art-playground-love/tree/art/constraints/p1.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 21 | Sample simplex noise at 50 times the position and take short steps. |
| [p2](https://git.ediblemonad.dev/art-playground-love/tree/art/constraints/p2.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 19 | Turn by 0.06 radians. |
| [p3](https://git.ediblemonad.dev/art-playground-love/tree/art/constraints/p3.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 21 | Sample Perlin noise at 50 times the position. |
| [p4](https://git.ediblemonad.dev/art-playground-love/tree/art/constraints/p4.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 23 | Draw a new angle uniformly from −0.5 to 0.5 radians. |
| [p5](https://git.ediblemonad.dev/art-playground-love/tree/art/constraints/p5.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 23 | Sample simplex noise at 10 times the position. |
| [p6](https://git.ediblemonad.dev/art-playground-love/tree/art/constraints/p6.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 30 | Choose zero, one or two quarter turns in either direction. |
| [p7](https://git.ediblemonad.dev/art-playground-love/tree/art/constraints/p7.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 28 | Use the same five choices with a unit of 0.3 radians. |
| [p8](https://git.ediblemonad.dev/art-playground-love/tree/art/constraints/p8.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | 33 | Start near the top. Turn by ±60° with a little jitter, changing sign at the centre. |

The [noise helper](https://git.ediblemonad.dev/art-playground-love/tree/lib/utils/noise.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) tests whether the random draw is **at least** 0.96. The [colour helper](https://git.ediblemonad.dev/art-playground-love/tree/lib/utils/draw.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) raises channels to 2.2, including alpha if supplied. These library files are outside the sketch count.

## What changed

The Canvas port retains the half-width square, step lengths, proposed heading at a fork, wall order, colours and periodic heavy pens. The original LÖVE sketches stop at 206–266 steps for a 3840 × 3840 print. For continuous play we grow a base of about 1,850 branches once per pattern on a 1152 × 1152 sheet. It holds the middle of each long path. Early forks supply starting points for about 220 moving pens. Those paths taper in five-segment groups and fade as their successors take over. Line widths, seeded random draws, and the two noise functions from [Flow](../../flow.js) approximate the print at browser scale.

Bass sends parallel shoots in from a wall. Melody chooses a live parent and heading by pitch class. Plucks spread short fans. Chords tilt the reflection axis for subsequent forks. Drums turn selected pens and their new branches in opposite directions. These strokes have extra contrast and can leave descendants. Clock ticks set the growth rate alongside drift. A rest lets the last shoots finish and leaves the idle walk running.

Pin a pattern, supply an ordered list, or mix two. A chord after ten seconds or another attack after fourteen can start a transition. For 84 growth steps the two turning rules and step lengths interpolate before each wall test. Existing paths keep their vertices while the older ink layers crossfade. Reduced motion holds the geometry, disables automatic changes and lets notes deepen the ink slightly.

Run `node studies/constraints/index.test.js` from the repository root for geometry, timing, signal and credit checks. Compare the opening frames with the linked gallery, then try a single bass attack, a busy passage and a long rest.
