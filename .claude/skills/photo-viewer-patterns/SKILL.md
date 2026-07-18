---
name: photo-viewer-patterns
description: Express/SQLite/React patterns used in this repo — routing, DB access, thumbnail generation, and frontend state/data-fetching conventions
user-invocable: false
---

# Photo Viewer patterns

Reference knowledge for building features in this codebase. Loads
automatically — not a runnable task.

## Backend (`backend/app.js`)

- **No router, no controllers.** Every route is `app.get`/`app.post`/
  `app.delete` directly in `app.js`, in call order near the bottom of the
  file. New endpoints follow the same flat style — don't introduce
  Express Router, middleware layers, or a routes/ directory.
- **DB access is callback-style `sqlite3`**, not promises. Pattern for reads:
  ```js
  db.all("SELECT ... WHERE x = ?", [param], (err, rows) => {
      if (err) return res.status(500).json({ error: "Database error" });
      res.json(rows);
  });
  ```
  Writes use `db.run`/`db.prepare(...).run(...).finalize(cb)`. Always
  parameterize with `?` — never string-interpolate user input into SQL.
- **Tag normalization** happens once, in `addImageTags`: lowercase, trim,
  strip non `[a-z0-9-\s]`, spaces → hyphens. Any new code path that writes
  tags must reuse this normalization, not reimplement it.
- **File type detection** uses the shared `imageRegex`/`videoRegex` at the
  top of `app.js`. Reuse them; don't add a third way to classify a file.
- **Thumbnails** are generated lazily in `registerFile`/`createThumbnail`,
  keyed by mirroring `IMAGE_DIR`'s relative path structure under
  `THUMBNAIL_DIR`, with video thumbnails always saved as `.jpg`. New thumbnail
  logic should extend `createThumbnail`/`getThumbnailPath`, not add a
  parallel path-computation helper.
- **File watching**: `chokidar` fires `add`/`unlink`; `add` is debounced
  through `waitForFileStability` (polls file size until it stops growing)
  before calling `registerFile`, to avoid indexing a half-copied file. Any
  new "file added" handling must go through the same stability check.

## Frontend (`frontend/src/App.js`)

- **One file, function components, no router, no external state library.**
  All state is `useState` in `App` or a child, passed down via props and
  callback props (`updateTagState`, `onTagsAdded`, etc.) — don't introduce
  Redux/Context/Zustand/React Router for a feature unless the user asks.
- **Data fetching** is plain `fetch` + `.then(r => r.json())` +
  `.catch(console.error)` in `useEffect` or event handlers — no fetch
  library, no query cache. Match this pattern for new API calls.
- **Search state** (`tagSelections`, `selectedMonths`, `selectedYears`) is
  only sent to the server when the user clicks "Search" (`handleSearch`
  builds a `URLSearchParams` and calls `/api/images/filter`) — filtering is
  not live/reactive on every click. Preserve this explicit-search UX unless
  asked to change it.
- **Tag selection model**: a tag's state is one of `"require"` (blue),
  `"include"` (green), `"exclude"` (red), or unset — cycled by left-click,
  cleared by right-click (`SelectableTagContainer`/`SelectableTag`). Reuse
  this component for any new tag-like multi-select UI rather than building a
  new selector.
- **Thumbnails vs full media**: grid view always requests
  `/thumbnails/<relativePath with .jpg>`; the focused view requests the
  original from `/images/<relativePath>`. Keep this split — never load full
  originals into the grid.
