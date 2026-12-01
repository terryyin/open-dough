# Retire Cursor exit-file proof wait

**Source:** [Retire Cursor exit-file proof wait](../../seeds/SEED-441-retire-cursor-exit-file-proof-wait.md#retire-cursor-exit-file-proof-wait)
**Identity:** SEED-441#retire-cursor-exit-file-proof-wait

## Goal and scope

An agent waiting out a long proof on a Cursor surface that exposes AwaitShell
uses AwaitShell, or a foreground Shell when the command fits the tool's time
limit. The seed owns the goal, scope, scope limits, and key examples.

The until/sleep/exit-file loop stays the blocking wait for a host whose own
facility is unavailable, including the Codex fallback. Claude Code and Codex
host instructions stay as they are. Installed copies under `.agents/skills/`
and `.claude/skills/` stay untouched.

## Existing solution and direction

PFE: the wait an agent uses is already
[wait-for-proof.md](../../../Distribution/src/skills/dough-execute-plan/references/wait-for-proof.md)
under By host. The slice clock's exit file remains the recorded result in that
same guidance, in
[proof-evidence.md](../../../Distribution/src/skills/dough-execute-plan/references/proof-evidence.md),
and in
[oversized-slice.md](../../../Distribution/src/skills/dough-execute-plan/references/oversized-slice.md).
The 2026-11-25 review already exercised native AwaitShell on a Cursor agent
surface. Change the Cursor item in that By host section. Keep the existing
loop as the unavailable-facility wait the Codex item already points at. Remove
the retired entry from the active register. Add no second wait mechanism.

Follow [ADR 0006](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md):
the Cursor item is written for the agent doing the wait. Follow
[ADR 0005 §6](../../../docs/adrs/0005-cross-tool-validation-accepted.md#6-recheck-tool-specific-workarounds):
the recorded native evidence retires this workaround, and retired entries live
in Git. Follow
[author-open-dough-skills](../../../.agents/skills/author-open-dough-skills/SKILL.md):
edit `Distribution/src/skills/` only.

No North Star topic names agent wait guidance.

### File size

`Distribution/src/skills/dough-execute-plan/references/wait-for-proof.md` is
118 lines. Slice 1 edits it in place.

`docs/maintainer/tool-workarounds.md` is 296 lines. Developer decision, this
preparation session, for this file, this removal, and this story only: delete
the `## Cursor exit-file proof wait` section and leave the register one file.
Its seam is one section per active workaround; the retired section leaves, and
Git keeps the 2026-11-25 review. The file stays over 250 lines after that
removal. This decision authorizes that result. It is not a standing waiver for
a later edit. Slice 1 owns the removal.

## Decisive premises and preparation observations

Observed 2026-11-30 in this workspace at
`e2a32b9249e8134865cb2b80d26e75a7ec41b4cf`. Read-only. No scratch edit.

| Premise and consuming operation | Result-bearing observation | Remainder |
| --- | --- | --- |
| The Cursor item is the exit-file loop, so a test that requires AwaitShell there fails before the change | Node read of `wait-for-proof.md`: the Cursor item contains `until [ -f "$EXIT_FILE" ]` and does not contain `AwaitShell`. `wc -l` is 118. | The slice's test is that observation, kept. |
| Claude Code and Codex items already match the preserved promises | The Claude Code item contains `run_in_background`. The Codex item names the foreground wait. The file still points at the blocking exit-file wait and contains `Use the blocking wait on any host whose own facility is unavailable.` | Slice 1 leaves those items as they are. |
| The active register still lists the workaround | `docs/maintainer/tool-workarounds.md` contains `## Cursor exit-file proof wait`. `wc -l` is 296. | Slice 1 deletes that section only. |
| The intended test path selects MakeMe and not page objects | `node .agents/skills/dough-execute-plan/scripts/test-entry-rules.mjs --project . --source Distribution/tests/skills/dough-execute-plan/cursor-proof-wait.test.mjs` returned `makeMe: true`, `pageObjects: false`. | Recheck that command before authoring. The case reads the two published files and builds no scenario data, so it adds no builder. |
| Installed copies and existing tests are not the product source of this wait | Checkout search for the loop and the register heading finds the Distribution file, the two installed copies, the register, and this story's seed. `Distribution/tests` does not mention `wait-for-proof`. | On the diff, run `consumer-trace.mjs` with `--term 'until [ -f "$EXIT_FILE" ]'` and `--term 'Cursor exit-file proof wait'`. Exclude the installed copies: they update from a released payload. Update any test the trace shows asserting the old Cursor loop. |

## Outside-in proof ownership

| Promise | Slice | Observable proof |
| --- | --- | --- |
| On Cursor, a long proof waits with AwaitShell, or in the foreground when the command fits; the Cursor item does not require the exit-file poll | 1 | The test isolates the Cursor item and finds AwaitShell, a foreground fit, and no `until [ -f "$EXIT_FILE" ]` |
| The same loop remains the wait for a host whose own facility is unavailable, and Claude Code and Codex items stay | 1 | The test finds the loop after the unavailable-facility sentence, `run_in_background` in the Claude Code item, and the Codex foreground wait plus its blocking-exit-file fallback |
| The active register no longer lists the Cursor exit-file workaround | 1 | The test finds no `## Cursor exit-file proof wait` in `docs/maintainer/tool-workarounds.md` |
| The test distinguishes the old Cursor item | 1 | The same assertions fail on `e2a32b9249e8134865cb2b80d26e75a7ec41b4cf` and pass after the edit |

## Ordered slices

### 1. Cursor proof waits use AwaitShell
Type: Behavior
Status: done
Proof: the four rows above.

```sh
npm run --silent lint -- --authored && npm test -- Distribution/tests/skills/dough-execute-plan/cursor-proof-wait.test.mjs
```

Accepted proof: before the edit, all three cases failed. After the edit, the
command above exits 0. Consumer trace on the diff found no consumer to update:
installed copies update from a released payload, linked anchors remain, and
the dashboard `AwaitShell` hits are usage analytics. Refactor pass: no edits.

Behavior: Distribution wait guidance whose Cursor item polls the exit file, and
an active register entry for that loop → the Cursor item names foreground
Shell or AwaitShell, the loop remains only the unavailable-facility wait, and
the register entry is gone → the test passes, and the Claude Code and Codex
items still say what they say now.

## Verification and delivery

- Follow [the shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  as written.
- Before creating the test, rerun `test-entry-rules.mjs` for its path. Apply
  MakeMe only if the case grows scenario data. Add no `test.slow()` and no
  timeout override.
- Focused command: the proof command above.
- Local gate: that command, the consumer-trace dispositions, and post-change
  refactoring. No full local suite: the edit is the Cursor item, one register
  section, and the test that reads those two files. Hosted CI runs the
  Distribution shard.
- The focused command is one node test. It needs no `caffeinate` wrapper.

## Current decisions

- The exit-file loop stays the unavailable-facility wait. Codex's fallback
  pointer stays valid because that loop stays under By host.
- Installed `.agents` and `.claude` copies are not edited in this story.
- The register removal is the developer decision recorded under File size.
- The seed's evidence link points at the register section as published in
  `e2a32b9249e8134865cb2b80d26e75a7ec41b4cf`, so the review remains reachable
  after the section leaves the working tree.

## Plan review

Slice-plan refinement was not needed. One behavior slice owns one proof loop,
and the examples follow one rule: Cursor uses the host's wait, and the
exit-file loop stays the unavailable-facility fallback. This review found no
remaining slice-specific concern.

## Execution complete

Product advice: no change. The Cursor wait now follows the host's own
AwaitShell handback, and the exit-file loop stays the fallback the Codex and
unavailable-facility paths already name.
