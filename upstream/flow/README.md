# Flow · Akshay Nair

[Original collection](https://ediblemonad.dev/creative-coding/flow) · [Source revision 0b30f1d](https://git.ediblemonad.dev/art-playground-love/tree/art/flow?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) · [MIT notice](LICENSE) · [SHA256SUMS](SHA256SUMS)

These eleven unmodified Fennel files come from Akshay Nair’s LÖVE project. `flow.fnl`, `flow-config.fnl` and `flow-field.fnl` define the common particle system. Use the upstream repository to run the original sketches. The four OpenRNDR works on the same gallery page belong to a different project and are outside this adaptation.

| Source | Pattern | Rule retained in [flow.js](../../flow.js) |
| --- | --- | --- |
| p3.fnl | Turbulence | Blend two tangential currents using distances to three centres. |
| p4.fnl | Journey | Follow a broad simplex field with four widths and stop a stroke when it approaches an earlier one. |
| p5.fnl | Prominence | Sample the offset simplex field at higher force and double the speed limit. Alternate gold and red. |
| p6.fnl | Spill | Perturb the angle towards the centre with a second angle and high-frequency noise. |
| p7.fnl | Spiral | Launch on an Archimedean spiral. Turn inwards with Perlin noise and mark the origins. |
| p8.fnl | Windblown | Separate the sun’s tangents, the moving air and the water. Space the ribbons as in Journey. |
| p9.fnl | Echoes | Displace a fan of hairs along each tangent with a quadratic spacing rule. |
| flora.fnl | Flōra | Mirror the petal field above a second field of vines. Give sepals, stem and petals their own launch regions. |

The adaptation keeps the 192 × 108 grid and works in the original 3840 × 2160 coordinates. It uses deterministic browser seeds, 2D gradient noise, interpolation between cells and grouped integration steps. It draws 48 segments per strand at 1152 × 648. Trail counts, colours and line coverage are tuned for that resolution. Prominence uses wider filaments in place of the six random strokes per segment. Echoes samples ten of the fifty offsets. Flōra’s vines end at the sheet edge. The ribbon spacing pass uses a grid and preserves each endpoint’s collision lengths through a morph.

The [WebGL 2 renderer](../../flow-gl.js) uses the same launch data, blended fields and collision limits. Its [shaders](../../flow-shaders.js) integrate the 48 segments per strand and sample each stroke along its major axis. [Compare the two brushes](../../docs/flow-check.html) across all eight prints and their blends.

Stray Signals added moving ink, note-driven particles, a shared current that bends groups of trails, and transitions that interpolate forces and launch points before integration. [Try the silent rotation](http://127.0.0.1:8000/?demo=mc#study=Flow) or [steer a pair](http://127.0.0.1:8000/example.html?study=Flow&blend).
