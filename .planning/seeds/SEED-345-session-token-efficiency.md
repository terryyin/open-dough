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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **Outcome.** Open Dough coordinators get delegated slices whose authored
  files already passed read-only lint, so guarded formatting stops refusing
  them after green proof. The released response lets a project add this check
  to its focused command; Open Dough never did.
- **Evidence.** After `v0.3.113`, six Open Dough executions had eleven
  withheld or refused preparations for lint rules and coordinator reruns of up
  to 17 cases. Where a coordinator added a changed-file `npx eslint` step to
  the brief (plans 848 and 867), later slices delivered without the refusal.
  [ODF-329 response observation](../../docs/maintainer/findings/ODF-329.md#response-observation-2026-11-30).
- **Boundary.** Add read-only lint on authored paths to the project's existing
  focused command; keep selective formatting, hook-owned lint and guarded
  delivery with the coordinator. Change no shipped guidance unless the
  adoption shows the released rule is insufficient.
- **Evaluation.** Replay a retained refusal (for example plan 862 slice 2's
  `no-return-assign`) and a clean edit through the focused command, then
  count lint refusals at guarded formatting in the next ordinary Open Dough
  executions. Record the actual response and adoption revision at
  [ODF-329](../../docs/maintainer/findings/ODF-329.md).
- **Effort.** Small.

<a id="deliver-repairs-without-staging-the-plan"></a>

### Deliver CI repairs without staging an unchanged or parked plan

**Identity:** SEED-345#deliver-repairs-without-staging-the-plan
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **Outcome.** A coordinator repairing CI mid-story delivers only the repaired
  files, without editing the plan to satisfy delivery or parking an unfinished
  slice's plan edits by hand.
- **Evidence.** Five Open Dough executions on 0.3.113–0.3.117, in Claude Code
  and Codex, refused `fresh` repair delivery with "the plan must be included
  in ownedPaths". Each added a plan note only to pass, or copied the plan
  aside and restored it.
  [ODF-562](../../docs/maintainer/findings/ODF-562.md).
- **Boundary.** Keep the plan owned when the repair actually changes it, and
  keep ODF-375's directory refusal separate. Parked slice edits stay out of
  the repair commit.
- **Evaluation.** Replay a repair with an unchanged plan and one with parked
  plan edits: the first delivers without a plan edit; the second delivers the
  repair and leaves the parked edits uncommitted. Record the actual response
  and first containing release at [ODF-562](../../docs/maintainer/findings/ODF-562.md).
- **Effort.** Small to medium.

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
