# Version log

One log per design, kept as a Claude Doc (the docs connector; shareable and printable). Every round in which the user tells Claude to adjust according to comments in the workflow, wireframe or prototype adds one entry, so the user can see what each version looked like, what was said about it and what was done.

## When

- The user says to adjust according to comments (made as artifact comments, or in the page as notes), in any of the three artifacts. One entry per such instruction, even when it covers more than one artifact or tab.
- Not for your own edits, and not when the user only asks a question.
- The picture shows the state the comments were made on (before your change); the entry says what was changed.

## Steps

1. **Before the change.** Read the saved state (`persistence.md`) and the comments (`handoff-and-comments.md`). Copy the built page (the HTML you last published, or build it again from the data before editing) and the saved doc as JSON to a scratch folder.
2. **Comments file.** Write `comments.json`, one object per comment you act on:
   ```json
   [ { "n": 1, "view": "list", "target": "list_calendar", "author": "Name", "text": "Make the calendar wider" } ]
   ```
   `view` is the tab id (wireframe), page label (prototype) or left out (workflow, or a comment on the whole design; those go with the first view). `target` is a block id (wireframe, prototype) or feature key (workflow); leave it out when the comment is not about one block. If an artifact comment's anchor is unclear, say which block you chose.
3. **Make the changes** (Steps 3 and 4 of `SKILL.md`), republish, reply in the threads as usual.
4. **Add `change`** to each comment: one short sentence on what you did, or why you did not.
5. **Shoot the old page.**
   ```sh
   node <skill dir>/templates/shoot.mjs wireframe old.html shots --state old-state.json --comments comments.json --prefix v3
   ```
   (`workflow` and `prototype` work the same; the prototype has no saved state.) Per tab or page it writes `v3-<view>.png` (plain) and `v3-<view>-comments.png` (numbered pins on the targets, side list of comments and changes). It needs Node with Playwright and Chromium; in a Claude Code cloud session both are there.
6. **Append the entry** to the log doc (create the doc on the first round: title `<design title>, version log`; follow the docs connector's guide for attaching images). Entry layout:
   - Heading: `v3 · <date> · <artifact> (<tab or page>)`, a link to the artifact, and the snapshot name if one was saved.
   - One or two sentences: what the user asked for.
   - A table: `#`, who, comment, what changed.
   - The annotated picture, then the plain picture under a "Plain" label.
   - Decisions that changed since the last entry, if you read them (kept, later, maybe, dropped).
7. Keep the PNG files too (the plain ones are meant for reuse): in the project folder the user named, or tell the user they are only in the doc.

## Numbering and snapshots

Version numbers count entries in the log (`v1`, `v2`, …), across artifacts. If the user saved a wireframe snapshot (`persistence.md`), put its name in the heading. Do not write snapshots yourself for this.

## Limits

- The claude.ai comment overlay can't be captured; the pins are drawn by `shoot.mjs` from `comments.json`.
- The picture is the page as built from the data plus the saved state; it does not show comments' own threads.
