# Orb2

In [Igor Spasić’s print](https://github.com/igr/gart/blob/main/arts/flowforce/orb2.png), follow a strip of pearl until the curls close over it. Play a note in the [study room](http://127.0.0.1:8000/studies/?gart&study=Orb2) and watch the tips move before the next seam catches up.

## Where to look

Zero cents starts above the centre. Each 100 cents turns the starting point 30 degrees clockwise. An octave takes the wave back to the same angle and a little farther out. A pitch between semitones sets off a wave between them. When pitch is absent, each voice steps around the disc in fifths.

| Voice | Motion | Dye |
| --- | --- | --- |
| Bass | A broad swell spreads out and draws back | Brown |
| Melody | A curl rolls clockwise | Red |
| Chord | The strands twist around the note | Gold |
| Pluck | A tight curl turns against the melody | Teal |
| Drum | A short ripple races outwards | Orange |

A stronger attack bends the flow further. The release follows the supplied duration, up to eight seconds. Where waves meet, their motions add and their dyes mix. Drift scales time from half speed to 1.25 times speed. Clock ticks alone leave the disc still. Reduced motion keeps the pigment response in place and holds every grain still.

## From the print to a performance

Spasić [committed the image on 19 April 2026](https://github.com/igr/gart/commit/d3c395b35c5765cec04e9e3875e45708257cfd2f). This study uses Gȧrt revision `5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5`. The [original Kotlin](upstream/Orb2.kt) and [BSD 2-Clause licence](upstream/LICENSE) are unmodified. The [reference image](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/flowforce/orb2.png) stays upstream.

[Orb2.kt](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/flowforce/src/flowforce/Orb2.kt) follows 40,000 points for 200 frames. Five sine and cosine terms give each point a heading clockwise from north. A sixth wave sets the speed. Two independent draws of the horizontal coordinate choose the ink and the starting point. The five colours of Gȧrt’s cool85 palette repeat in reverse. Each step adds a translucent dot of radius two.

The [Canvas adaptation](index.js) uses the same field, palette and 1024-pixel square. A 15-pixel charcoal stroke casts a soft shadow along the edge of the 400-pixel-radius pearl disc. Individual marks differ from the print. For live drawing, the browser seeds 18,700 trajectories with 20260419, samples the field every four pixels and interpolates between those samples. It traces 55 longer steps and keeps another eight in reserve. A backwards pass skips grains already covered by two nearby layers. Each remaining grain deposits more pigment to compensate for the wider spacing.

[WebGL 2 playback](gl.js) keeps the same paths and their drawing order on the GPU. Only two small maps of motion and pigment change with the music. The brush evaluates grain coverage at the display resolution. Canvas uses its original 1024-pixel square.

Notes steer the strands and advance or reverse individual grains along their own trajectories. Every frame samples the travel and bend at the host time. The brush uses sixteen subpixel positions per axis to keep fine movements visible. The opening returns when the last wave dies away.

## Checks

Run `node studies/orb2/index.test.js` at the repository root and `sha256sum --check SHA256SUMS` in [upstream](upstream/). The [tests](index.test.js) cover the field, propagation, overlapping notes, timing, reduced motion and rendered pixels. Also checked in muted headless Chromium with a 2D OffscreenCanvas, including an exact pixel comparison after rest and reset.
