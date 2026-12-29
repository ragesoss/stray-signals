# Autumn leaves composite

Look for a leaf in [Sage Ross’s print](https://www.flickr.com/photos/ragesoss/3124651478). The colour is all there, but the shapes have gone. Play one strong note and a photograph comes into focus where it falls, then goes back into the average.

[Play Surfacing in the study room](http://127.0.0.1:8000/studies/?study=Autumn+leaves+composite&pattern=Surfacing) or open `autumn-leaves.html` from the [release](https://github.com/ragesoss/stray-signals/releases/tag/v0.10.0) offline. The first tap on **Manual only** leaves the picture to you. Try the keyboard or drag across the sheet.

## How the print was made

Two Picasa projects survive from December 2008. They list the same sixteen [photographs](https://www.flickr.com/photos/ragesoss/albums/72157603050156971) in the same order. Eight came from the 26 October folder, one from 31 October and seven from 2 November.

- **8 December** · In the Picture Pile project, each photograph has its own position, size and angle. The prints cast shadows.
- **20 December** · In `Collages.cxf` the theme is `multiexp`, Picasa’s Multiple Exposure. The format is 10:8 landscape. All sixteen borderless frames start at the top left and occupy the whole sheet at unit scale and zero rotation. Spacing, captions and shadows are off.

The folders’ `Picasa.ini` files preserve the edits to the individual photographs. Matching those entries to the project gives six automatic lighting adjustments and ten crops. One of the cropped pictures, `IMG_1760.JPG`, also has its saturation turned down (`sat=1,-0.590643`).

One frame explains why the Flickr photographs alone came so close. Picasa records two crops of [3054620868](https://www.flickr.com/photos/ragesoss/3054620868). Its project points to the second.

| File | Crop from Picasa.ini, in pixels | Result |
| --- | --- | --- |
| IMG_1755.JPG | (316, 126) to (2983, 2260) | 2667 × 2134 |
| IMG_1755-1.JPG | (241, 0) to (3481, 2592) | 3240 × 2592 |

The first trims the top and bottom. The second keeps the full height. The Flickr version is tighter and brighter. The browser study uses the wider crop from the project.

## Recovering the exposure

In December 2026, before the project files turned up, a nonnegative least-squares fit compared the fine detail in the print with that in the candidate photographs. Sixteen weights came out close to 1/16 and the others close to zero. The saved project confirmed the selection and layout. The weights come from that fit.

The reconstruction centres each edited image on a 5:4 sheet and averages the sRGB values. The print is slightly darker than this mean. [The shader](light.js) subtracts about 2.5 red, 1.29 green and 2.1 blue levels out of 255 to match it. The resting picture is a reconstruction at browser resolution.

[prepare.py](prepare.py) makes the 1280 × 1024 WebP files from exports named by Flickr ID, preferring `3054620868_as-used-2008.png` for the alternate crop. The [sixteen source credits](NOTICE.txt) follow the browser’s colour order. The photographs and adapted imagery are © 2008 Sage Ross, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). The new code uses BSD-2-Clause.

## How it plays

These hold in every pattern.

- A bass, melody or pluck note gives one photograph a push along its path of pan, zoom, turn, stretch and ripple. Each voice has its own photographs and pitch chooses among them.
- A chord makes all of them bend and turn a little more or less, over twelve seconds. Roots a fifth apart ask for nearly the same.
- Drums contribute to the swell without selecting a photograph.
- After six seconds of rest the photographs start for home. Twenty seconds later the sixteen exposures are back in their original places.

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
- With **Manual only**, a bass, melody or pluck played by hand can focus even in the patterns that usually reserve it for strong melody notes.
- Reduced motion keeps the photographs at home and changes only the mix.

[mix.js](mix.js) turns notes into movement, [motion.js](motion.js) says where each photograph is and how much light it gives, and [light.js](light.js) adds them up in WebGL 2. Run `node studies/autumn-leaves/index.test.js` from the repository root.

## Hosting

Serve the kit’s `web/autumn-leaves/` beside the module and its worker. The study needs WebGL 2 and WebP decoding through `createImageBitmap`. The standalone demo embeds the pictures. See the [browser API](https://github.com/ragesoss/stray-signals/blob/v0.10.0/release/README.md#autumn-leaves-composite) for playlists, blends and tuning.
