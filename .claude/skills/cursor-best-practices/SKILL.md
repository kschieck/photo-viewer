---
name: cursor-best-practices
description: Best practices for Cursor rules — .cursor/rules/ structure, YAML frontmatter activation modes, and keeping Cursor in sync with Claude Code
disable-model-invocation: true
---

# Cursor configuration best practices

Reference for `cursor-expert`. Not loaded during normal development.

## `.cursor/rules/*.mdc` structure

Each rule file has YAML frontmatter controlling when it loads:

```yaml
---
description: One-line summary (used for Agent Requested matching)
globs: "backend/**/*.js"
alwaysApply: false
---
```

## Activation modes

- **Always Apply** (`alwaysApply: true`, no `globs`) — loaded on every
  request. Use only for genuinely universal rules (this project's
  `security.md` equivalent).
- **Auto Attached** (`alwaysApply: false`, `globs` set) — loaded whenever a
  matching file is in context. Maps directly to a Claude Code rule's
  `paths:` frontmatter — use the same glob patterns so behavior matches.
- **Agent Requested** (`alwaysApply: false`, no `globs`, has a good
  `description`) — the agent decides whether to pull it in based on the
  description. Use for framework/pattern guidance that's relevant to a task
  rather than a file type (e.g. general architectural conventions).

## Keeping Cursor in sync with Claude Code

- Each `.claude/rules/*.md` file should map to one `.cursor/rules/*.mdc`
  file with the same base name and equivalent scoping: unscoped Claude Code
  rules → Always Apply; `paths:`-scoped rules → Auto Attached with the same
  globs.
- Claude Code's `user-invocable: false` skills (background knowledge that
  auto-loads for Claude, e.g. framework/pattern or design-system skills)
  also need a `.cursor/rules/*.mdc` counterpart — Cursor has no equivalent
  auto-load mechanism, so without one that knowledge is invisible in
  Cursor. Map these to Agent Requested (no `globs`, rely on `description`),
  content translated and short, linking back to the source skill for
  detail. Skip `disable-model-invocation: true` skills (expert-only
  references, e.g. this skill itself) and task-runner skills
  (`context: fork`) — neither has a Cursor equivalent worth building.
- Content should be translated, not copy-pasted verbatim — Cursor rules tend
  to be read more literally by the model, so keep bullets short and
  imperative.
- CLAUDE.md content generally doesn't need a direct Cursor equivalent unless
  it encodes a hard rule (data-safety, security) rather than project
  orientation — Cursor has its own project-context mechanisms.
- Re-run this sync any time `.claude/rules/`, a background-knowledge skill,
  or CLAUDE.md's "Never do X" section changes, so the two harnesses don't
  drift apart.
