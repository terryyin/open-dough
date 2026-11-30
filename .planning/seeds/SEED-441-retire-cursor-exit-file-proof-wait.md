---
id: SEED-441
status: active
planted: 2026-11-25
planted_during: SEED-440 slice 5 queued the product removal after the exit-file Still-necessary check retired the workaround
trigger_when: selected from the product backlog
scope: one story
---

# SEED-441 — Retire Cursor exit-file proof wait

<a id="retire-cursor-exit-file-proof-wait"></a>

### Retire Cursor exit-file proof wait

**Identity:** SEED-441#retire-cursor-exit-file-proof-wait
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/908-retire-cursor-exit-file-proof-wait/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"eff422c682cf514292e211b9031a63bf88c6c9ab6cdf473eea6d553f64b3ed1c","plan":"837573e06b2361b9b16876d572ce4fb71685ad2cae123fe5e8703fd6c572f94e"}}
```

**Goal.** An agent waiting out a long proof on Cursor uses the host's own
completion handback. On a Cursor agent surface that exposes AwaitShell, that
wait is AwaitShell, or a foreground Shell when the command fits the tool's
time limit.

**Scope.** In the shared wait guidance, the Cursor host path runs the proof in
the foreground when it fits the terminal tool's time limit. Otherwise it
starts the command once in the background and waits with AwaitShell until the
command exits or the caller deadline is reached, repeating that wait only when
the tool returns early. The agent reads the slice clock's exit file for the
recorded proof result once the command has ended.

The until/sleep/exit-file loop remains the blocking wait for a host whose own
facility is unavailable, including a Cursor surface that does not expose
AwaitShell, and remains the Codex fallback when its foreground wait is
unavailable. That preservation is required because the 2026-11-25 review
retired the loop only as the required Cursor path on an AwaitShell surface;
Codex and any host without a native facility still need a durable wait for
the exit or the caller deadline. Claude Code and Codex host instructions stay
as they are. The slice clock, its exit file, and the evidence location stay
the record of the run.

After that guidance change, the active tool-workaround register no longer
lists the Cursor exit-file loop. Git keeps the 2026-11-25 retire review, its
retire disposition, and the next-review trigger: a Cursor agent or AwaitShell
regression that drops durable background wait or exit delivery. The developer
authorized this story to delete only that section from
`docs/maintainer/tool-workarounds.md`. The register stays one file. The
authorization covers this file, this removal, and this story.

**Scope limits.** Installed managed copies under `.agents/skills/` and
`.claude/skills/` update only from a released payload. Claude Code and Codex
wait instructions, the slice clock, publication watches, and CI completion
waits stay as they are. The 2026-11-25 review remains the AwaitShell
retirement evidence; this story adds no live Cursor session. Deadline
selection stays as it is.

**Key examples.**

- A Cursor agent surface exposes AwaitShell. A proof command will outlast the
  foreground window and then exit 42. The agent starts it once in the
  background and waits with AwaitShell. When the command exits, the agent has
  the nonzero status from that wait and from the exit file. The Cursor
  instructions name AwaitShell for that wait.
- The same surface and command are still running when the remaining wait
  budget ends. AwaitShell returns a still-running observation. The agent
  follows the caller's deadline procedure.
- The same surface, and the command fits the foreground limit. The agent runs
  it in the foreground and uses that call's exit status.
- Codex's own foreground wait is unavailable. Its instruction still points at
  the blocking exit-file wait, and that loop remains in the shared guidance.
  Claude Code still starts with `run_in_background` and waits for the
  completion notification.
- The Distribution Cursor path names AwaitShell. The active workaround
  register has no Cursor exit-file entry. The retire disposition and the
  AwaitShell-regression trigger remain in Git.

**Evaluation.** A reader of the Distribution Cursor bullet can follow a
nonzero completion and a deadline expiry through AwaitShell or a foreground
Shell. Claude Code and Codex bullets stay unchanged. The active register has
no Cursor exit-file entry.

**Source.** Queued from [SEED-440](https://github.com/terryyin/open-dough/blob/e5dd182939036cacfad9c6ca9c432ad4361ae365/.planning/seeds/SEED-440-recheck-cursor-workarounds.md#recheck-cursor-workarounds)
slice 1 retire disposition. Evidence:
[tool-workarounds — Cursor exit-file proof wait](https://github.com/terryyin/open-dough/blob/e2a32b9249e8134865cb2b80d26e75a7ec41b4cf/docs/maintainer/tool-workarounds.md#cursor-exit-file-proof-wait)
(2026-11-25 review) and worktree evidence `slice1-full-report.md`,
`slice1-awaitshell-receipts.txt`, `slice1-nonzero.exit`,
`slice1-deadline-terminal.txt` under the SEED-440 execution checkout.
