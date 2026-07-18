---
name: project-context
description: Domain concepts, architecture decisions, and codebase research for the photo viewer. Loads automatically for background; run as /project-context [topic] to research a specific area
context: fork
agent: Explore
---

# Project context: Photo Viewer

$ARGUMENTS

If arguments were given above, treat them as a topic to research: explore
the codebase (starting from `backend/app.js`, `frontend/src/App.js`, and
`docs/`) and return structured findings — a short summary, then a bulleted
list of relevant files with line references and one-line explanations of
what's there. Don't propose changes unless asked; this is research only.

If no arguments were given, use the background below.

## Domain

This catalogs photos/videos on a drive attached to a Raspberry Pi (also
acting as NAS) so they can be browsed and tag-searched from any device on
the home network. The motivating problem: photos of the same kids end up
scattered across two parents' phones, making it hard to find "photos of
Kid A around this age" to show the kids. There is no multi-user concept,
no auth, no accounts — it's a single shared household library.

## Key architectural decisions and why

- **Single-file backend/frontend.** The app is small enough that splitting
  into modules/routers/components would add navigation overhead without
  real benefit yet. Revisit only if a specific file becomes hard to work in.
- **SQLite, not a hosted DB.** Runs entirely on the Pi with no network
  dependency; the DB file lives on the same USB drive as the media.
- **Filesystem is the source of truth, DB is an index.** `chokidar` watches
  `IMAGE_DIR` and keeps the `images`/`tags` tables in sync with what's
  actually on disk (`registerFile`/`unregisterFile`/
  `validateDatabaseAndFiles`). Deleting a DB row never deletes a file;
  deleting a file removes its DB row and thumbnail. This asymmetry is
  intentional — the media files are irreplaceable, DB rows are not.
- **Thumbnails are derived, disposable data.** Stored under a separate
  `THUMBNAIL_DIR` mirroring `IMAGE_DIR`'s structure; regenerated on demand
  if missing. Safe to delete the entire thumbnail tree and let it rebuild.
- **Date-taken parsing** first tries to extract a timestamp from common
  camera/phone filename patterns (`PXL_...`, `IMG_...`), falling back to
  file mtime. This means renamed files can get the wrong "date taken" if the
  original filename convention is lost — a known limitation, not a bug to
  silently "fix" by changing fallback behavior without discussion.
- **Tag search has three modes** (require/include/exclude) rather than a
  single free-text search, because the household's actual need is
  narrowing a large shared photo set by combining filters, not full-text
  search.
- **No auth, no HTTPS.** Deliberate: the app's only exposure is the home
  LAN, and the Pi is too weak to want the overhead of hardening it wouldn't
  benefit from.
- **AI tagging is a stated future goal** (see project description) but not
  yet implemented — when it lands, it must run locally on-device or on
  another local-network service; media must never be uploaded to a
  third-party/cloud AI service.

See also: [docs/architecture.md](../../../docs/architecture.md),
[docs/data-flow.md](../../../docs/data-flow.md).
