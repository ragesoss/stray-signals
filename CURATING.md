# Choosing a work

[Stray Signals](README.md) · [First selection](collection/after-the-note.md)

A piece earns its place when you can point to something worth watching. A still image, a handmade machine and a sketch written in an unfamiliar language are all welcome. A work can stay in the collection as a link indefinitely.

## Make a selection

1. **Go to the maker.** Follow a repost back to the original. Use the name the artist publishes under. Prefer a durable link they control. Keep the discovery link when it adds context.
2. **Describe one moment.** What catches your eye on the second look? Give the next visitor something specific to look for.
3. **Choose its neighbours.** A piece that sits still can be the right thing to follow a very busy one. Give the selection a question and an order.
4. **Imagine a performance.** Pick one thing the music might move and one thing it should leave alone. What happens in a rest? Write the idea as a proposal. Leave it open if the work already says enough.

Add a Markdown note under `collection/` and link it from the [index](README.md). Group works in a programme or give a work a page of its own. A new selection can point to an existing note. No build required.

```markdown
## Title

**Artist** · [Original](URL) · [Where we found it](URL)

Describe the moment that earned this work a place.

**Try** one possible relationship to a live signal.

**Source** · Link to the artist’s code if known. Record what we can use and what is still uncertain.
```

## When a piece becomes playable

Keep the artist’s title, credit and original link visible in the picker and in the notes. Name the adapter or port author separately. Say exactly what changed. Offer a way back to the original.

Follow the [licensing checklist](LICENSING.md#adding-a-work) for each host. Before distributing anything, record the licence or permission for the code, images, fonts, shaders and any preview separately. Keep the required notices with the build. When in doubt, keep the link and omit the copy. A link in the collection never causes the player to run remote code.

Keep one small record beside the adaptation. Include the source URL and immutable revision or release digest, entry point, build command and tool versions, local changes, assets included, credits, permission evidence and a check against the original. See [keeping upstream work intact](BRIEF.md#keeping-upstream-work-intact).

## Showing a selection in the browser

For an existing programme, follow the Markdown template above with a blank line between each paragraph. Start the credit line with the artist in bold. The first HTTP or HTTPS link opens from the gallery. The observation is required and the performance idea can wait.

For a new programme, add its filename and default type (`Motion` or `Prints`) to [collection/index.json](collection/index.json). Use `prints` for a list of print titles in a mixed selection and `artist` for a shared credit when each entry starts with a link. The browser reads headings at levels two and three, bold text and simple links. Refresh to check the result.
