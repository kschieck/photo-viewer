# CSS class/id inventory (`frontend/src/styles.css`)

| Selector | Purpose |
|---|---|
| `#root` | App shell: font, flex column, centered |
| `#images` | Thumbnail grid (CSS grid, auto-fit 133px columns) |
| `.image-container` / `.image-container img` | Single thumbnail tile, square-cropped via `object-fit: cover` |
| `#focused-view` | Full-viewport lightbox overlay for a selected image/video |
| `#focused-view .img-wrapper` | Media area inside the lightbox, `object-fit: contain` |
| `#focused-title` | Filename + date overlay, top of lightbox |
| `#focused-view .tags` | Tag chips shown under the media in the lightbox |
| `#add-tags-form` | Fixed-position form at the bottom of the lightbox for adding tags |
| `.nav-buttons` / `#prev` / `#next` | Prev/next controls, absolutely positioned on either side of the lightbox |
| `#close-focused-view` | Close button, top-right of the lightbox |
| `.tag` | Base tag chip style |
| `.tag.require` | Blue — tag is a required filter |
| `.tag.include` | Green — tag is an include filter |
| `.tag.exclude` | Red — tag is an exclude filter |
| `.greyback` | Grey — tag already applied to the focused image (in lightbox tag list) |
| `.form-group` | Wrapper for a `SelectableTagContainer` |
| `.expandable` / `.expandable-content` | "More v" collapsible section (used for Months/Years) |
| `.manual-collapse` | Zero-size utility, used to force-collapse an expandable section |
