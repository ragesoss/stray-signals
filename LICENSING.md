# Licensing the collection

The [BSD 2-Clause licence](LICENSE) covers original Stray Signals code, including the player, Tidal, Epicycle and our contributions to the Gȧrt ports. Preserve Igor Spasić’s [original BSD notice](upstream/gart/LICENSE) with the Gȧrt studies. The [Mode Collapse patch](release/mode-collapse.patch) and [upgrade patch](release/upgrade-rc.1.patch) are distributed under [GPL-3.0-or-later](release/GPL-3.0.txt).

## Scope

Keep each upstream notice in full. When the upstream terms require a different licence for the modified study, give that study its own terms and keep its implementation in separate files. Two licences applying to different parts do not give recipients a choice of either licence for the whole.

| Part | Treatment for this kit |
| --- | --- |
| Shared JS, Tidal and Epicycle | Original Stray Signals code under BSD-2-Clause. |
| SF12 and Overtone | Igor Spasić’s [SF12](upstream/gart/SF12.kt) and [Overtone](upstream/gart/Overtone.kt) under BSD-2-Clause. Retain his notice, identify the port and document our changes. BSD-2-Clause for new contributions. |
| Mode Collapse patch | Keep with the [host’s GPL-3.0-or-later terms](https://github.com/ragesoss/mode-collapse/blob/acfe7bf0f9795465ee7cb68f090021366aad0f55/web/about.html). |
| Links, images and other assets | Links carry no grant from Stray Signals. No external prints, previews, fonts or music are in the kit. Review each asset separately before copying it. |

Treat the integrated Mode Collapse program as one GPL-covered work. Preserve component credits and permissions, identify modifications and dates, and make the matching source and build instructions for the entire modified program available with a distribution. The kit supplies its own source and patch. The host must supply the rest. Separate files, a worker or an optional import alone do not settle whether code forms a combined work. See [GPLv3 sections 5 and 6](https://opensource.org/license/gpl-3.0).

## Adding a work

1. **Catalogue by link first.** If permission to adapt or redistribute is unclear, keep the artist’s link and seek permission before copying. [Public source can lack a licence](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).
2. **Account for every part.** Pin the source and notice, retain authorship and record the changes. Check code, shaders, fonts, images, sample data and previews individually. Label exceptions at file level with [SPDX identifiers following REUSE](https://reuse.software/spec-3.3/). Keep terms and credits beside the source even if the gallery changes.
3. **Select for each host.** Review the combined obligations for that host. A permissive port may only need notices. Copyleft can require particular licences and corresponding source. Exclude incompatible, noncommercial, no-derivatives or ambiguous material from the Mode Collapse kit unless separate permission resolves the issue. It can still have a catalogue entry.
4. **Check what ships.** Add only reviewed files to [the release selection](release/selection.json). Update the rights test when approving a new study. The build verifies pinned references, compares actual bundle inputs to the selection, and includes full notices and editable source. Licence compatibility still needs human review.

## Reading the selection

`projectLicense` is the default for new project code. A study may override it via `newCodeLicense`. Each value is an object with a `license` SPDX identifier and a `notice` file path. The build rejects a null value. `upstream` records independent third-party terms, source and checksums. The generated manifest and installed credits distinguish the two. The current release has zero external assets and its tests enforce that scope.
