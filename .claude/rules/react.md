---
paths: "frontend/src/**/*.js"
---

# React conventions

- Function components only, `useState`/`useEffect` — no class components, no
  external state library (Redux/Zustand/Context API), no router. This is a
  single-page, single-view app; keep it that way unless the user asks to
  change the structure.
- Keep components in `App.js` unless the file becomes genuinely hard to
  navigate — this codebase deliberately avoids a `components/` directory at
  its current size. Ask before splitting files.
- Data fetching is plain `fetch(...).then(r => r.json()).catch(console.error)`
  — no React Query/SWR/axios. Match this pattern for new API calls.
- Derive state during render only in the existing "sync on prop change"
  pattern already used in `FocusView` (compare `prevImage`/`tagsData.forImage`
  against the incoming prop and call `setState` inline) — don't introduce
  `useEffect` + dependency array for the same purpose without a reason.
- Props are passed as plain objects/callbacks, no PropTypes/TypeScript.
  Don't add either unless asked.
- Keep event handlers colocated with the component that owns the state they
  update, matching the existing `handleTagClick`/`handleSearch`/etc. style.
- Persist small client-only UI preferences (e.g. a display toggle) with
  `localStorage`, read directly in `useState`'s initializer — no cookie
  library, no server round-trip. See `hideTags` in `FocusView` for the
  pattern.
