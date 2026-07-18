# Conventions

Full detail lives in `.claude/rules/`; this is a summary/index.

- **Code style**: 4-space indent, 80-char width, double quotes, named
  function declarations. See [.claude/rules/code-style.md](../.claude/rules/code-style.md).
- **API design**: flat routes in `app.js`, `{ error }` JSON error shape,
  explicit param validation, comma-separated multi-value query params,
  parameterized SQL. See [.claude/rules/api-design.md](../.claude/rules/api-design.md).
- **Database**: callback-style `sqlite3`, inline/idempotent schema, no
  migrations, `images` table is a filesystem index not a source of truth.
  See [.claude/rules/database.md](../.claude/rules/database.md).
- **React**: function components, `useState` only, plain `fetch`, no
  router/state library. See [.claude/rules/react.md](../.claude/rules/react.md).
- **Security/data-safety**: no auth/HTTPS (LAN-only by design), always
  parameterize SQL, never risk files under `IMAGE_DIR`. See
  [.claude/rules/security.md](../.claude/rules/security.md).
- **Testing**: none in use, none wanted at this size. See
  [.claude/rules/testing.md](../.claude/rules/testing.md).

For codebase-specific patterns (tag normalization, thumbnail path
computation, the tag-selection UI model), see the
[photo-viewer-patterns](../.claude/skills/photo-viewer-patterns/SKILL.md)
and [design-system](../.claude/skills/design-system/SKILL.md) skills.
