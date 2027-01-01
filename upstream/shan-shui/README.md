# {Shan, Shui}*

[Original by Lingdong Huang](https://lingdong-.github.io/shan-shui-inf/) · [Source at 9f754d2](https://github.com/LingDong-/shan-shui-inf/blob/9f754d2b2e73495db7883d4d4055a7b0903b0454/index.html) · [MIT](LICENSE)

[landscape.js](landscape.js) is a module adaptation of the drawing scripts in the artist’s 2018 page. The SHA-256 of the source index.html is `858792db2659e7d4c6604606d4ff2175f137f07061f8af51644f06ab0788215f`.

- We kept the random generator, geometry, subjects, planner and chunk loader. Each instance has a private Math object, so seeding a drawing leaves the music player’s random stream alone. The seed is a string, as it is in a URL.
- [field.js](../../redsky/field.js) implements the four-octave [Processing / p5.js noise method](https://p5js.org/reference/p5/noise/) independently. It preserves the order of the random draws. We compared 167,109 path records for seeds 2018, 61 and 221 against the original noise routine and found no differences.
- We replaced the page UI, query parser and view controls with a module boundary. We declared the scratch variables that were previously global, removed console logging and omitted one duplicate, overwritten colour property. The planning table is a sparse object so old entries can be dropped.
- The SVG polyline and building inscription serializers call the player’s path and label recorders. Huang’s routines still concatenate the references in drawing order. The [rasteriser](../../redsky/landscape.js) replays the paths with Canvas 2D. Small differences from an SVG screenshot include curve-edge antialiasing, text rasterisation, paper sampling and rounding.
- The artist first loads a 3000 by 800 view, then draws a mirrored paper tile. We take those same steps, including the random draws for the paper, before asking for any more terrain. The player moves to the right and retires old paths. It generates beyond the incoming edge to allow for objects extending back into view.

The layer identifications, timing of emerging marks, colours and oil contacts belong to Stray Signals. The [scroll renderer](../../redsky/river.js) keeps the paper, ink and oil together as the landscape advances.
