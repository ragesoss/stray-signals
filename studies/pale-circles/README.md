# Pale Circles

Look at the small end of one stack in [Igor Spasić’s print](https://github.com/igr/gart/blob/main/arts/palecircles/palecircles.png). The centres wander far enough that the last circle can peek out from the side of the one behind it. Play that stack and watch the turn pass out to its rim.

## Source

Spasić [committed the print on 15 August 2023](https://github.com/igr/gart/commit/5c3ab78491eea89c7580b723bf2a78b2c9a2c50e). The adaptation uses Gȧrt revision `5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5`. Both Kotlin files and the [BSD 2-Clause licence](upstream/LICENSE) are unmodified. The [reference image](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/palecircles/palecircles.png) stays upstream.

| Credit | Work |
| --- | --- |
| Igor Spasić | [PaleCircles.kt](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/palecircles/src/palecircles/PaleCircles.kt) · [matrix and drawing order](upstream/PaleCircles.kt) |
| Igor Spasić | [CircleSet.kt](https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/palecircles/src/palecircles/CircleSet.kt) · [geometry and palette](upstream/CircleSet.kt) |
| Stray Signals | [Canvas adaptation and musical response](index.js) · [tests](index.test.js) |

## From the print to a performance

Follow the melody in vermilion. Bass leaves indigo, chords violet, plucked notes teal and drums amber. When two voices share a pitch, their motions combine. The melody gets a final wash of its own so you can follow it through a chord. The colour fades ahead of the motion.

In the [study room](http://127.0.0.1:8000/studies/?gart&study=Pale+Circles), hover to read a pitch, then tap or drag to play it. C4 sits in row six, column six. The next C up is directly above. At the boundary from B to C the change of octave takes one row off the usual five-row stagger.

Kotlin integer division makes 66-pixel cells in an 800-pixel square. Each stack begins with a radius of six. Sixteen steps of two pixels left and two down take the centre to the large end, with independent offsets from −5 to +4 on both axes. The discs go down largest first, at one third opacity, each edged with half a pixel of black. The second pass lays alternate columns over the first. A 50-pixel stroke centred on the boundary leaves 25 pixels of charcoal on the page.

The original randomises placement and colour, then lets each radius wander by up to four pixels. The browser uses a fixed draw seeded with 20230815 and holds it still between phrases. Compare the layering, scatter and colours with the print. Individual marks differ. [WebGL 2 playback](gl.js) draws the 2,448 rings in two passes at display resolution. Resting and moving outlines use the same edge calculation. On Canvas with OffscreenCanvas support, each resting stack is cached separately at the moving pen’s scale and subpixel position.

- Each of 144 semitones from −7200 to +7100 cents has its own stack. Zero sits in the sixth column and sixth row. Pitch class advances to the right with successive classes staggered by five rows. An octave climbs one row, wrapping at the top. Pitches round to the nearest semitone and registers outside the range fold to the nearest available octave. Unpitched attacks step 37 cells at a time within each voice.
- `pitchAt(x, y)` returns cents at a fixed cell using fractions of the whole sheet. It returns `undefined` over the border or outside the sheet. Try playing adjacent cells in the same column.
- Notes replace the random walk with a turning wave. A strong attack reaches farther. Held notes delay the release. Bass and pluck turn one way, melody, chord and drum the other. Bass takes 390 ms to reach the outside at default speed. A drum takes 120 ms. Simultaneous voices mix their inks and motions.
- The four neighbours sharing a side respond 110 ms later at 11% of the strength, carrying just a hint of the colour. The response stops there. Drift scales the whole motion from half speed to 1.25 times speed. Clock pulses alone leave the page still. Reduced motion holds the outlines in place and tints the ink.

## Checks

The entry point is [index.js](index.js) and needs no build. Run `node studies/pale-circles/index.test.js` at the repository root and `sha256sum --check SHA256SUMS` inside [upstream](upstream/). Checked with Node 22.22.2 and headless Chromium. The browser check compared the opening against the original by eye and verified that the pixels return to the opening after five overlapping voices fade.
