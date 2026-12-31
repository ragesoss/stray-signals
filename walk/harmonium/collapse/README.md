# What survives 320 edits?

Listen to *Mode Collapse* in dub, then in math rock. By the last two minutes the written score in dub has one note left in its original place with the same pitch and length. Math rock has two. In dub the lead lands on chord tones about as often as a shuffle of its pitches would predict. In math rock the lead still follows the new harmony closely, even though the chord tones have changed at every position in the loop.

![Six rows of Harmonium drawings. Warm spirals and broad strokes on dark paper fragment, tile and regroup. The three lower rows tend toward violet and carmine.](series.webp)

Rows follow the table below. Each shows the first print from **Loosen** at 0, 40, 80, 120, 160, 240 and 320 melody edits. Try the whole last two minutes. The thin fragments in the third row grow back into a broad spiral.

## The last two minutes

Keep protections and Loosen count intact notes in each written score. The last three columns describe **Loosen**. The harmony column measures how much of the original chart survives. Played and shuffled measure the lead's agreement with the current chord.

| Tune and band | Keep protections | Loosen | Original harmony | Played | Shuffled |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mode Collapse · dub | 8/86 | 1/86 | 12.5% | 35.3% | 34.8% |
| Mode Collapse · tango | 10/106 | 1/106 | 23.4% | 41.0% | 37.5% |
| Mode Collapse · math rock | 13/126 | 2/126 | 0.0% | 53.9% | 39.5% |
| Cognitive Surrender · dub | 40/203 | 26/203 | 21.9% | 35.8% | 32.9% |
| Cognitive Surrender · tango | 30/203 | 17/203 | 12.5% | 41.8% | 34.6% |
| Cognitive Surrender · math rock | 12/188 | 15/188 | 39.3% | 46.5% | 39.9% |

Across the six performances the median share of intact notes falls from 53.3% at edit 40 to 4.8% with Loosen or 9.9% with Keep protections. Of 44 phrase arrivals, 12 keep their pitch with Loosen and all 44 with Keep protections. *Cognitive Surrender* in math rock retains **more** exact notes with Loosen. Releasing constraints gives the editor more choices. It can also revisit the original.

For each ending, pool its 20 prints and apply the [same visual comparison as the first sheet](../compare.py). In both paths, the closest colour match in a different genre has the same tune six times out of six. The closest spacing of gaps in the other tune gives the same genre only once in six. There are only two tunes, three genres and one seed here. This comparison cannot tell us how well people would recognise either the music or the drawings.

## How the two paths diverge

[Perform](perform.py) runs the Mode Collapse room at 50 ms intervals using seed 1. The first 40 edits follow the [nine-minute sheet](../README.md) exactly, with full mix and size 0.5. The six prints at 8:54 matched that sheet byte for byte. From 9:24 the script requests one edit every four seconds at the next bar boundary, with pauses to listen. Both paths keep the original key, metre, tempo, length of the form, band and instruments.

- **Keep protections** keeps repeated phrases linked, protects arrival pitches, holds the chart fixed and keeps the players' fidelity setting at 75%.
- **Loosen** unlinks repeats after 40 edits and frees arrivals after 80. Starting with edit 121, a separate random stream asks the loop editor to make a change every fourth edit, 50 in all. The loop can change chords, add or drop sevenths, split or merge. Fidelity falls linearly from 75% at edit 160 to zero at 320. Each band interprets the setting in its own way.

These are paired runs of two editing strategies. Changes can affect later choices, so this comparison cannot isolate the contribution of any one setting. Each run lasts 32:13. The listening windows start at 0:16, 8:54, 12:06, 15:14, 18:22, 24:10 and 29:58. Each of the first six lasts 24 seconds. The last lasts two minutes with editing stopped. The paths share the first two clips.

[Results](results.py) checks that the shared passages have identical conductor events and that the score stays fixed within each clip. The original score is the starting arrangement for that band. An intact note keeps its identity, pitch, onset and duration. Harmony compares sets of chord tones at each half beat of the loop. Played counts lead attacks on a chord tone when they sound. Shuffled is the exact expected fraction if the same pitches were randomly reassigned to those attacks. For each attack sum the frequencies of its chord tones in the excerpt's lead, then average over attacks. A single chord or a handful of lead notes gives very little evidence. The median excess over shuffled in the endings is 5.0 percentage points with Loosen and 10.6 with Keep protections. Rhythm, phrasing and musical sense are outside this measure.

[Sound](sound.py) uses the room's notes and controls with the Mode Collapse Csound orchestra. Each excerpt has eight seconds of preroll, its own gain and 120 ms fades. [Print](print.js) supplies the complete event history via the [host translator](../pulses.js) to the ordinary Harmonium renderer with Short phrases. The drawing receives no labels or edit counts. The player shows a still every six seconds and can switch paths at the same point in the passage. Stars stay in the browser. **Save stars** exports a list.

## Rebuild locally

From the Stray Signals root use the [first sheet's dependencies](../README.md#rebuild-locally) plus Csound 6 and its Python bindings, NumPy, FLAC, FFmpeg with ffprobe, and Pillow for the comparison. Use the Python interpreter that can import the Csound bindings. The full build creates about 310 MB in the ignored directory `dist/harmonium-collapse`. It discards raw performances when finished.

```sh
python3 -B walk/harmonium/collapse/build.py ../ambient-synth
python3 -B walk/harmonium/collapse/build.py --check
python3 -B walk/harmonium/collapse/endings.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/harmonium-collapse
```

[Open the player](http://127.0.0.1:8000/) or [compare all seven stages](http://127.0.0.1:8000/#series). The URL tracks the tune and band, edit, path and print. [Jump into the math rock spiral](http://127.0.0.1:8000/?pair=02&edit=320&at=90).

*Mode Collapse* and *Cognitive Surrender* by Sage Ross, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Edits and performances by [Mode Collapse at b2855ab](https://github.com/ragesoss/mode-collapse/tree/b2855ab0c621e55b631e653df6cafc2d43fc1075). [Instrument credits](https://github.com/ragesoss/mode-collapse/tree/b2855ab0c621e55b631e653df6cafc2d43fc1075/recordings). Drawings by Stray Signals after [Jeff Palmer's Harmonium](https://jpalmer.dev/2022/07/harmonium/).
