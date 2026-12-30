# Data flow

## Ingestion pipeline

```
File appears/changes under IMAGE_DIR
  -> chokidar "add" event
  -> waitForFileStability (poll size until it stops growing)
  -> registerFile
       -> createThumbnail (sharp for images, ffmpeg for videos)
       -> INSERT INTO images (relativePath, dateTaken)  [if not already present]
       -> addImageTags(id, folderNames + typeTags)        [tags from folder path]

File removed from IMAGE_DIR
  -> chokidar "unlink" event
  -> unregisterFile
       -> delete thumbnail file
       -> DELETE FROM images WHERE relativePath = ?  (tags cascade-delete)
```

`dateTaken` is parsed from filename convention
(`PXL_YYYYMMDD_HHMMSS...` / `IMG_YYYYMMDD_HHMMSS`) first, falling back to
file mtime.

## Models

**`images`**: `id`, `relativePath` (unique, relative to `IMAGE_DIR`),
`dateTaken` (ISO string).

**`tags`**: `id`, `imageId` (FK, cascade delete), `tag` (normalized:
lowercase, trimmed, `[a-z0-9-\s]` only, spaces → hyphens), `dateAdded`.

## API contracts (`backend/app.js`)

| Route | Purpose | Key params |
|---|---|---|
| `GET /api/images/date-range` | images between two dates | `startDate`, `endDate` |
| `GET /api/images/month` | images taken in a given month, any year | `month` (1-12) |
| `GET /api/images/tags` | images matching any of given tags | `tags` |
| `GET /api/images/filter` | combined tag + date filter (main search) | `includeTags`, `excludeTags`, `requiredTags`, `selectedMonths`, `selectedYears` — all comma-separated |
| `GET /api/images/:id/tags` | tags for one image | — |
| `POST /api/images/:id/tags` | add tags to an image | body `{ tags: string[] }` |
| `DELETE /api/images/:id/tags` | remove one tag from an image | body `{ tag: string }` |
| `GET /api/tags` | all distinct tags, most-used first | — |
| `GET /api/images/no-tags` | images with zero tags | — |
| `GET /api/images/date-audit` | images with a suspect `dateTaken`, each with an `issue`: `invalid-date`, `filename-not-parsed` (used mtime) or `filename-mismatch` | — |

All list responses are raw JSON arrays of `images` rows (or derived shapes)
— no envelope. The frontend serves thumbnails from
`/thumbnails/<relativePath-with-.jpg>` and originals from
`/images/<relativePath>`, both served as Express static directories.

## Frontend consumption

`App.js`'s `handleSearch` builds a `URLSearchParams` from the current tag/
month/year selections and calls `/api/images/filter` only when the user
clicks "Search" — filtering is not reactive on every selection change.
