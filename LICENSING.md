# Licensing the collection

[Stray Signals](README.md) · [Choosing a work](CURATING.md) · [Release selection](release/selection.json)

The [BSD 2-Clause licence](LICENSE) covers original Stray Signals code, including the player, Tidal, Epicycle and our contributions to the Gȧrt ports. Preserve Igor Spasić’s [original BSD notice](upstream/gart/LICENSE) with the Gȧrt studies. The browser distribution includes the two BSD notices, Akshay Nair’s [MIT notice](upstream/flow/LICENSE) and each study’s credits.

## Scope

Keep each upstream notice in full. When the upstream terms require a different licence for the modified study, give that study its own terms and keep its implementation in separate files. Two licences applying to different parts do not give recipients a choice of either licence for the whole.

| Part | Treatment in the browser release |
| --- | --- |
| Shared JS, Tidal and Epicycle | Original Stray Signals code under BSD-2-Clause. |
| SF12, Overtone and Aestus Lagoon | Igor Spasić’s [SF12](upstream/gart/SF12.kt), [Overtone](upstream/gart/Overtone.kt) and [Aestus](upstream/gart/Aestus.kt) under BSD-2-Clause. Retain his notice, identify the port and document our changes. BSD-2-Clause for new contributions. |
| Substrate | [Original Stray Signals implementation](substrate.js) under BSD-2-Clause, after [Jared S Tarbell’s published growth rule](https://www.jaredstarbell.com/algorithms/substrate/). It includes no code or images from Tarbell’s sketch or XScreenSaver. |
| Flow | Retain Akshay Nair’s [MIT notice](upstream/flow/LICENSE) for the [eight particle studies](upstream/flow/README.md). New contributions use BSD-2-Clause. |
| Links, images and other assets | Links carry no grant from Stray Signals. No external prints, previews, fonts or music are in the kit. Review each asset separately before copying it. |

The [v0.1.0 Mode Collapse patches](https://github.com/ragesoss/stray-signals/tree/v0.1.0/release) use [GPL-3.0-or-later](legacy/v0.1.0/GPL-3.0.txt). The browser library has excluded those patches since v0.2.0. Hosts handle the terms and distribution of their own integrations.

## Adding a work

1. **Catalogue by link first.** If permission to adapt or redistribute is unclear, keep the artist’s link and seek permission before copying. [Public source can lack a licence](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).
2. **Account for every part.** Pin the source and notice, retain authorship and record the changes. Check code, shaders, fonts, images, sample data and previews individually. Label exceptions at file level with [SPDX identifiers following REUSE](https://reuse.software/spec-3.3/). Keep terms and credits beside the source even if the gallery changes.
3. **Select for each host.** Review the combined obligations for that host. A permissive port may only need notices. Copyleft can require particular licences and corresponding source. Exclude incompatible, noncommercial, no-derivatives or ambiguous material from a release unless separate permission resolves the issue. It can still have a catalogue entry.
4. **Check what ships.** Add only reviewed files to [the release selection](release/selection.json). Update the rights test when approving a new study. The build verifies pinned references, compares actual bundle inputs to the selection, and includes full notices and editable source. Licence compatibility still needs human review.

## Reading the selection

`projectLicense` is the default for new project code. A study may override it via `newCodeLicense`. Each value is an object with a `license` SPDX identifier and a `notice` file path. The build rejects a null value. `upstream` records independent third-party terms, source and checksums. For independent interpretations, `inspiration` credits the source of the idea. The generated manifest and installed credits distinguish the two. The current release has zero external assets and its tests enforce that scope.
