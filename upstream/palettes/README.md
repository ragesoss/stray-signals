# Colours for the scrolls

The [palette table](colors.js) records the names, hex colours and discrete selection ranks from three R packages. Each row contains the original colour sequence and one rank per colour. We checked all 105 rows against the revisions below. The study loads the data locally. The links in the player lead to the authors’ palette notes. No museum images or reference photographs are included.

| Collection | Author | Palettes | Source | Terms |
| --- | --- | ---: | --- | --- |
| MetBrewer 0.4.0 | Blake Robert Mills | 56 | [PaletteCode.R](https://github.com/BlakeRMills/MetBrewer/blob/36eef961106cfe1ae86115df1f5c829989b8d04a/R/PaletteCode.R) | [CC0 1.0](https://github.com/BlakeRMills/MetBrewer/blob/36eef961106cfe1ae86115df1f5c829989b8d04a/LICENSE.md) |
| MoMAColors 0.1.0 | Blake Robert Mills | 35 | [Colors.R](https://github.com/BlakeRMills/MoMAColors/blob/0cc37c9231d18c99063c14974c3f5ddecb8fb8c2/R/Colors.R) | [MIT](MoMAColors-LICENSE.md) |
| PNWColors 0.1.0 | Jake Lawlor | 14 | [PNWColors.R](https://github.com/jakelawlor/PNWColors/blob/f16a14fcb0a1f93741e1acec221ce6391d93f0fa/R/PNWColors.R) | [CC0](https://github.com/jakelawlor/PNWColors/blob/f16a14fcb0a1f93741e1acec221ce6391d93f0fa/DESCRIPTION) |

In the JavaScript table the R lists and matrices become pairs of arrays. R ranges such as `1:6` are expanded to integers. The [adapter](../../redsky/palettes.js) follows the packages’ discrete four-colour selection by taking colours ranked 1 through 4 in source order. See [MetBrewer](https://github.com/BlakeRMills/MetBrewer/blob/36eef961106cfe1ae86115df1f5c829989b8d04a/R/PaletteCode.R#L154-L155), [MoMAColors](https://github.com/BlakeRMills/MoMAColors/blob/0cc37c9231d18c99063c14974c3f5ddecb8fb8c2/R/Functions.R#L76-L77) and [PNWColors](https://github.com/jakelawlor/PNWColors/blob/f16a14fcb0a1f93741e1acec221ce6391d93f0fa/R/PNWColors.R#L95-L100). Each of the four colours becomes a target for one brush mixture. Actual results depend on Red Sky’s available pigments, the paint on the brush and the underlying paper.

## Four prints first

[Mills lists the works that inspired each palette](https://github.com/BlakeRMills/MetBrewer/tree/36eef961106cfe1ae86115df1f5c829989b8d04a#hiroshige). Each swatch strip shows the published values. Stray Signals assigns their roles in Huang’s drawing.

| Player | MetBrewer | Print at The Met |
| --- | --- | --- |
| Lake Suwa | Hokusai2 | [Lake Suwa in Shinano Province](https://www.metmuseum.org/art/collection/search/56240) |
| Yōrō Falls | Hokusai3 | [Yōrō Waterfall in Mino Province](https://www.metmuseum.org/art/collection/search/56146) |
| Sadaie | Hokusai1 | [Poem by Gon-Chūnagon Sadaie](https://www.metmuseum.org/art/collection/search/56157) |
| Yabase | Hiroshige | [Sailing Boats Returning to Yabase, Lake Biwa](https://www.metmuseum.org/art/collection/search/36534) |

For these four we assigned colours individually to foliage, ridges, paper, water and small details. The other palettes use a common rule based on lightness, with a contrasting accent on boats and buildings. The [wash](../../redsky/wash.js) varies opacity across the original paper. The distribution of colour in this study is a new interpretation.

The [browser kit](../../release/build.py) embeds the MoMAColors copyright and MIT notice. Run `node redsky/mount.test.js` to check collection coverage, colour membership and the four brush targets.
