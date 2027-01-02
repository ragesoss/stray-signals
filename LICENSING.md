# Licensing the collection

[Stray Signals](README.md) · [Choosing a work](CURATING.md) · [Release selection](release/selection.json)

The [BSD 2-Clause licence](LICENSE) covers original Stray Signals code, including the player and our contributions to the adaptations. Preserve Igor Spasić’s [original BSD notice](upstream/gart/LICENSE) with the Gȧrt studies. The release includes the original MIT notices for [Protonk’s Swirl](upstream/swirl/LICENSE) and [Akshay Nair’s work](upstream/entropy/LICENSE). Each browser module carries the credits and licence texts.

## Scope

Keep each upstream notice in full. When the upstream terms require a different licence for the modified study, give that study its own terms and keep its implementation in separate files. Two licences applying to different parts do not give recipients a choice of either licence for the whole.

| Part | Treatment in the browser release |
| --- | --- |
| Light & Ink | [Original Stray Signals code](design/unison/) under BSD-2-Clause. The separate print studio credits [Mode Collapse by Sage Ross](design/unison/README.md#one-score-two-readings) and the variations on the tune under CC BY 4.0. The logo module contains no recording or performance. |
| Shared JS | Stray Signals code under BSD-2-Clause. |
| Glider and In Passing | [Protonk’s Swirl](upstream/swirl/README.md) supplies the models and drawing code. Keep the [MIT notice for Adam Hyland](upstream/swirl/LICENSE). |
| SF12, Overtone and Aestus Lagoon | Igor Spasić’s [SF12](upstream/gart/SF12.kt), [Overtone](upstream/gart/Overtone.kt) and [Aestus](upstream/gart/Aestus.kt) under BSD-2-Clause. Retain his notice, identify the port and document our changes. BSD-2-Clause for new contributions. |
| Substrate | [Original Stray Signals implementation](substrate.js) under BSD-2-Clause, after [Jared S Tarbell’s published growth rule](https://www.jaredstarbell.com/algorithms/substrate/). It includes no code or images from Tarbell’s sketch or XScreenSaver. |
| Entropy | Retain Akshay Nair’s [MIT notice](upstream/entropy/LICENSE) for the [ten shader adaptations](upstream/entropy/README.md). New contributions use BSD-2-Clause. |
| Harmonium | [Independent JavaScript implementation](harmonium.js) under BSD-2-Clause, after [Jeff Palmer’s description of Harmonium](https://jpalmer.dev/2022/07/harmonium/). No Palmer code or images are included. |
| Autumn leaves composite | The [print and sixteen photographs](studies/autumn-leaves/NOTICE.txt) by Sage Ross and the adapted imagery use [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Keep the attribution, source links, changes and licence with the photos. The new code uses BSD-2-Clause. |
| The painted scroll | Lingdong Huang’s [{Shan, Shui}*](upstream/shan-shui/README.md) and Adam Hyland’s [Red Sky oil](upstream/redsky/README.md) each use MIT. Keep [Huang’s notice](upstream/shan-shui/LICENSE) and [Hyland’s notice](upstream/redsky/LICENSE). The [palette sources](upstream/palettes/README.md) are Blake Robert Mills’s MetBrewer (CC0) and MoMAColors (MIT) and Jake Lawlor’s PNWColors (CC0). The placard credits the printmakers and the Processing / p5.js noise method. Stray Signals code, including the new noise implementation, uses BSD-2-Clause. |
| Soundings | Sage Ross licensed the [selected generator files](upstream/ruby-trader/README.md) from The Ruby Trader under [MIT](upstream/ruby-trader/LICENSE). Retain the [Delaunator and robust-predicates notices](upstream/ruby-trader/docs/js/vendor/LICENSES.txt) (ISC and Unlicense). Stray Signals contributions use BSD-2-Clause. |
| Flow | Retain Akshay Nair’s [MIT notice](upstream/flow/LICENSE) for the [eight particle studies](upstream/flow/README.md). New contributions use BSD-2-Clause. |
| Reflections | Retain Akshay Nair’s [MIT notice](upstream/reflections/LICENSE) for [Circles p6](upstream/reflections/README.md). New contributions use BSD-2-Clause. |
| Pale Circles, Rugae, Awaking, Orb2, Rects Over and Autobiography | Each [Gȧrt adaptation](studies/README.md#six-prints-by-igor-spasić) preserves Igor Spasić’s BSD-2-Clause notice in its own `upstream` folder with the original Kotlin and checksums. Autobiography also retains the original history table. |
| Harmongraph, Licium and Licium Waves | Preserve Igor Spasić’s BSD-2-Clause notice with the [eight Harmongraph prints](studies/harmongraph/README.md) and [both versions of Licium](studies/licium/README.md). |
| Constraints, Kaleidoblot, Fractals and Systems | Retain Akshay Nair’s MIT notice. The notes for [Constraints](studies/constraints/README.md), [Kaleidoblot](studies/kaleidoblot/README.md), [Fractals](studies/fractals/README.md) and [Systems](studies/systems/README.md) identify the source files and changes. |
| Links, images and other assets | Links carry no grant from Stray Signals. The kit includes the sixteen credited photographs. It includes no external fonts or music. Review each asset separately before copying it. |

The [v0.1.0 Mode Collapse patches](https://github.com/ragesoss/stray-signals/tree/v0.1.0/release) use [GPL-3.0-or-later](legacy/v0.1.0/GPL-3.0.txt). The browser library has excluded those patches since v0.2.0. Hosts handle the terms and distribution of their own integrations.

## Unravel

The separate [Unravel add-on](covers/README.md) uses [Spindle v1, 8,000 kimg](https://github.com/ragesoss/stray-signals-collection/releases/tag/spindle-v1-8000). The regular kit contains no model. Keep the Stray Signals BSD licence and [Spindle BSD licence](covers/spindle/LICENSE.txt) with the software, including binary distributions. Include [Spindle’s notices](covers/spindle/NOTICES.md) and accompanying licences. The generator weights, layout and calibration carry [CC0 1.0](covers/spindle/CC0-1.0.txt) to the extent of Sage Ross’s rights.

Spindle allows commercial use and imposes no model-specific restrictions or credit requirement on finished covers. Check rights in songs and other input material separately. This grant excludes the training set. [Unravel 0.19.0](https://github.com/ragesoss/stray-signals/blob/v0.19.0/covers/README.md#credits-and-terms) retains its original terms. Replace the complete add-on when upgrading.

## Far afield and the melody gallery

The [site build](docs/audio.md#building-the-site) includes two pages outside the browser library. Far afield carries the notices for Akshay Nair’s [Kaleidoblot](studies/kaleidoblot/LICENSE), [Entropy](upstream/entropy/LICENSE) and [Flow](upstream/flow/LICENSE). Harmonium follows [Jeff Palmer’s description](https://jpalmer.dev/2022/07/harmonium/).

The short performance uses [Slipway](walk/slipway.json) by Stray Signals. The optional extended performance arranges and varies [Mode Collapse](https://github.com/ragesoss/mode-collapse/blob/b2855ab0c621e55b631e653df6cafc2d43fc1075/tunes/mode-collapse.json) by Sage Ross, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the composer, licence and variation credit with that performance.

The silent [melody gallery](walk/README.md#melody-against-melody) includes visual parameters and tune credits. It contains no scores or audio. [Cedar Point Reel](https://lessonswithmarcel.com/product/cedar-point-reel-marcel-ardans-intermediate/) uses an AI-generated melody chosen, arranged, harmonized, named and tabbed by Marcel Ardans. No licence was given.

## Adding a work

1. **Catalogue by link first.** If permission to adapt or redistribute is unclear, keep the artist’s link and seek permission before copying. [Public source can lack a licence](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).
2. **Account for every part.** Pin the source and notice, retain authorship and record the changes. Check code, shaders, fonts, images, sample data and previews individually. Label exceptions at file level with [SPDX identifiers following REUSE](https://reuse.software/spec-3.3/). Keep terms and credits beside the source even if the gallery changes.
3. **Select for each host.** Review the combined obligations for that host. A permissive port may only need notices. Copyleft can require particular licences and corresponding source. Exclude incompatible, noncommercial, no-derivatives or ambiguous material from a release unless separate permission resolves the issue. It can still have a catalogue entry.
4. **Check what ships.** Add only reviewed files to [the release selection](release/selection.json). Update the rights test when approving a new study. The build verifies pinned references, compares actual bundle inputs to the selection, and includes full notices and editable source. Licence compatibility still needs human review.

## Reading the selection

`projectLicense` is the default for new project code. A study may override it via `newCodeLicense`. Each value is an object with a `license` SPDX identifier and a `notice` file path. The build requires a licence for new contributions. `upstream` records independent third-party terms, source and checksums. The release builder rejects a missing upstream licence. For independent interpretations, `inspiration` credits the source of the idea. The generated manifest and installed credits distinguish the two. The `assets` list identifies the sixteen WebP files, each verified against the [photograph checksums](studies/autumn-leaves/SHA256SUMS).
