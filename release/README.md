# Stray Signals for Mode Collapse

[Download v0.1.0](https://github.com/ragesoss/stray-signals/releases/tag/v0.1.0). Choose **stray-signals-0.1.0.zip** for the ready-to-install kit and download the adjacent checksum. The kit includes SF12, Tidal, Epicycle and Overtone. It needs no runtime dependencies beyond the host browser.

## Install or upgrade

Start in the Mode Collapse checkout. The supplied patches target [acfe7bf](https://github.com/ragesoss/mode-collapse/tree/acfe7bf0f9795465ee7cb68f090021366aad0f55). Choose **one** patch.

- For a fresh install, use `mode-collapse.patch`.
- For an installation made with the original 0.1.0-rc.1 patch, set `patch=upgrade-rc.1.patch`. This updates the mobile study list and artist credit.
- For a host with its own controls, follow [custom controls](#custom-controls) below.

```sh
set -e
dist=/absolute/path/to/downloads
zip=stray-signals-0.1.0.zip
patch=mode-collapse.patch
kit=$(mktemp -d)
(cd "$dist" && sha256sum -c "$zip.sha256")
unzip -q "$dist/$zip" -d "$kit"
(cd "$kit" && sha256sum -c SHA256SUMS)
git apply --check "$kit/$patch"
git apply "$kit/$patch"
cp "$kit"/web/stray-signals*.js web/
cp "$kit"/licences/stray-signals* licences/
python3 tools/build.py
```

Always replace both scripts and both licence files together. The host versions the JavaScript files in one app directory. The worker URL is relative to the module. To roll back, restore the previous versions of the four files and reverse the applied patch with `git apply -R "$kit/$patch"`, then rebuild. For removal after a fresh install, delete the four installed files instead of restoring them.

## Try Overtone

Serve the host as usual. Open `/?study=Overtone#trance`. Playback starts when you press Play. **Voices** toggles the influence of bass, chords, melody, arpeggios and drums on the drawing. Earlier notes keep ringing. Switch all five off to follow the sun alone. It completes an orbit every 24 beats. **Refraction** adjusts the spacing of the strings and the lens inside the disc from 0 to 150%. Reduced motion fixes the geometry and varies the ink density.

Switch to SF12, Tidal or Epicycle mid-phrase. Wheel should show the same performance immediately. A normal URL keeps the host’s default view. On phones the Wheel tab contains both views. Stop restores the opening print.

## Custom controls

Verify and extract the ZIP as above. Keep your existing clock hook and UI. Copy the four files, add `Overtone` to the host’s study list and deep-link handling, and allow the controls and credit to wrap on narrow screens. Credit both SF12 and Overtone to Igor Spasić’s Gȧrt. Retain links to `licences/stray-signals.txt` and `licences/stray-signals-source.zip`. Rebuild and test on a phone.

The ES module exports `version`, frozen `studies` and `installModeCollapse(stage, { initialStudy })`. Pass Mode Collapse’s #stagebody element. Installation is idempotent on that element. If replacing the supplied toolbar, move its artist link into your controls and remove the bar before selecting a study. Overtone then mounts its Voices control inside the stage.

- Call `controls.frame(now, queue)` just before the wheel drains its sorted queue. Use heardNow() in seconds or null while stopped or awaiting the audible clock. Pass the full queue. The adapter skips echoes and future rows and leaves the queue intact.
- Overtone uses step, bass, bassheld, chord, stab, melody, arp, glint and drum. SF12 uses bass, bassheld, melody, arp and glint. Tidal and Epicycle use bass and melody.
- `controls.study` gives the active title or null. `controls.select('Overtone')` changes study. Null or an unknown title returns to Wheel.
- `controls.dispose()` removes the UI, worker and listeners. A failed import leaves the host alone. A drawing failure restores the wheel. SF12 and Overtone use Canvas on the main thread when OffscreenCanvas transfer is unavailable.

## Source and terms

Unzip licences/stray-signals-source.zip into an empty directory. Run `npm ci` with Node 22 and `npm run release` with Python 3. The archive includes the release tests, build script, pinned esbuild dependency and Kotlin references. The generated ZIP is in dist. The full gallery lives in the [Stray Signals repository](https://github.com/ragesoss/stray-signals/tree/v0.1.0).

The shared player and original code use BSD-2-Clause. SF12 and Overtone adapt [Gȧrt](https://github.com/igr/gart/tree/b1d72bb12787bf58975272a1e7d43d32d7f31dc3) by Igor Spasić under BSD-2-Clause. See manifest.json and licences/stray-signals.txt for the files, changes and notices.

Mode Collapse specifies GPL-3.0-or-later in web/about.html. Both patches use those terms. Keep the GPL text and modification notices with the combined application and make the matching source for the complete modified host available when distributing it. The add-on source ZIP covers the visualizations and patches alone.
