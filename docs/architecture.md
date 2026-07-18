# Architecture

## Overview

Single Express backend + single React frontend, deployed as one bundle to a
Raspberry Pi. The backend both serves the API and the built frontend's
static files.

```
backend/app.js        Express server: routes, SQLite, file watcher, thumbnails
frontend/src/App.js   React app: grid view, tag search, focused/lightbox view
frontend/src/styles.css  All CSS
gulpfile.js            Builds frontend, bundles with backend, zips for deploy
```

## Backend (`backend/app.js`)

One file, four responsibilities:

1. **File watching** — `chokidar` watches `IMAGE_DIR`. New files are
   debounced via `waitForFileStability` (polls size until stable) before
   being registered; removed files are unregistered.
2. **Indexing** — `registerFile`/`unregisterFile` keep the `images`/`tags`
   SQLite tables in sync with what's on disk. The filesystem is the source
   of truth; the DB is a queryable index of it.
3. **Thumbnails** — `createThumbnail` generates a thumbnail (via `sharp` for
   images, `fluent-ffmpeg` for the first frame of videos) under
   `THUMBNAIL_DIR`, mirroring `IMAGE_DIR`'s relative path structure.
4. **API** — flat `/api/images/*` and `/api/tags` routes for querying by
   date range, month, tag combination, and for managing tags on an image.

## Frontend (`frontend/src/App.js`)

One file, all function components:

- `App` — top-level state (tag filter selections, date filters, results,
  focused image) and the "Search" action that calls
  `/api/images/filter`.
- `SelectableTagContainer`/`SelectableTag` — the require/include/exclude
  tag-chip selector, reused for tags, months, and years.
- `FocusView`/`AddTagForm` — the lightbox view for a single image/video,
  with its own tag list fetch and add/remove tag actions.

## Deployment

`gulpfile.js`'s `default` task: cleans `build/`, runs `npm install && npm
run build` in `frontend/`, copies the frontend build into
`build/public`, copies backend source (minus `node_modules`) into
`build/`, zips the result as `deployment.zip`. The zip is copied to the Pi
and its backend dependencies installed there with `npm install --production`.
