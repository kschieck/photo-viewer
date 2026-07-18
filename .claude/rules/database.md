---
paths: "backend/app.js"
---

# Database

SQLite via the callback-style `sqlite3` driver. No ORM, no query builder, no
migration tool/files.

- **Schema lives inline** in the `createTables` string in `app.js`, run with
  `CREATE TABLE IF NOT EXISTS` on every startup — there is no migration
  system. Schema changes must stay additive/idempotent (new nullable
  columns, new tables) so re-running startup on an existing DB never fails
  or loses data. A destructive schema change (dropping/renaming a column)
  needs an explicit plan for migrating existing rows — don't just edit the
  `CREATE TABLE` string and assume it applies to existing databases.
- **Two tables only**: `images` (one row per file, keyed by unique
  `relativePath`) and `tags` (many-to-one to `images`, `ON DELETE CASCADE`).
  Keep this shape — don't normalize tags into a separate join table with a
  `tag_names` table unless there's a concrete reason (e.g. tag rename/merge
  feature).
- **Callback style throughout** (`db.get`/`db.all`/`db.run`/`db.prepare`) —
  don't mix in a promise-based wrapper (e.g. `sqlite`) for new queries; match
  the existing style so error handling stays consistent.
- **Always parameterize** with `?` placeholders (see [api-design.md](api-design.md),
  [security.md](security.md)).
- **The `images` table is an index of the filesystem, not the source of
  truth** — `relativePath` must always correspond to a real file under
  `IMAGE_DIR`. Never insert an `images` row without a backing file, and
  never treat deleting an `images` row as a way to "remove" a file — file
  deletion happens on disk (outside Claude's remit) and the watcher's
  `unlink` handler removes the row as a consequence, not the other way
  around.
