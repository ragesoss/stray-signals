# Reflections · Akshay Nair

[Circles gallery](https://ediblemonad.dev/creative-coding/circles) · [Source revision 0b30f1d](https://git.ediblemonad.dev/art-playground-love/tree/art/circles/p6.fnl?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f) · [MIT notice](LICENSE) · [SHA256SUMS](SHA256SUMS)

`p6.fnl` is the unmodified LÖVE sketch. The [Canvas adaptation](../../reflections.js) keeps the half-circle fan of 2,000 rays, the 0.46 radius, the wall-normal reflection rule and the exponential fade over six bounces.

The original source sits on the right rim. Stray Signals moves it in response to time and five musical voices. For a source inside the mirror the first intersection uses the positive root of the line-circle equation. Each later segment starts on the wall as in the original. Accumulating light before quantizing to the screen keeps faint reflected curves visible at the smaller resolution.

A pluck sends light through a narrow range of angles set by pitch. A drum sends it across the fan. Each wave keeps its launch position and direction as the source moves. The renderer advances the light by distance along each path. The first two segments use full resolution. Later reflections and the travelling waves use a half-size buffer, and the waves sample every other ray.

[Try the silent study](http://127.0.0.1:8000/?demo=mc#study=Reflections). Set Drift to zero before playing to hold the original source in place between gestures.
