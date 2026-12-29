# Autumn leaves composite

Look for a leaf in [Sage Ross’s print](https://www.flickr.com/photos/ragesoss/3124651478). The colour is all there, but the shapes have gone. Play one strong note and a photograph comes into focus where it falls, then goes back into the average.

## Source

Ross made the composite on 20 December 2008 with the Multiple Exposure collage in Picasa, from [photographs](https://www.flickr.com/photos/ragesoss/albums/72157603050156971) taken that October and November. The recipe was lost. It was recovered in December 2026 by fitting a weighted sum of the photographs to the print. Sixteen of them came out at one sixteenth each and the rest at nothing. Picasa’s own project file then turned up on an old drive, `theme="multiexp"` with sixteen full-frame nodes. Each is cropped from its centre to fill a 5:4 sheet, then the sRGB values are averaged.

[prepare.py](prepare.py) crops the originals to 1280 × 1024 WebP. The Flickr copy of 3054620868 is a brighter export and a tighter crop. The print used a second export of the same frame, `IMG_1755-1.JPG`, cropped to 3240 × 2592 from x = 241.

## How it plays

| Music | Photographs |
| --- | --- |
| A bass, melody or pluck note | One gets a push along its path of pan, zoom, turn, stretch and ripple. Each voice has its own photographs and pitch chooses among them. |
| A strong melody note | The same photograph comes into focus in one part of the sheet and dissolves over four seconds. |
| A chord | All of them bend and turn a little more or less, over twelve seconds. Roots a fifth apart ask for nearly the same. |
| A swell | They drop out one after another. Those still in stay about level, so the sheet stays abstract until about four are left. |
| Drums | Count towards the swell, and move nothing. |
| A rest | After six seconds they start for home. Twenty seconds later the sheet is the 2008 print. |

- A swell is measured against the performance so far. A passage about twice as loud as usual leaves one photograph standing. A different one gets the next turn.
- **Ensemble** does all of this. **Equal parts** keeps every photograph at one sixteenth. **Focus** does too, apart from the melody’s focus. **Cycle** moves on with a chord after 40 seconds and takes twelve to do it.
- Nothing jumps. A note can change where a photograph is heading but not its speed. Only a focus is quick, and it takes a quarter of a second.
- **Drift** sets how far the photographs travel. At zero they stay at home.
- With **Manual only**, every note played by hand brings its photograph into focus, whatever the voice.
- Reduced motion keeps the photographs at home and changes only the mix.

[mix.js](mix.js) turns notes into movement, [motion.js](motion.js) says where each photograph is and how much light it gives, and [light.js](light.js) adds them up in WebGL 2. Run `node studies/autumn-leaves/index.test.js` from the repository root.

## Still to do

The study is in the study room only. The offline build and the browser kit have no way to carry its photographs yet.
