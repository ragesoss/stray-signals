# Glider and In Passing · Protonk · Swirl

[Source at aab62f1](https://github.com/Protonk/swirl/tree/aab62f196be4e58316e2a9b581eed201a264a4e2/site) · [Glider](https://protonk.github.io/swirl/glider/) · [In Passing](https://protonk.github.io/swirl/) · [MIT licence · Adam Hyland](LICENSE)

The files in `site/` are the pinned scripts, including the original page controllers for comparison. Verify them with `sha256sum -c SHA256SUMS` in this directory. No external images, fonts or audio are bundled.

Run `python3 release/swirl.py` from the project root to generate `swirl.js`. It joins the browser scripts in module scope, drops CommonJS bindings, passes the host dimensions to Drawing and takes the ruler drawing from Quartet. Impression and the ruler read a time for each pencil so one can escape the shared clock. The build checks the generated module against the pinned inputs.

Stray Signals supplies the host timeline, captions, layout, note accents and optional pitch rules in `art.js`. Glider keeps the queue, integer arithmetic, ruler, meeting and release. In Passing keeps the original cameras, meshes, depth, walks, writing, rubbing and simultaneous start. The host can enlarge a sheet and follow a pencil. The original page’s free camera gestures and page navigation stay on Protonk’s site.

The experimental variations belong to Stray Signals. An unexpected pitch can turn a guest at a meeting, mirror the survivor into a pair or move one pencil off the shared clock. The default score leaves these variations disabled. See the browser API guide for the signal contract. The tests in `swirl.test.js` check both openings against [Glider’s notes](https://github.com/Protonk/swirl/blob/aab62f196be4e58316e2a9b581eed201a264a4e2/notes/GLIDER.md) and the returns at 60 and 120 moves against [the quartet notes](https://github.com/Protonk/swirl/blob/aab62f196be4e58316e2a9b581eed201a264a4e2/notes/QUARTET.md).
