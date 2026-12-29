# Stray Signals for Mode Collapse

Stray Signals 0.1.0-rc.1. The player and our study code are available under BSD-2-Clause. The Mode Collapse patch uses GPL-3.0-or-later. SF12 uses [Gȧrt](https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/sf/src/sf/SF12.kt) by Igor Spasić under BSD-2-Clause. Tidal and Epicycle are original studies. See the kit’s manifest.json and licences/stray-signals.txt for the files, changes and full upstream notice.

## Install in a clean checkout

Tested against [Mode Collapse acfe7bf](https://github.com/ragesoss/mode-collapse/tree/acfe7bf0f9795465ee7cb68f090021366aad0f55). Start in the host repository. Set the path to the [release ZIP](https://github.com/ragesoss/stray-signals/releases/tag/v0.1.0-rc.1). The patch adds controls to the existing stage and links credits and editable source from About. The host builds and versions both JavaScript files itself.

```sh
zip=/absolute/path/to/stray-signals-0.1.0-rc.1.zip
kit=$(mktemp -d)
unzip -q "$zip" -d "$kit"
(cd "$kit" && sha256sum -c SHA256SUMS) &&
  git apply --check "$kit/mode-collapse.patch" &&
  git apply "$kit/mode-collapse.patch" &&
  cp "$kit"/web/stray-signals*.js web/ &&
  cp "$kit"/licences/stray-signals* licences/ &&
  python3 tools/build.py
```

Serve the host as usual. Open `/?study=SF12#disco` and press Play. Try Tidal and Epicycle while playing. Wheel should show the same performance immediately. A normal URL keeps the host’s default view. On a phone the Wheel tab contains both views. No microphone, audio connections, remote scripts or extra build packages are needed by the add-on.

To upgrade the same hook, replace the two scripts and both licence files together, then rebuild. To remove the integration, reverse the patch with `git apply -R "$kit/mode-collapse.patch"`, remove the four installed files listed in SHA256SUMS under web and licences, and rebuild.

## Host API

The ES module exports `version`, frozen `studies` and `installModeCollapse(stage, { initialStudy })`. Pass Mode Collapse’s #stagebody element. Installation is idempotent on that element. See mode-collapse.patch for the exact insertion points.

- Call `controls.frame(now, queue)` just before the wheel drains its sorted queue. Use heardNow() in seconds, or null when stopped or awaiting the audible clock. This method reads due events and skips echoes. SF12 uses bass, bassheld, melody, arp and glint. The other two use bass and melody.
- `controls.study` gives the active title or null. `controls.select('Epicycle')` changes study. Null or an unknown title returns to Wheel.
- `controls.dispose()` removes the UI, worker and listeners. A failed import leaves the host alone. A drawing failure restores the wheel. SF12 uses Canvas on the main thread if OffscreenCanvas transfer is unavailable.

## Source and terms

Unzip licences/stray-signals-source.zip into an empty directory. Run `npm ci` with Node 22 and `npm run release` with Python 3. The archive includes the release tests, build script, pinned esbuild dependency and the SF12 references used here. The generated ZIP is in dist. Gallery and other host tools are outside this source subset.

Mode Collapse specifies GPL-3.0-or-later in web/about.html. The patch is for that host and includes context from those files. Keep its GPL text and modification notices with the combined application. For public distribution make the matching source for the complete modified host available as well. The add-on source ZIP covers the visualizations and patch alone.
