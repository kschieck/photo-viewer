# Security

This app is intentionally local-network-only; it relies on the LAN boundary
for access control. Do not add auth, HTTPS/TLS, rate limiting, CSRF
protection, or other internet-facing hardening — it adds load the Pi doesn't
need for a threat model that doesn't apply here. Push back if asked to add
it without a stated reason the network boundary changed.

What still matters regardless of network trust:

- **Always parameterize SQL.** Never string-interpolate request input
  (query params, body fields) into a SQL string, even for dynamically-built
  `IN (...)` clauses — build placeholders, bind values.
- **Never let request input control a filesystem path outside
  `IMAGE_DIR`/`THUMBNAIL_DIR`.** Any new code that builds a path from
  `req.params`/`req.query`/`req.body` must stay within those directories
  (path traversal via `../` in a filename would otherwise reach arbitrary
  files on the Pi).
- **Data safety over defensive coding.** The overriding constraint on this
  project is that files under `IMAGE_DIR` must never be lost — see the
  "Never do X" list in [CLAUDE.md](../../CLAUDE.md). Treat any change that
  deletes, moves, or overwrites a file under `IMAGE_DIR` as high-risk: call
  it out explicitly before implementing, even if requested directly.
- **No secrets in this codebase.** There's no auth, no API keys, no `.env` —
  don't introduce one for a "quick config" without asking; hardcoded
  constants at the top of `app.js` are the established pattern for
  Pi-specific settings.
- **Media never leaves the device.** No outbound calls to third-party APIs
  with image/video data or metadata, now or when AI tagging is added later.
