# Photo Viewer

Self-hosted photo/video catalog + tagging app for a home network. Backend watches
a directory on a drive, indexes files into SQLite, generates thumbnails, and
serves them to a React client. Runs on a Raspberry Pi Zero (slow CPU, USB
storage) on a local network only — not exposed to the internet.

## Commands

Run from repo root unless noted.

- `npm run build` — full production build via gulp (installs deps, builds
  frontend, assembles `build/`, zips `deployment.zip`)
- `npm run build-no-zip` — same, without the zip step
- `npm run prettier` — format `backend/**/*.js` and `frontend/**/*.js`
- `cd backend && npm start` — run the Express server directly (`node app.js`)
- `cd frontend && npm start` — run the CRA dev server (proxies to backend)
- `cd frontend && npm run build` — production frontend build only

No test suite exists (`test` script was removed as unused CRA boilerplate — do
not add one unless asked). No lint step beyond Prettier. No CI/CD.

## Architecture

- `backend/app.js` — single-file Express server. Owns everything: SQLite
  schema/queries, `chokidar` directory watcher, thumbnail generation
  (`sharp` for images, `fluent-ffmpeg` for video), and the REST API. Static
  file serving for `/images`, `/thumbnails`, and the built frontend.
- `frontend/src/App.js` — single-file React app. All components
  (tag selection, image grid, focused image view, tag editing) live here;
  no router, no state management library, no CSS framework.
- `frontend/src/styles.css` — all styling, plain CSS with class/id selectors.
- `gulpfile.js` — packages frontend + backend into `build/` and zips for
  deployment to the Pi.

Storage paths (`IMAGE_DIR`, `THUMBNAIL_DIR`, `DATABASE_PATH`) are hardcoded
absolute Linux paths in `app.js` for the target Pi — this is intentional, not
an oversight.

## Conventions

Code style, API design, database, React, and testing conventions live in
`.claude/rules/` (loaded automatically for the file types they cover) and
in the `photo-viewer-patterns`/`design-system` skills (loaded automatically
for feature/UI work) — don't restate them here, read those when touching
matching files.

- Frontend has no build-time env config — the client is served from the same
  Express app it talks to, so relative `fetch("/api/...")` paths are correct
  as-is; don't introduce `.env` / base-URL plumbing.

## Never do X, do Y

Data-safety and security rules (never risk files under `IMAGE_DIR`, never
add auth/HTTPS/hardening, never call external APIs with media data) are in
`.claude/rules/security.md`, always loaded — treat it as part of this file.

- Never add heavy dependencies, background workers, or synchronous
  full-directory scans without paging — the target device is a Raspberry Pi
  Zero; assume it is CPU- and I/O-constrained.
- Never switch the backend to `better-sqlite3` or another driver, or refactor
  `app.js` into multiple files, without asking first — it's a deliberate
  single-file structure for this project's size.

## Working with this repo

- Outline which subagents and skills you intend to use (if any) at the start
  of every plan, before implementing.
- If an approach requested seems wrong (especially anything touching file
  deletion, `IMAGE_DIR`, or the database schema), say so and propose an
  alternative rather than implementing it as asked.
- If you discover an undocumented pattern or convention while working, propose
  a specific addition to this file rather than only applying it silently.

## Subagents

- `code-reviewer` — review a changeset for bugs, convention drift, and
  security/data-safety issues before committing.
- `librarian` — update `docs/` and the `project-context` skill after a
  feature lands.
- `harness-expert` — audit this Claude Code harness itself for efficiency.
- `cursor-expert` — sync `.cursor/rules/` from `.claude/rules/` and this file.

## Skills

- `photo-viewer-patterns` — Express/React/SQLite patterns used in this repo;
  loads automatically when building features.
- `design-system` — UI/CSS conventions in `styles.css`; loads automatically
  for UI work.
- `project-context` — background on domain concepts and architecture; also
  runnable as `/project-context [topic]` to research a specific area.
- `review-changes` — reviews the current diff before commit.
- `claude-code-best-practices` — reference used only by `harness-expert`.
- `cursor-best-practices` — reference used only by `cursor-expert`.

## Compaction priorities

When compacting, always preserve: the list of modified files, active test/
build commands in use this session, the current implementation plan, and any
constraints or decisions made during this session (especially anything about
`IMAGE_DIR` safety or scope decisions the user made explicitly).
