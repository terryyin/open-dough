---
id: SEED-010
status: active
planted: 2026-09-09
planted_during: Execution retrospective extraction follow-up
trigger_when: Improve empirical process control in Open Dough and selected client projects
scope: large
---

# SEED-010: Improve products and processes through observed outcomes

## Current context

Developers and maintainers use retrospectives and feedback maintenance to
connect observed problems to bounded responses and evaluate their effect after
release. The [archived research report](https://github.com/terryyin/open-dough/blob/1a1e22a0bc4f4e5231c9ad558f3fbd2b4fa16ac4/docs/maintainer/empirical-process-control-research.md)
includes the completed assessment of Doughnut's note-details disclosure.
Use [Maintain Feedback Cycle](../../.agents/skills/maintain-feedback-cycle/SKILL.md)
for combined project and shared maintenance or
[Collect Client Feedback](../../.agents/skills/collect-client-feedback/SKILL.md)
for shared maintenance alone. The
[response watch list](../../docs/maintainer/near-term-watch-list.md) tracks
outstanding observations.

The [execution retrospective](../../Distribution/src/skills/dough-execution-retrospective/SKILL.md)
and [project findings maintenance](../../Distribution/src/skills/dough-triage-project-findings/SKILL.md)
guidance own the delivered workflows. The broader feedback-loop proposal and
its decisions are recoverable from the
[original seed](https://github.com/terryyin/open-dough/blob/7cda80ffebcb3a190d1c71f80aec3e33b7e59f95/.planning/seeds/SEED-010-learn-from-execution-retrospectives.md).

## Separately pending lifecycle validation obligations

These obligations remain pending under the recorded release exceptions. This
section preserves their scope without creating another selected story or
assigning backlog priority. A future human selection can establish an
appropriate acceptance story.

- Retrospective findings remain useful and correctly attributed: local recording,
  recurrence without duplicate counting, qualified findings, project context,
  execution-release provenance, and preservation of adopted finding identities.
- Review selection and bounded logging behave as configured: independent process
  and product selection, preserved project preferences after update, bounded
  recording and replacement, and authorized product-to-backlog outcomes.
- Quick, planned, and oversized executions preserve attributable work and proof:
  entry authority, **Taken** handling, refactoring and delivery, remaining-work
  conversion, planless retrospective recovery, and ordinary planned recovery.
- Wrap-up closes supported execution contexts, handles absent retrospective
  advice, preserves active work and recoverability, and retires only disposable
  implementation direction.
- Planning and implementation guidance produces useful decisions: refinement and
  planning boundaries, cumulative design, whole-product correction and test
  review, simple domain rules, PFE reuse and changed assumptions, optional
  architectural thinking, and human resolution of conflicting direction.

Use representative native cases and justified reuse under
[ADR 0005](../../docs/adrs/0005-cross-tool-validation-accepted.md). Separate shared
integration proof from skill behavior; one tool's success does not prove another's.
Assess applicable evidence from 0.3.11 and ordinary released use before fresh
runs. Missing proof remains pending. Release exceptions do not mark these
obligations passed.

<a id="settle-the-frontend-spec-that-hung-in-ci"></a>

### Settle the frontend spec that hung in CI

**Identity:** SEED-010#settle-the-frontend-spec-that-hung-in-ci
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1011-settle-the-frontend-spec-that-hung-in-ci/PLAN.md","assessment":"not-ready","reasons":["Slice 1 still needs a natural hosted stall tied to a specific operation in case 2. The Linux stack capture identified only the deliberately blocked function.","Slice 2 needs a failing replay of that operation. CPU contention and a broken scroll reveal both produced verdicts for the sidebar."],"basis":{"document":"700b8d05eb9f951aa4e9d6b98173330f15ba8063762c8d7c950af2d076b4e307","plan":"41d03f34aabeacabe30ebce3ae7d1e80062913390649aa6fc4e8533dfa1dd88e"}}
```

**Disposition (2026-12-18).** The developer closed the queued repair with
the improved diagnostic probe enabled. The cause remains unknown. Revisit
the plan if the spec hangs again in CI.

**Goal.** Developers publishing to Open Dough get a verdict from
`recently-done-sessions-sidebar-three-lists-mount.spec.ts` before the
`dashboard-frontend` deadline. A real sidebar regression still fails CI
with a message that identifies the failing case.

**Scope.** Use the next natural hosted hang's “Held at the deadline” output
to reproduce and prove what stopped the spec in run 49513321089, then repair
that cause. Preserve the three native Chromium cases and their assertions.
No speculative repair, retries, longer timeouts or hosted repeat campaign.
The [plan](../slice-plans/1011-settle-the-frontend-spec-that-hung-in-ci/PLAN.md)
keeps the evidence and examples. Long local macOS checks need an awake
machine on AC power.

<a id="settle-oversized-files-while-planning"></a>

### Settle oversized files while planning

**Identity:** SEED-010#settle-oversized-files-while-planning
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Goal:** When a plan is assessed ready, the developer and the executing agents
already know how each oversized file it will edit is to be split, so no slice
stops for that decision after its code is written.

**Evidence.** [ODF-516](../../docs/maintainer/findings/ODF-516.md) and
[ODF-415](../../docs/maintainer/findings/ODF-415.md): eighteen executions in four
projects. Planning guidance has required the decision since `v0.3.94`, and three
executions on 0.3.125 still missed it: a test file named in the plan's own proof
table (Doughnut), a test file the plan did not mention, and a source file beside
one it had settled (both Lizard). Each cost another refactor round. Some earlier
ones also waited for a developer.

**Scope.** Before a plan is assessed ready, a check measures the files the plan
names for editing or proof, documents included, against the project's file-size
limit and reports each oversized file that has no decision. Files the plan does
not name stay with the refactor pass. The limit and the meaning of a cohesive
split stay as they are.

**Key examples.**

- A proof table names a test file of 269 lines and the plan says nothing about
  its size: the plan is not ready, and the report names the file and its size.
- The same plan records how that file will be split: ready.
- Every named file is within the limit: nothing is reported or asked.

**Evaluation.** In the next five executions of plans that name an oversized
file, no refactor pass stops because a named file has no decision. Record the
result and the first release that contains the response at ODF-516.

<a id="count-active-time-after-a-stopped-command"></a>

### Count active time after a stopped command

**Identity:** SEED-010#count-active-time-after-a-stopped-command
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Goal:** After a proof command is stopped, the coordinator still sees the
slice's real active time, so a slice that runs over its limit is reported.

**Evidence.** [ODF-539](../../docs/maintainer/findings/ODF-539.md): three
executions in two projects. A stopped `slice-clock run` never records its end,
and the clock leaves out all later time as time inside that command. One slice
showed 2.5 minutes and no overrun when about 8 had passed. The longest slice of
another execution had no overrun report at all.

**Scope.** A command whose process has gone stops counting as running, in the
same session and without a manual repair of the record. Its true end may be
unknown; the report says so. A command that is still running stays outside
active time, as today.

**Key examples.**

- A command is killed after one minute and the agent works for eight more: the
  status counts the eight minutes and reports an overrun when the limit is
  passed.
- A command is still running: its time stays outside active time.
- A command ends normally: the result is the same as today.

**Evaluation.** In the next three executions that stop a proof command, the
clock's active time agrees with the agent's own report and no record is repaired
by hand. Record the result and the first release that contains the response at
ODF-539.
