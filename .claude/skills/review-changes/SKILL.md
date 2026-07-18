---
name: review-changes
description: Review the current changeset (staged + unstaged) for bugs, edge cases, and convention violations before committing
context: fork
---

# Review changes

Run `git diff` and `git diff --cached` to see the full unstaged + staged
changeset. If both are empty, say so and stop.

For each changed file, check:

1. **Data safety** — does any change touch `IMAGE_DIR`, `fs.unlink`,
   `DELETE FROM images`/`DELETE FROM tags`, or file-deletion logic? If so,
   flag it explicitly and verify it can't delete or corrupt an original
   media file, even on error paths (e.g. deleting a DB row before confirming
   a file op succeeded, or vice versa).
2. **Convention drift** — compare against
   [photo-viewer-patterns](../photo-viewer-patterns/SKILL.md),
   [design-system](../design-system/SKILL.md), and `.claude/rules/`:
   callback-style SQLite (not promises), flat routes in `app.js`, tag
   normalization reused (not reimplemented), plain CSS (no new frameworks/
   libraries introduced).
3. **Edge cases** — empty arrays/missing query params on API routes (compare
   to existing routes' validation, e.g. `/api/images/month`'s month-range
   check), race conditions in the file watcher/thumbnail generation, SQL
   parameterization (never string-interpolated user input).
4. **Downstream effects** — does a backend response-shape change break an
   assumption in `App.js` (e.g. `image.relativePath`, `image.id`,
   `image.dateTaken` field names)? Does a new dependency belong given the
   Pi's limited resources?
5. **Formatting** — would `npm run prettier` change this file? (4-space
   indent, 80-char width.)

Report findings grouped by severity: **critical** (data loss, crash,
security), **warning** (convention violation, likely bug), **suggestion**
(style/simplification). Cite `file:line`. If nothing is wrong, say so plainly
instead of inventing minor nitpicks.
