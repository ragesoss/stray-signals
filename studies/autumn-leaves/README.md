# Autumn leaves composite

Look for a leaf in [Sage Ross’s print](https://www.flickr.com/photos/ragesoss/3124651478). The colour is all there, but the shapes have gone. Play one strong note and a photograph comes into focus where it falls, then goes back into the average.

## Source

Ross made the composite on 20 December 2008 with the Multiple Exposure collage in Picasa, from [photographs](https://www.flickr.com/photos/ragesoss/albums/72157603050156971) taken that October and November. The recipe was lost. It was recovered in December 2026 by fitting a weighted sum of the photographs to the print. Sixteen of them came out at one sixteenth each and the rest at nothing. Picasa’s own project file then turned up on an old drive, `theme="multiexp"` with sixteen full-frame nodes. Each is cropped from its centre to fill a 5:4 sheet, then the sRGB values are averaged.

[prepare.py](prepare.py) crops the originals to 1280 × 1024 WebP. The Flickr copy of 3054620868 is a brighter export and a tighter crop. The print used a second export of the same frame, `IMG_1755-1.JPG`, cropped to 3240 × 2592 from x = 241.

## How it plays

These hold in every pattern.

- A bass, melody or pluck note gives one photograph a push along its path of pan, zoom, turn, stretch and ripple. Each voice has its own photographs and pitch chooses among them.
- A chord makes all of them bend and turn a little more or less, over twelve seconds. Roots a fifth apart ask for nearly the same.
- Drums count towards a swell and move nothing.
- After six seconds of rest the photographs start for home. Twenty seconds later the sheet is the 2008 print.

The patterns run from the most abstract to the most photographic. **Cycle** moves along them with a chord after 40 seconds and takes twelve to do it.

| Pattern | What it adds |
| --- | --- |
| Equal parts | Nothing. All sixteen keep their sixteenth. |
| Siblings | Each note sends its photograph to a new place, angle and size. |
| Sixteenths | A note is a bloom of one photograph’s colour, out of focus. A chord tips the mix round a circle of colour. |
| Embers | A note asks for a colour. At each point the photographs that have it count for more. |
| Focus | A strong melody note brings its photograph into focus where it falls. |
| Ensemble | Focus, and a swell thins the sheet. A passage about twice as loud as usual leaves one photograph standing. |
| Surfacing | Every note brings its photograph into focus. |

## Tuning

**Abstract to Photos** works on any pattern. At the left all sixteen stay equal and only move. The middle is the pattern as it is. At the right every note shows a photograph and a busy passage thins the sheet.

**Tune** opens the seven settings a pattern is made of. A slider follows the pattern until you move it. The address keeps every choice, so a tuning can be bookmarked, and **Compare** can show two tunings of the study side by side. A host passes the same settings as `values.tune`, for example `{ photos: 0.2, focus: 0.6 }`. To keep a tuning as a pattern, add a row to `ways` in [mix.js](mix.js).

- Nothing jumps. A note can change where a photograph is heading but not its speed. Only a focus is quick. A setting changed by hand takes about a second to arrive.
- **Drift** sets how far the photographs travel. At zero they stay at home.
- With **Manual only**, every note played by hand counts as a strong one, whatever the voice.
- Reduced motion keeps the photographs at home and changes only the mix.

[mix.js](mix.js) turns notes into movement, [motion.js](motion.js) says where each photograph is and how much light it gives, and [light.js](light.js) adds them up in WebGL 2. Run `node studies/autumn-leaves/index.test.js` from the repository root.

## Still to do

The study is in the study room only. The offline build and the browser kit have no way to carry its photographs yet.
