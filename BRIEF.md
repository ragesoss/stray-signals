# Starting brief

[Stray Signals](README.md) · [Choosing a work](CURATING.md) · [Interface](docs/interface.md) · [Hosts](docs/hosts.md)

## The first experience

Open [Glider](https://protonk.github.io/swirl/glider/). Imagine a bass note brightening one travelling light and the guitar answering in the other. Switch from the Ugly Duckling String Band (UD) to Mode Collapse (MC). A rolling synth bass and a bell now play the same two lights. The artist’s rule for where the travellers meet stays intact.

Let the listener choose a work mid-phrase, put it full screen, read its credit and return to their chart or wheel without losing a beat. Keep Stop within reach. Keep the gallery usable on its own, in silence.

## Where to start

1. **Spend time with the originals.** Begin with [three Swirl works, Doors and Pulsr](collection/after-the-note.md). Check the titles and credits with each source. Which gestures belong to the piece? Which should the music leave alone? The collection should be useful even to someone who never installs either player.
2. **Try two lights.** Use plain dots to test [one bass attack from each host](docs/interface.md#one-gesture-in-two-players) in silence. Give the second voice a different light. Then, with permission, connect the pulses to *Glider*. Keep its movement rules and camera. Compare against the unmodified drawing with both pulses at zero.
3. **Play the same work in both hosts.** Add a small adapter in each player. Try a sparse waltz, a busy passage and a long rest. Swapping an artwork should require no edits to the music engine. Try a shared tempo in *In Passing*, a change of focus in *One ant* and travelling lights in *Unrolled*. Keep touch and reduced motion working.
4. **Try a continuous signal with Pulsr.** Its *Borealis* preset already responds to sound. Preserve the wallpaper build where possible and supply its spectrum. Find out which parts of the interface survive a second artist’s renderer before stabilising it.

Keep *Ferrofluid* and *Overtone* in view. For the former, test a small field of stripes turning into dots before committing to a real-time simulation. The latter is a good test of a port from a different language.

## Keeping upstream work intact

Choose the work first. Decide how to run it afterwards.

| What we find | First approach |
| --- | --- |
| An embeddable web sketch | Pin the upstream release. Mount it on a dedicated surface and connect public inputs in a separate adapter. |
| A complete web application | Look for a smaller upstream build. If it assumes its own document, host the reviewed build locally in a separate frame with a narrow message bridge. |
| Source in another language | Try the author’s own build or a browser target such as WebAssembly when practical. Keep the original language if that gives a faithful, maintainable result. |
| A print program, native toolkit or unsuitable runtime | Port the smallest expressive part. Keep a pinned original for comparison when permitted, otherwise keep its exact source reference. Document the correspondence, omissions and artistic changes. |

Preserve the original as a release archive with a verified digest or a checkout at an exact commit. Store the wrapper, musical mappings and any unavoidable patch separately. Never edit the only copy of a source snapshot. Keep a proposed upstream fix independent of our musical interpretation.

For an update, build the old and new revisions with the same inputs. Compare a quiet frame, one gesture and its decay at a fixed size and seed where possible. Check the credits, licences, dependency changes, load cost and behaviour in both hosts. Keep the last good pin until a curator has seen the result. For a port, compare the translated routines with the upstream diff and record which changes you brought over.

## A useful first milestone

A curator can add an unported work without a code change. A listener can switch a working piece on and off in both hosts without interrupting playback. A maintainer can replace one upstream version, repeat the comparison and roll back by restoring its pin. The first release can be small enough to know every piece by name.
