---
name: design-system
description: UI/CSS conventions used in frontend/src/styles.css — no component library, plain CSS, simple and lightweight by design
user-invocable: false
---

# Design system

There is no component library, CSS framework, theme system, or design
tokens. UI is intentionally minimal — keep it that way; don't introduce
Tailwind/MUI/styled-components/CSS variables for theming unless asked.

See [reference.md](reference.md) for the full inventory of existing classes.

## Conventions

- All styles live in `frontend/src/styles.css`, selected by element id
  (unique elements like `#images`, `#focused-view`) or class (repeated/
  reusable elements like `.tag`, `.image-container`). Follow this
  id-vs-class split for new elements.
- Font is system default (`Arial, sans-serif` on `#root`) — no web fonts,
  no font loading.
- Color is used functionally, not decoratively: blue = required tag, green =
  include tag, red = exclude tag, grey = tag already applied to the focused
  image. Reuse these semantics — don't repurpose the palette for unrelated
  UI states.
- Layout is CSS grid for the thumbnail wall (`#images`, `auto-fit`,
  `minmax(133px, 1fr)`) and flexbox/absolute-position for overlays
  (`#focused-view`, `.nav-buttons`, `#add-tags-form`). No layout library.
- The focused/lightbox view (`#focused-view`) is a full-viewport overlay with
  `position: fixed`, dark semi-transparent background, and absolutely
  positioned controls layered on top — follow this pattern for any new
  modal/overlay UI rather than adding a modal library.
- Thumbnails are square-cropped via `.image-container` (fixed 133px box,
  `overflow: hidden`, child `img` uses `object-fit: cover`); the focused view
  uses `object-fit: contain` instead so nothing is cropped. Keep this
  distinction — crop in the grid, never crop in the focused view.

## Do

- Keep new UI to plain CSS classes/ids in `styles.css`.
- Reuse `.tag`/`.nav-buttons`/`.expandable` patterns for anything
  tag-like, navigation-like, or collapsible.
- Keep the UI usable on a phone screen at arm's length (this is used to show
  photos to kids) — large tap targets, no hover-only affordances.

## Don't

- Don't add a CSS-in-JS library, CSS modules, Tailwind, or a component
  library.
- Don't add animation/transition libraries — CSS transitions only, and only
  if actually needed.
- Don't add dark mode / theming infrastructure unless asked.
