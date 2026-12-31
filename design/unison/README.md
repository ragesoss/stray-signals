# Light & Ink

[Play the marks](https://ragesoss.github.io/stray-signals/unison/) · [Pick your own colours](https://ragesoss.github.io/stray-signals/#study=Light+%26+Ink) · [Browser API](https://github.com/ragesoss/stray-signals/blob/v0.17.0/release/README.md#light--ink)

Use `mountStudy(element, 'Light & Ink', options)` in Stray Signals. For a header, import `mountLogo` from `./logo.js` in these files or take the single bundled `web/stray-signals-logo.js` from the browser kit. Both mounts accept the same values.

```js
import { mountLogo } from './logo.js'

const logo = mountLogo(document.querySelector('#badge'), {
  values: { mark: 'm', palette: ['#ffc35c', '#35d5ca', '#e988fe'], transparent: true }
})
// In the player's frame callback, send the same due attacks to both canvases.
function draw(seconds, attacks) {
  logo.frame(seconds, attacks)
}
```

Use a sized element. Choose `m`, `s` or `pair`. The colours are the root, third and fifth in order. The browser module adds a brief highlight for repeated notes. A solo S starts playing immediately. In the studio the solo proofs show their share of the complete pair at the same moment.

Open the built `index.html` offline or serve this directory from the Stray Signals checkout. Try the six palettes on the same phrase, then expand **Compare all twelve keys**. The keys run in fifths. Select one and press **Play** to hear it. The drawing stays the same while each voice changes color. Switch between **RGB**, **Light + ink** and **CMYK** to compare the media. **Trace** follows the pen, and **Play** sends notes through the drawing. Pause anywhere to save that frame.

The shape encodes **i → V → i → V → unison**. Choose A and those chords become Am and E. Tap either one in the score to find the notes on both sides of the dot. Change the first chord to major and follow the middle voice up from C to C♯.

## One score, two readings

The first sixteen bars of [Mode Collapse by Sage Ross](https://github.com/ragesoss/mode-collapse/blob/b2855ab0c621e55b631e653df6cafc2d43fc1075/tunes/mode-collapse.json) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) alternate A minor and E major twice. This study reduces those bars to four chord symbols. The close voicing, rise to E, connecting curves and final A in unison are design choices. The same relative intervals work in any key.

| Chord | Am | E | Am | E | A in unison |
| --- | ---: | ---: | ---: | ---: | ---: |
| High voice | 7 | 14 | 7 | 14 | 0 |
| Middle voice | 3 | 11 | 3 | 11 | 0 |
| Low voice | 0 | 7 | 0 | 7 | 0 |

Numbers are semitones above A. The M follows the three rows from left to right. Every interval uses the same vertical scale. Half a cosine wave joins each pair of pitches and brings the pen level at each note. Collapse moves the outside voices towards the middle pitch of each chord by a fixed fraction.

The S reads the rows in reverse. The same point that finishes the M starts the S. The centre of a three-tipped pen traces two tangent circular arcs in opposite directions. A twelve-note circle gives each semitone 30°. A to E spans seven semitones, so each arc sweeps 210°. The difference between each pitch and the midpoint of the outer two voices sets the tip’s displacement along the radius. This makes the gaps read as intervals again. The whole S is widened, slanted and eased clear of the M during the first quarter. These are optical adjustments. The 210° refers to the construction before that transformation.

At full collapse both drawings have a single stroke. The small SVGs keep just the outer voices for clarity. The dot and all stroke centres coincide at the join. The combination shares one dot and one score, even in one ink.

## Color follows the harmony

The **circle of fifths** places the keys on an OKLCH color wheel. A starts at 78° (gold), an adjustable choice. Each rising fifth rotates the palette by −30°. From A, try E for one step or E♭ for six. The latter turns the palette half a revolution. Changing **Hue of A** rotates all keys together without transposing the tune.

Inside each key a **Tonnetz** supplies the relationships among pitches. Four columns of fifths and three rows give twelve different pitch classes. A step to the right is a fifth. The adjacent point above the midpoint of that step is the major third, the point below is the minor third. The diagram repeats points at its edges when a chord reaches beyond that patch. With **Hold voices** off, a note keeps its color in both chords even when it moves to a different line or octave.

| Position | Am | E |
| --- | --- | --- |
| Root | A | E |
| Third | C | G♯ |
| Fifth | E | B |

The first three palettes start with the tonic and put two secondary colors at equal angles on either side. The primary has the highest target lightness and chroma on the dark screen, the deepest value on paper, and the shared dot in both media.

| Palette | Third | Fifth |
| --- | ---: | ---: |
| Triad | +120° | −120° |
| Split complement | +150° | −150° |
| Quarter turns | +90° | −90° |

Three colors repeat across the Tonnetz. The horizontal coordinates of the vertices of a chord triangle are half a step apart. Doubling each coordinate and taking the remainder modulo three gives each vertex its own color. Where the tritone crosses the edge of the patch, the second triangle uses its local copies. In the default Am → E move, E keeps its color as it passes from the high to the low voice, G♯ takes A’s color and B takes C’s. The major and minor thirds of the same root use the same secondary color. Their difference is visible in the spacing.

**Hold voices** is on when you open the study. The opening chord gives each line its color until the final convergence. Turn it off for the handoff above. In either case, played notes travel along the lines and fade back to the written colors.

**Split accents** uses A, E and B as three neighboring hues on the wheel. C and G♯ lie 30° to either side of the hue opposite E. All the notes on the same row of thirds share the accent hue and vary in lightness. **Analogous** places thirds at the midpoint hue of their neighboring fifths and uses lightness for major and minor. **Tonal** narrows the angle between fifths to 8° and relies on lightness and saturation.

With **Hold voices** off, each move blends its two endpoint colors. The three new palettes concentrate that change in the middle of each move. The earlier palettes blend over the entire interval. Collapse pulls the outer colors into the middle voice. **Two inks** uses the tonic for the M and the third for the S. **One ink** uses the tonic throughout. The dot always keeps the tonic, even when the performance changes.

**Light + ink** places Mode Collapse on a dark field and Stray Signals on warm paper. The division runs through the center of the dot so you see the tonic in both media. The combined SVG includes both backgrounds. Individual SVGs are transparent. The combined vector PDF stores the M and its half of the dot in DeviceRGB and the S and its half in DeviceCMYK.

The RGB and CMYK editions use the same hue relationships. The generator reduces chroma at the edge of the sRGB gamut. For print it reverses the lightness ordering and separates the darker colors into unprofiled DeviceCMYK values. The SVGs and page preview the inks on warm paper. A printer, paper and color profile determine the final appearance.

## The performance

The extended performance uses Sage Ross’s *Mode Collapse* (credited above), with variations by the [Mode Collapse editor](https://github.com/ragesoss/mode-collapse/blob/b2855ab0c621e55b631e653df6cafc2d43fc1075/tools/melody_walk.py). The Stray Signals arrangement plays the opening melody and sixteen variations over the fixed chart. Tonic transposes the performance and the drawing together. The other chord and collapse controls edit only the drawing. **Open audio** analyzes a recording on the device. The recording plays at its original pitch and you choose its tonic.

Each pitched attack travels from the M through the dot to the tips of the S in 3.2 seconds. Bass follows the low line, lead and pitched plucks the high line. A scored chord sends the first three pitches of its voicing along all three lines together. A chord with a single estimated pitch from a recording follows the middle line. An attack changes each point for 0.75 seconds. Overlapping attacks mix according to their strength, and the written colors return as the sound subsides. The flat ink modes stay still. The same events and playback time always give the same colors, even after seeking. Recordings use pitch estimates from fixed analysis windows.

## Generator

Keep `marks.js`, `palette.js` and `inks.js` together. Add `print.js` for PDF. These ES modules have no dependencies outside the kit.

```js
import { svg } from './marks.js'
import { paintAt } from './inks.js'
import { pdf } from './print.js'

const options = { tonic: 9, hue: 78, style: 'triad', model: 'both', voices: true }
const pair = svg(options)
const icon = svg({ ...options, which: 's', small: true, model: 'cmyk' })
const print = pdf(options)

// Sorted Stray Signals pulses use seconds and cents from middle C.
const pulses = [{ name: 'melody', pitch: 700, amount: 0.8, t: 0 }]
const frame = svg({ ...options, waves: paintAt(pulses, 1.25) })
```

Set `tonic` from 0 (C) to 11 (B), `home` and `away` to 3 or 4 for a minor or major third, `leap` to 6, 7 or 8 for the distance between roots, and `collapse` between 0 and 1. Set `which` to `m`, `s` or `pair`, `hue` to the angle of A in degrees, and `style` to `triad`, `complement`, `quarter`, `split`, `fifths` (Analogous), `tonal` or `duet`. Use `model: 'both'` for the mixed pair or `rgb` and `cmyk` for a single medium. The PDF generator defaults to CMYK. Set `voices: true` to hold the opening colors, or `mono: true` for one tonic ink. Give each inline SVG its own `prefix` so gradient IDs stay unique.

The original Unison comparison reconstructs the December 30 sketch at rest. Its independent offsets for the third, sixth and seventh degrees apply only to that comparison.

Run `node marks.test.js` in the kit. From the repository root, `python3 design/unison/build.py` uses the project's esbuild installation to write the page, SVGs, PDFs and offline ZIP to `dist/unison-three/`. It includes the extended demo when the local `walk/mode.js` export exists. See `walk/README.md` for preparation. With no export, the study still accepts recordings. The linked site includes the studio at `unison/`.
