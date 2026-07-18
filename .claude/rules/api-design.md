---
paths: "backend/app.js"
---

# API design

- All routes live directly in `app.js`, defined with `app.get`/`app.post`/
  `app.delete` — no Router, no controller/service split. New endpoints
  follow the same flat pattern, placed near the other `/api/...` routes.
- Error responses are always `res.status(NNN).json({ error: "..." })`; log
  the underlying error with `console.error` first when it's a server-side
  failure (500), but don't leak the raw error message to the client.
- Validate required query/body params explicitly and return 400 with a
  specific message before doing any work — follow the existing pattern in
  `/api/images/month` (`isNaN`, range check) and the tags endpoints
  (`Array.isArray` checks).
- List endpoints return raw arrays of DB rows as JSON (no envelope/
  pagination wrapper) — keep this shape consistent so the frontend's
  `.then(r => r.json())` assumptions keep working.
- Multi-value filters arrive as comma-separated query strings (see
  `/api/images/filter`: `includeTags`, `excludeTags`, `selectedMonths`,
  etc.) and are split with `.split(",")` — follow this convention for new
  filter params rather than repeated query keys or JSON-encoded arrays.
- Always parameterize SQL with `?` placeholders — never string-interpolate
  request input into a query, including dynamically-built `IN (...)`
  clauses (build the placeholder string, pass values as bound params, as
  the existing filter endpoint does).
