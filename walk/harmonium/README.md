# Four tunes, nine genres

Follow a row through one nine-minute performance. Here the band plays dub every time. From top to bottom the tunes are *Mode Collapse*, *Cognitive Surrender*, *Solventless Hop* and *Perplexity Waltz*. The four columns show 2:04, 3:25, 6:16 and 8:54.

![Four series of Harmonium in dub. Teal sweeps, violet folds, yellow arches and rose-coloured fans open and close around patches of dark paper.](dub.webp)

[Follow six of these performances to 320 edits](collapse/README.md). The listening study compares two paths from the same opening and asks how much of the melody, harmony and drawing survives.

In the full sheet, select **Hold one tune** to keep the melody and compare bands. Select **Hold one genre** to keep the band. A row title switches the comparison. Grayscale helps separate the spacing of the marks from their colour. On a phone the slider moves the three visible columns together. Tap a print to see it at 1280 × 1280, swipe between moments and use the up and down arrows to compare the same moment in other rows. Stars live in this browser. **Save list** exports their tune, genre, timestamp and image identifier.

## What carries across a series

The [opening](../../harmonium-opening.js) takes up to 40 notes of the moving lead. If a repeated pitch alternates with a moving voice, only the moving voice contributes to this contour. Both voices still draw. Climbs and intervals affect the palette, proportions and whether the field doubles back or repeats around a centre.

Separately, the listener measures bass duration, density, backbeats and the placement of chord and bass attacks within the first 64 beats. Those rhythms influence the spacing and the bends of the lines. A backbeat can sharpen a turn in one phrase and barely show up in another. Gaps follow the same curves as the colour bands. Later notes can stretch a small break into a long sweep of bare paper, or fill it in. Earlier ink stays in place until it retires.

The [field](../../harmonium-fields.js) evolves with the four most recent phrase rules and the distance they have travelled. There is no genre detector. The player supplies the same pulses for live drawing and replay. A new improvisation in the opening can produce a different family, and different arrangements with similar openings can resemble one another.

## Rebuild locally

From the Stray Signals root, use a local checkout of [Mode Collapse at b2855ab](https://github.com/ragesoss/mode-collapse/tree/b2855ab0c621e55b631e653df6cafc2d43fc1075), Node 22, the project's esbuild, Python 3 with the music engine's dependencies, Playwright with Chromium and ImageMagick's `convert`. If Playwright is installed elsewhere, set `NODE_PATH` to that installation's `node_modules` directory.

```sh
node walk/harmonium/build.js ../ambient-synth
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/harmonium
```

[Open the sheet](http://127.0.0.1:8000/). For a partial rebuild append one or more two-digit row IDs to the build command. The digits are zero-based tune and genre indices in [series.js](series.js). For example, `00 10 20 30` rebuilds the dub rows.

With the full sheet, Pillow and NumPy installed, run `python3 walk/harmonium/compare.py` to compare each row with its closest neighbour. For colour it compares hue distributions across different genres and counts matches on tune. For spacing it compares the direction and scale of recurring gaps across different tunes and counts matches on genre. It repeats both checks on just the last three prints, starting at 6:16. This describes one set of performances used to tune the renderer. It doesn't predict how people will recognise a fresh take.

The [performance script](perform.py) advances the conductor in 50 ms steps. At the first available bar boundary from 60 seconds and about every 12 seconds thereafter it asks the melody editor for a change, with full mix and size 0.5. The [builder](build.js) groups simultaneous attacks and uses the host's own pulse translator and backbeat filter. It plays the resulting signals into the regular Harmonium renderer with Short phrases and saves seven stills per performance. Seed 1 runs all the music except *Mode Collapse* in techno punk, where the editor rejected the first eight attempts and seed 9 completed the 40 edits. Another engine version may produce different results.

The gallery is silent and local. Generated files in `dist/harmonium` include the viewer and images. The performance data remains in memory during the build. The four [compositions by Sage Ross](https://github.com/ragesoss/mode-collapse/tree/b2855ab0c621e55b631e653df6cafc2d43fc1075/tunes) are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with variations by Mode Collapse. The drawings are Stray Signals’ interpretation of [Jeff Palmer’s Harmonium](https://jpalmer.dev/2022/07/harmonium/).
