# Choosing a work

[Stray Signals](README.md) · [Our approach](BRIEF.md) · [Programme notes](docs/usage.md#read-the-collection)

A piece earns its place when you can point to something worth watching. A still image, a handmade machine and a sketch written in an unfamiliar language are all welcome. A work can stay in the collection as a link indefinitely.

To suggest a work, [open an issue](https://github.com/ragesoss/stray-signals/issues/new) with the maker’s name, a link to the original and a moment worth watching. A suggestion for what the music might do is welcome too.

## Make a selection

1. **Go to the maker.** Follow a repost back to the original. Use the name the artist publishes under. Prefer a durable link they control. Keep the discovery link when it adds context.
2. **Describe one moment.** What catches your eye on the second look? Give the next visitor something specific to look for.
3. **Choose its neighbours.** A piece that sits still can be the right thing to follow a very busy one. Give the selection a question and an order.
4. **Imagine a performance.** Pick one thing the music might move and one thing it should leave alone. What happens in a rest? Write the idea as a proposal. Leave it open if the work already says enough.

Add a Markdown note under `collection/` and link new programmes from the [reading list](docs/usage.md#read-the-collection). Group works in a programme or give a work a page of its own. A new selection can point to an existing note. No build required.

```markdown
## Title

**Artist** · [Original](URL) · [Where we found it](URL)

Describe the moment that earned this work a place.

**Try** one possible relationship to a live signal.

**Source** · Link to the artist’s code if known. Record what we can use and what is still uncertain.
```

## When a piece becomes playable

Keep the artist’s title, credit and original link visible in the picker and in the notes. Name the adapter or port author separately. Say exactly what changed. Offer a way back to the original.

Use `adaptation` when the study draws on the artist’s source. Use `interpretation` for an independent implementation of a published rule. Compare [SF12](upstream/gart/README.md#comparison) with [Substrate](collection/substrate.md). In both cases the original artist gets a byline. When the work has several sources, distinguish the original idea, the algorithm and the particular code the study runs.

When a study enters the kit, add [a placard](placards.js) for it and for each pattern and collection it brings in. Start with something the viewer can see. Explain the rule that produces it using the source, then describe the musical response separately. Link a date to the artist’s record of the work or to a dated revision of the relevant code. Use the [matching date kind](release/README.md#placards) and leave the date null when the evidence runs out.

Make the code easy to find. Record each selected source file and its pinned link in the [release selection](release/selection.json). Update [the code credit generator](release/credits.py) for new languages or source layouts. Run `python3 release/credits.py` after changing a sketch or adapter, then check the [counts and scope](release/README.md#code-credits) with `npm test`. Run `python3 release/credits.py --check` to check for stale counts without rewriting the files.

Follow the [licensing checklist](LICENSING.md#adding-a-work) for each host. Before distributing anything, record the licence or permission for the code, images, fonts, shaders and any preview separately. Keep the required notices with the build. When in doubt, keep the link and omit the copy. A link in the collection never causes the player to run remote code.

Keep one small record beside the adaptation. Include the source URL and immutable revision or release digest, entry point, build command and tool versions, local changes, assets included, credits, permission evidence and a check against the original. See [keeping upstream work intact](BRIEF.md#keeping-upstream-work-intact).

## Showing a selection in the browser

For an existing programme, follow the Markdown template above with a blank line between each paragraph. Start the credit line with the artist in bold. The first HTTP or HTTPS link opens from the gallery. The observation is required and the performance idea can wait.

For a new programme, add its filename and default type (`Motion` or `Prints`) to [collection/index.json](collection/index.json). Use `prints` for a list of print titles in a mixed selection and `artist` for a shared credit when each entry starts with a link. The browser reads headings at levels two and three, bold text and simple links. Refresh to check the result.
