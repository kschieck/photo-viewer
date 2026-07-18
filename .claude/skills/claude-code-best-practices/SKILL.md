---
name: claude-code-best-practices
description: Best practices for configuring Claude Code — CLAUDE.md optimization, subagents, skills, hooks, rules, and progressive disclosure
disable-model-invocation: true
---

# Claude Code harness best practices

Reference for `harness-expert`. Not loaded during normal development.

## CLAUDE.md

- It is always-loaded context — every line costs tokens on every turn. Keep
  it under ~500 lines and ruthlessly cut anything derivable by reading code
  (file layout, language conventions, dependency versions).
  It should read like a table of contents plus the handful of facts a new
  contributor couldn't infer from the repo: exact commands, hard "never do
  X" rules, and pointers to where more detail lives (rules/skills/agents).
- Prefer short, declarative "do X / never do Y, do Z instead" bullets over
  prose explanations — Claude follows imperative rules more reliably than
  narrative justification, and they're cheaper.
- Don't duplicate content that lives in a rule, skill, or agent file —
  reference it by name instead. Duplication is the most common way CLAUDE.md
  files bloat past usefulness and drift out of sync.

## Progressive disclosure

- **CLAUDE.md**: always loaded — lean, stable, rarely-changing facts only.
- **Rules** (`.claude/rules/*.md`): loaded conditionally via glob-scoped
  frontmatter `paths:` — put anything specific to a file type/directory here
  instead of CLAUDE.md, so it only costs tokens when relevant files are
  touched. Leave `paths` unscoped only for genuinely universal rules
  (security is the canonical example).
- **Skills** (`.claude/skills/*/SKILL.md`): on-demand reference or
  task-runners. `user-invocable: false` skills load automatically when
  Claude judges them relevant to the task — use for background/pattern
  knowledge. `disable-model-invocation: true` skills never auto-load — use
  for content that only a specific agent should pull in deliberately.
  Keep SKILL.md itself under ~500 lines; push large reference tables/data
  into supporting files in the same directory and link to them, so they're
  only read when actually needed.
- **Subagents** (`.claude/agents/*.md`): run in an isolated context window
  and don't pollute the main conversation with their intermediate work —
  use for anything read-heavy (review, research, audits) where only the
  final conclusion matters to the parent conversation.

## Subagents

- Restrict tools to the minimum needed — read-only agents (reviewers,
  auditors) should get `Read, Grep, Glob` (+ `Bash` only if they must run
  read-only commands like `git diff`), never `Edit`/`Write`, so their output
  is trustworthy as an independent check.
- Use `model: inherit` for agents whose task is proportional in difficulty
  to the main conversation's — avoids hardcoding a model choice that goes
  stale.
- Reference skills via the agent's `skills:` frontmatter instead of pasting
  their content into the agent's system prompt.
- Don't restate CLAUDE.md content in an agent's prompt — agents inherit it
  automatically. Only add what's specific to that agent's job.

## Hooks

- Add hooks sparingly — every hook runs on every matching event, so an
  over-broad matcher (e.g. `PostToolUse` on all tools instead of
  `Write|Edit`) or an unscoped shell command (formatting every file instead
  of just changed-extension files) wastes time/tokens on every edit.
  Prefer one well-scoped hook over several overlapping ones.

## Signs a harness needs attention

- CLAUDE.md over ~500 lines, or containing content that duplicates a rule/
  skill/agent.
- A rule with no `paths:` scoping that isn't genuinely universal.
- A skill over ~500 lines that could push detail into a supporting file.
- An agent with write tools that only ever reads and reports.
- CLAUDE.md referencing an agent/skill that no longer exists, or omitting
  one that does.
