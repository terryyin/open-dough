---
id: SEED-483
status: active
planted: 2026-12-16
planted_during: Terry asked why Claude sessions keep showing "PostToolUse:Bash hook failed"
trigger_when: admitted for a bounded repair
scope: one story
---

# SEED-483 — Ignore non-receipt CI observer lines

<a id="ignore-non-receipt-ci-observer-lines"></a>

### Ignore non-receipt CI observer lines

**Identity:** SEED-483#ignore-non-receipt-ci-observer-lines
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planless"}
```

**Goal:** A Bash tool call whose output merely contains a `CI_OBSERVER ` line
that is not a complete observer receipt no longer fails the CI notification
hook.

**Expected:** The `dough-execute-plan` CI host hook skips any `CI_OBSERVER `
line that does not parse as JSON or names no `directory`. It prints its usual
output and exits 0, so the host shows no hook failure.

**Actual:** The hook throws and exits 1, and Claude Code reports
"PostToolUse:Bash hook failed". In two weeks of local Claude transcripts,
141 failures were `TypeError [ERR_INVALID_ARG_TYPE]: The "paths[0]" argument
must be of type string. Received undefined`: delivery results printed as
`CI_OBSERVER {"requestedSha":…,"target":…}` carry no `directory`. About 30
were `SyntaxError: Unterminated string in JSON`: receipt lines cut short by
commands such as `head -c 2500` of a log.

**Key examples:**

- Bash stdout holds a `CI_OBSERVER` delivery result without `directory`: the
  hook prints `{}` and exits 0.
- Bash stdout holds a truncated `CI_OBSERVER {"directory":"/tmp/…` line: the
  hook prints `{}` and exits 0.
- A complete receipt in the same output still attaches its observer.

**Out of scope:** the hook running after its worktree was retired
(`Cannot find module`).
