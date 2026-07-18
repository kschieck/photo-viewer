---
paths: "backend/**/*.js", "frontend/src/**/*.js"
---

# Code style

- 4-space indent, no tabs, 80-char print width — matches `.prettierrc`. Run
  `npm run prettier` after edits instead of hand-matching spacing.
- Double quotes for strings (existing code is consistent about this;
  Prettier will not rewrite quote style on its own here since no
  `singleQuote` override is set — match what's already there).
- Prefer named `function foo() {}` declarations for top-level functions
  (as used throughout `app.js` and `App.js`) over `const foo = () => {}` for
  anything that isn't a short inline callback.
- No semicolon-free style — existing code always terminates statements with
  `;`; keep it that way (Prettier default).
- Comments are sparse and only explain non-obvious intent (e.g. why a regex
  matches a particular filename convention) — don't add comments that
  restate what the code does.
