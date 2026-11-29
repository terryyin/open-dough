---
id: SEED-345
status: active
planted: 2026-11-14
planted_during: Terry Yin requested Codex, Cursor and Claude Code token-efficiency audits and retention of their reconciled findings
trigger_when: Terry selects an efficiency story for refinement
scope: thirteen stories
---

# SEED-345 — Improve session token efficiency across Open Dough projects

## Why this matters

Developers relying on Open Dough agents should get the same verified results
with fewer model requests, less repeated context and fewer manual rescues.
The [cross-host session token efficiency report](https://github.com/terryyin/open-dough/blob/ffdd3dd800a7325237adcfc9c54920956bb63f7b/docs/maintainer/session-token-efficiency-research.md)
retains the measurements, examples and evidence limits. Compare results and
total coordinator and worker effort on comparable work, following
[Open Dough's definition of improvement](../../docs/adrs/0010-definition-of-improvement-accepted.md).

## Alternatives and decision

The order weighs measured share of execution cost first, then confidence in
the saving, then delivery and proof risk; a story that changes carried
context runs as a measured trial, which contains that risk. Execution carried
90% of list-price cost in the
[2026-11-15 re-measurement](https://github.com/terryyin/open-dough/blob/ffdd3dd800a7325237adcfc9c54920956bb63f7b/docs/maintainer/session-token-efficiency-research.md#2026-11-15-re-measurement). Shared stories name the
host whose evidence leads; a host adaptation stays inside the shared story
unless only one host shows the mechanism. Keep the existing proof and approval
boundaries in each story. Stories that change how much context an agent
carries are measured trials: a change that loses judgment or proof is no gain.
Explicit launch effort and comparable-run measurement live in
[SEED-388](SEED-388-measure-and-control-agent-launch-cost.md).

Effort bands are relative. Small means one scoped host workflow. Medium means
a shared workflow with a representative host comparison. They carry no time
commitment.

### November 18–19 Codex execution baseline

Using the November 19 Usage snapshot at 08:42 Singapore time, the audit
compared the last ten eligible Codex Plan Execution tasks at November 18
17:52 with the last ten at November 19 07:54. Four tasks appear in both
windows. The rolling median rose from 2.51M to 13.42M and the mean from 5.60M
to 10.68M index units per task. In the preceding week, 22 of 63 GPT-6.1 Sol
`xhigh` executions had already exceeded 13M. Task mix matters when choosing
a comparison.

GPT-6.1 Sol and GPT-6.2 Sol at standard speed weight a cached input token at
0.05, fresh input at 1 and output at 5. Use the same versioned rate card for
both arms of each comparison. The largest execution in the later window was
Open Dough `SEED-379#keep-own-branch-session-results-for-review`, Codex session
`01a1ef2f-03bc-7f72-b131-aa967975fa9f`. Its retained coordinator and worker
traces supply the examples below. Token figures come from
`dashboard/server/compareAgentEffort.ts`.

## Proposed stories in initial priority order

Each trial is judged with `dashboard/server/compareAgentEffort.ts`.

<a id="start-cursor-slices-from-complete-task-briefs"></a>

### Start Cursor slices from complete Task briefs

**Identity:** SEED-345#start-cursor-slices-from-complete-task-briefs
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **Scope and beneficiary.** Cursor-specific. A delegated implementer starts
  the assigned slice from a complete brief, with project and role-specific
  guidance available when needed.
- **Evaluation.** Given a complete Task brief, the implementer starts slice
  work without repeating the coordinator's orientation; given missing or
  changed information, it retrieves it or reports the gap. Compare first-tool
  distribution and transcript size across comparable Cursor slices with the
  same promises, proof and acceptance.
- **Priority.** Sixth. Forty-five of 55 Cursor implementers opened the
  coordinator skill first. Claude Code implementers did not, and Cursor
  retains no per-request usage to size the saving.
- **Effort and boundary.** Small, medium confidence. Independent review and
  role-specific reads keep their purpose.
  [Cursor handoff evidence](https://github.com/terryyin/open-dough/blob/ffdd3dd800a7325237adcfc9c54920956bb63f7b/docs/maintainer/session-token-efficiency-research.md#c1-avoid-paying-twice-for-large-task-prompts-and-skill-re-reads)

## Follow-ups from the November 30 feedback cycle

<a id="lint-authored-files-in-open-dough-focused-proof"></a>

### Lint authored files in Open Dough's focused proof

**Identity:** SEED-345#lint-authored-files-in-open-dough-focused-proof
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/901-lint-authored-files-in-focused-proof/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"843662bbb1e286e6a4a054f5883482d520a961664709b0c10a6d598bca9f0984","plan":"404841685a2436ce7fe89201a427168f388ee62e796f4f13b29094c7d91965f1"}}
```

**Goal.** Open Dough coordinators receive delegated implementation and
refactor returns whose authored files already pass the lint rules guarded
formatting cannot fix, so delivery stops refusing slices after green proof and
the coordinator stops repairing and rerunning proof. This adopts the released
[ODF-329 response](../../docs/maintainer/findings/ODF-329.md#response-2026-11-23-scoped-lint-replay)
in Open Dough itself, which the
[2026-11-30 observation](../../docs/maintainer/findings/ODF-329.md#response-observation-2026-11-30)
found missing: after `v0.3.113`, six Open Dough executions had eleven withheld
or refused preparations and coordinator reruns of up to 17 cases, while plans
848 and 867 stopped refusing once their briefs added a changed-file
`npx eslint` step.

**Scope.**

- *Required behavior.* Open Dough gains one read-only project command that
  checks the working tree's changed and new files with the same file selection,
  ignores and ESLint configuration as `npm run format`, and fails only on
  ESLint findings that `npm run format` would leave. It writes no file.
  Open Dough's project guidance makes every delegated focused proof command
  start with that check, joined by `&&` to the existing focused runner, so
  tests start only after it passes and its literal form travels in the brief
  and the return's proof evidence.
- *Scope limits.* Prettier and shfmt style stay with the coordinator's
  selective formatting, and shell files keep their ShellCheck findings at
  guarded formatting, where no retained refusal came from; hook-owned staged lint, the pre-commit typecheck and
  guarded delivery are unchanged. The focused runners themselves
  (`scripts/test.sh`, the Dashboard frontend and backend runners and E2E) gain
  no lint step. Shipped guidance changes only if the adoption shows the
  released rule is insufficient.
- *Completion.* The story completes on the adopted command, its replay and the
  recorded response and adoption revision at
  [ODF-329](../../docs/maintainer/findings/ODF-329.md). Refusal counts in
  later ordinary executions are observed by later feedback cycles, not
  awaited here.

**Key examples.**

- A delegated slice's spec contains `no-return-assign`, as in plan 862 slice
  2's `authenticated-read-admission.spec.ts` → the worker runs its focused
  command → the check fails naming the rule and file, no test starts, and the
  worker repairs it before returning.
- A clean authored edit → the same command → the check passes in seconds and
  the focused tests run as before; guarded formatting then accepts it.
- An authored file that is lint-clean but not Prettier-formatted → the check
  passes and the file is left unchanged; formatting stays with the coordinator.
- An authored file whose only ESLint finding `--fix` resolves → the check
  passes; guarded formatting fixes it.
- A refactor pass changes a checked file → its renewed focused command reruns
  the check on the current content.
- A clean checkout with no changed files → the check passes without invoking
  a linter.

**Effort.** Small.

<a id="deliver-repairs-without-staging-the-plan"></a>

### Deliver CI repairs without staging an unchanged or parked plan

**Identity:** SEED-345#deliver-repairs-without-staging-the-plan
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/901-deliver-repairs-without-staging-the-plan/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"ebe966b471034a76770ad7708c7cdf1f315275e1c4436900b400a367847ff5c0","plan":"a2b3dba2e6caa02c2336ffcc69f7bedda713611d35827c6b9a797a7420435421"}}
```

**Goal.** A coordinator repairing CI or a flaky test during planned execution can
publish the owned repair through guarded delivery without an unnecessary plan
edit or a manual copy and restore of unfinished plan work. This removes a
repeated delivery retry and keeps each commit's evidence attributable.

**Scope.** Keep the repair in its established execution checkout and delivery
path. The plan can identify the planned work while remaining outside the repair
commit. The repair leaves slice status alone. When a plan edit belongs to the
repair, include it using the existing exact-file or staged-change ownership
rules. Ordinary slice completion still owns the plan because it records the
selected slice as done. Keep the existing pause, stash, restore, proof and
publication rules for CI repairs. Directory ownership refusal is tracked
separately in [ODF-375](../../docs/maintainer/findings/ODF-375.md).

**Key examples.**

- A CI repair changes a spec and the plan matches HEAD. Guarded delivery
  publishes the spec and leaves the plan byte-for-byte unchanged.
- A repair is ready while a later slice has unstaged proof edits in the plan.
  Guarded delivery publishes the repair files. The accepted commit retains the
  prior plan, and the working plan retains the later slice's edits.
- A repair owns a plan evidence update as well as its code or test fix. The
  repair commit carries the explicitly owned plan evidence and preserves slice
  status.

**Evidence.** Five Open Dough executions on 0.3.113–0.3.117, in Claude Code
  and Codex, refused `fresh` repair delivery with "the plan must be included
  in ownedPaths". Each added a plan note only to pass, or copied the plan
  aside and restored it.
  [ODF-562](../../docs/maintainer/findings/ODF-562.md).

**Evaluation.** Compare the installed-command replay with the retained
refusal. Inspect the accepted repair commit and the remaining worktree edits
in both cases. Record the actual response and the first containing release
when known in [ODF-562](../../docs/maintainer/findings/ODF-562.md).

## Ordering and scope reduction

Each story stands alone. If capacity is limited, defer the Cursor handoff first,
then phase-scoped guidance loading. Use
the delivered [records-only and already-traced rule](../../Distribution/src/skills/dough-execute-plan/references/deliver-the-change.md)
for eligible reviews; the audit supplies no evidence for a broader review
exemption. The Pygardon ticket monitor's heartbeat context is a project
automation outside this seed.

## Open decisions

Refinement chooses each trial's execution and baseline, starting from the
highest-evidence host and expanding proof for another host's distinct constraint.
