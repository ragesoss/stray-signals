# Fractals · Akshay Nair

[Original gallery](https://ediblemonad.dev/creative-coding/fractals) · [Source at 0b30f1d](https://git.ediblemonad.dev/art-playground-love/tree/art/fractal?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) · [MIT notice](LICENSE)

Watch the small dark circle at the foot of *Candle flame*. It grows into the huge blue disc in *Ornaments*. As the disc recedes in *Scars*, copies of the same circle gather around a pinhole.

These three prints of the eight in the gallery share an orbit. Starting at zero, Nair repeats `z ← z² + c` and measures the distance between successive values. Each colour records how many steps it took for that distance to exceed 100. The other prints use trigonometric functions or different powers. Staying with the quadratic lets us follow one bud through the entire performance.

## Original code

Each linked shader and its Fennel driver come from Akshay Nair’s LÖVE project. Counts include blank lines and comments. The dates link to the code revisions in the [directory history](https://git.ediblemonad.dev/art-playground-love/log/art/fractal?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f). The gallery gives no individual publication dates.

| Print | GLSL lines | Fennel lines | Code revision |
| --- | --- | --- | --- |
| [Candle flame](https://ediblemonad.dev/cc/fractals/fractal.p1.webp) | [78](https://git.ediblemonad.dev/art-playground-love/tree/art/fractal/p1.glsl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [36](https://git.ediblemonad.dev/art-playground-love/tree/art/fractal/p1.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [2026-11-28](https://git.ediblemonad.dev/art-playground-love/commit/art/fractal?id=da907d5bf58dd8a98f1fd1f5b1fe8a2bf87d75a1) |
| [Ornaments](https://ediblemonad.dev/cc/fractals/fractal.p3.webp) | [73](https://git.ediblemonad.dev/art-playground-love/tree/art/fractal/p3.glsl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [36](https://git.ediblemonad.dev/art-playground-love/tree/art/fractal/p3.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [2026-11-28](https://git.ediblemonad.dev/art-playground-love/commit/art/fractal?id=1eaa18ffeca4b23963e956487dbba6ffad48f193) |
| [Scars](https://ediblemonad.dev/cc/fractals/fractal.p4.webp) | [79](https://git.ediblemonad.dev/art-playground-love/tree/art/fractal/p4.glsl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [36](https://git.ediblemonad.dev/art-playground-love/tree/art/fractal/p4.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) | [2026-11-28](https://git.ediblemonad.dev/art-playground-love/commit/art/fractal?id=6493d97083a16bdafe7af5888d6c994b70550947) |

The totals of 230 GLSL and 108 Fennel lines exclude shared libraries such as [complex.glsl](https://git.ediblemonad.dev/art-playground-love/tree/lib/shaders/complex.glsl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f). This folder includes [the upstream licence](https://git.ediblemonad.dev/art-playground-love/tree/LICENSE?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f). The browser needs no external assets. The prints are linked for comparison.

## Playing the adaptation

Stray Signals translated the three coordinate maps, orbit test and colour bands to JavaScript. [index.js](index.js) writes each map as `c = B + A/(point − P)`. The join of the disc and the heart at `c = −¾` stays in view as we change the angle, magnification and pole. In *Scars* a shrinking grid folds the plane into copies. Between prints these parameters and the colour of each iteration change together.

Bass stretches a band of the parameter plane, so that the same note can move many small branches at once. Drums send shorter waves through them. Melody bends the view according to pitch. Chords leave the lens at a new angle. Plucks follow the bands from short orbits to long ones. Clock ticks set the pace of the drift. At rest the waves die away and the last harmony remains. Reduced motion holds the view and gives the escape bands a slight change in colour.

Use the [shared pattern controls](../../patterns.js) to hold a print, pass a list or set a pair and its mix. The automatic rotation waits for notes. Set `values.drift` to zero to see the original views before the first note.

[orbit.js](orbit.js) calculates the upper half of the parameter plane once and uses reflection for the other half. The shaders divide the count by 600 and give everything beyond 540 the interior colour. We stop there, and store identical exterior colours from 120 through 540 together. Additional samples resolve the two narrow tips. The 720 × 720 canvas filters groups of orbits at the local magnification. Compared with the 3840 × 3840 prints and their 4 × 4 sampling, fine branches soften and some very small satellites merge near the pole.

[WebGL 2 playback](gl.js) shares the projection, travelling disturbances and changing inks. It evaluates four orbits per display pixel directly, so a larger view can resolve smaller branches. The Canvas fallback retains the precomputed parameter plane. Expect small changes at the finest edges.

No build step is needed. Run `node studies/fractals/index.test.js` from the repository root with Node 22. The tests check the orbit against the original loop, exact pair endpoints, the five voices, tempo, rests, batched frames, reset and reduced motion. We compared the three quiet views with the linked prints and checked active frames in muted Chromium on a phone-sized viewport. We also rendered a quiet frame in an OffscreenCanvas worker.
