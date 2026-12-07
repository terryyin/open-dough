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

<a id="report-every-static-refusal-in-focused-proof"></a>

### Report every static refusal in Open Dough's focused proof

**Identity:** SEED-345#report-every-static-refusal-in-focused-proof
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/993-report-every-static-refusal-in-focused-proof/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"49ff222415c7758f12906c7873b60d27d5d7efed4431f0197c3dca096b3492d8","plan":"a1c3cb286cd1915aca677103f9cf68eb73fd73651b1ffab68ab902242ccba9b5"}}
```

- **Goal.** An Open Dough coordinator or implementer running this
  repository's delegated focused-proof preamble learns, before the runner,
  every lint and type error that guarded delivery would still refuse after
  its own `npm run --silent format`. Each one appears as an ordinary
  diagnostic, not as a crash. This removes the repeated focused attempts and
  refused deliveries recorded below.
- **Problem and evidence.** Project findings
  [DD-657](../../ProjectFindings.md#dd-657): in eleven executions
  (2026-11-29 to 2026-12-03, including 0.3.118) `npm run lint -- --authored`
  crashed in TypeScript `normalizeSlashes` during ESLint's autofix preview
  instead of reporting. This cost up to four focused attempts per slice,
  while read-only ESLint showed ordinary fixable findings.
  [DD-669 local facet](../../ProjectFindings.md#dd-669-local): in five
  executions (0.3.117–0.3.120) focused proof passed and the commit hook then
  refused TS errors. That made six refused deliveries in all, because the
  [AGENTS.md](../../AGENTS.md#test-automation) preamble runs lint only.
- **Observed cause (2026-12-07, ESLint 10.14.0, TypeScript 6.0.3).** A
  scratch file with an `object-shorthand` finding reproduced the
  `no-floating-promises` crash in `normalizeSlashes` under `--fix-dry-run`.
  Without the unresolved import, the preview instead reported bogus
  "type that could not be resolved" errors on the line after the fixed one.
  The fix preview lints its fixed text again in memory, but type-aware rules
  still read the program built from the file on disk. A read-only ESLint run
  on the same file reported only the real `object-shorthand` finding, marked
  fixable. The dashboard and Distribution typechecks took about 16 s and 3 s
  at load ~11.
- **Scope.** This repository's `scripts/lint.mjs --authored` and the focused
  preamble that AGENTS.md prescribes.
  - Required behavior: authored files are linted read-only, without a fix
    preview. Findings that the formatter's ESLint fixes would clear are
    listed as such and do not fail the preamble, because delivery formats
    before it commits. Every other finding fails the preamble. When the
    authored files include a script source, the preamble also fails on the
    dashboard and Distribution typecheck errors that the commit hook enforces.
  - The literal composed command that briefs carry may stay the same or
    change. AGENTS.md states whichever command the preamble is.
  - Scope limits: shared delegation guidance stays at ODF-329. Prettier and
    shell formatting are already fixed by delivery's formatter, so they are
    not added. The commit hook and `--staged`/`--fix` modes keep their
    behavior.
- **Key examples.**
  - A changed file with only an `object-shorthand` finding, which the old
    preview crashed on, passes the preamble with that finding listed as one
    the formatter will fix.
  - A changed file with a `no-unsafe-assignment` finding that no autofix
    clears fails the preamble with that finding before tests run.
  - A changed spec with a TS2345 argument error fails the preamble with the
    typecheck diagnostic before tests run.
  - A change that touches no script source runs neither typecheck.
  - A clean script change passes. It adds only the typechecks that the
    commit hook already runs.
- **Evaluation.** Over the next executions, no `normalizeSlashes` crash
  stops the preamble and no guarded delivery is refused for a lint or type
  error that the preamble passed.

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
