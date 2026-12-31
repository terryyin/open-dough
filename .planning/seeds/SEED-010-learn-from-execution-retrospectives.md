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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1013-settle-oversized-files-while-planning/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"7ea5d2f3c49a25478603ec4bcd6b0951e28d4b67df98190fbe96f041737d00db","plan":"3450b88632baa9a841c280e7ae29d61d60b2cdd5ff68990148ea32549b0e67da"}}
```

**Goal:** When a plan is assessed ready, the developer and the executing agents
already know how each oversized file it will edit is to be split, so no slice
stops for that decision after its code is written.

**Evidence.** [ODF-516](../../docs/maintainer/findings/ODF-516.md) and
[ODF-415](../../docs/maintainer/findings/ODF-415.md): eighteen executions in four
projects. Planning guidance has required the decision since `v0.3.94`, and three
executions on 0.3.125 still missed it. Each cost another refactor round, and
some earlier ones also waited for a developer.

**Scope.** Recording `ready` for a planned story measures every existing
repository file the plan names, documents included, against the 250-line
[file-size check](../../Distribution/src/skills/dough-post-change-refactor/references/refactor-checks.md#file-size).
It refuses while a file over the limit has no entry in the plan, and its report
names each such file and its size. An entry is either the reorganization
decision that
[slice planning](../../Distribution/src/skills/dough-slice-planning/references/architectural-thinking.md#decide-cohesive-reorganization-for-already-oversized-expected-edits)
already requires, or the statement that no slice edits the file. The check
confirms that each entry exists. Judging the split stays with the planner and
the refactor pass, and the limit and the meaning of a cohesive split stay as
they are. The check ships with the installed guidance.

A plan cannot show mechanically which named files it only reads, so the
statement covers them. The
[plan](../slice-plans/1013-settle-oversized-files-while-planning/PLAN.md)
holds the measured baseline.

**Scope limits.** These stay with the refactor pass: files the plan does not
name, named files within the limit that a slice grows past it (plans 669 and
711 in ODF-516), and the plan file itself, which was over the limit in 11 of 60
past plans when first written. A file that grows after the assessment is not
measured again.

**Key examples.**

- A proof table names a test file of 269 lines and the plan says nothing about
  its size: `ready` is refused, and the report names the file and 269 lines.
- The same plan records the seams of that file's split and the slice that owns
  it: `ready` is recorded.
- A plan links the 265-line ADR 0008 for context only: it is reported the same
  way, and `ready` is recorded once the plan states that no slice edits it.
- A named file has 245 lines and a slice will add 30: nothing is reported.
- Every named file is within the limit: nothing is reported or asked.

**Evaluation.** In the next five executions of plans that name a file over the
limit at their assessment, no refactor pass stops because that file has no
decision. Record the result and the first release that contains the response
at ODF-516.

<a id="count-active-time-after-a-stopped-command"></a>

### Count active time after a stopped command

**Identity:** SEED-010#count-active-time-after-a-stopped-command
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1027-count-active-time-after-a-stopped-command/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"399c65b60bbb92f6cf00c17fd1999788aa450efc3695ea0bdde11a3cd015fba0","plan":"f94ace0156ebdc5cf7325708f9ee8acf0923f7d54906fa48bfaa0943b5a3784a"}}
```

**Goal:** After a proof command is stopped, the coordinator still sees the
slice's real active time, so a slice that runs over its limit is reported.

**Evidence.** [ODF-539](../../docs/maintainer/findings/ODF-539.md): three
executions in two projects. A stopped `slice-clock run` never records its end,
and the clock leaves out all later time as time inside that command. One slice
showed 2.5 minutes and no overrun when about 8 had passed. The longest slice of
another execution had no overrun report at all.

**Scope.** A stopped `slice-clock run` stops counting as running in the same
session, for a slice and for a diagnosis round, and nobody repairs the record by
hand.

- A stop that `run` can handle, such as the terminate signal a host sends when
  an agent stops a background command, ends its command and records the end as
  for a command that ends by itself. The exit file and the run record are
  written too.
- A `run` that is gone without a recorded end is noticed by the next clock
  command and by the host hook's check after a tool call. Its command ends at
  the last moment the clock knows `run` was alive, and all later time is active
  time. That estimate is at most a few seconds before the true end and never
  after it. Every report of that slice says a command's end was estimated.
- A command that is still running stays outside active time, as today.

The clock follows `run`, not the command it started: a command that outlives a
killed `run` counts as active time. A sleeping machine, an ended session
(`--after-ended-session`) and records already left open by earlier executions
stay as they are.

**Key examples.**

- An agent on Claude Code stops a background `run` after one minute and works
  for eight more: `status` shows about eight active minutes, the exit file holds
  the signal's exit status, and the report mentions no estimate.
- `run` is killed outright after one minute and the agent works for eight more:
  the next `status` counts those eight minutes and says one command's end was
  estimated. Once the limit is passed it reports the overrun, and the hook tells
  the agent after its next tool call.
- A command is still running after ten minutes: its time stays outside active
  time.
- A command ends normally: the reports are the same as today.

**Evaluation.** In the next three executions that stop a proof command, the
clock's active time agrees with the agent's own report and no record is repaired
by hand. Record the result and the first release that contains the response at
ODF-539.

<a id="skip-the-refactor-pass-after-a-compared-move"></a>

### Skip the refactor pass after a compared move

**Identity:** SEED-010#skip-the-refactor-pass-after-a-compared-move
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1012-skip-the-refactor-pass-after-a-compared-move/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"4eeff045a29fbf698ea341f07dd395c0a7e7cd798dfc429888e2b651fdba0255","plan":"c485b3e3f1eea7f7604f9ddc67d334cdd7acd1da9fb12cc3ef589d5d1125e4d5"}}
```

**Goal:** Save developers the cost of a separate refactor pass when an accepted
line-by-line comparison already accounts for a move and the coordinator finds
no refactor candidate.

**Evidence.** [ODF-141](../../docs/maintainer/findings/ODF-141.md#assessment-2026-12-27).
In two Lizard stories, passes on verbatim moves made no edits and used about
54,000 to 65,000 tokens each. Passes on behavior changes mostly made small
useful edits. The present reasons to skip do not cover a verbatim move.

**Scope.** After accepting proof, the coordinator skips the fresh pass when
the entire code change is a move and the accepted comparison shows only edits
the move requires. Keep the acceptance review, product search and recorded
reason. A comparison cannot rule out a refactor candidate or establish that
an additional edit is safe. Run the pass when a candidate remains, the evidence
is uncertain or the slice changes behavior. Leave other skip reasons alone.
This adds no comparison requirement for ordinary work or general exemption
for small changes.

**Key examples.**

- A function moves to a new file. The coordinator accepts a comparison showing
  only the required import changes and finds no candidate. Skip the fresh pass
  and retain the comparison as the reason at delivery.
- The function matches but its caller also changes a condition. Run the pass.
- Tests pass and the author describes a verbatim move, but the coordinator
  has no accepted comparison. Run the pass.
- The comparison is clean but the coordinator finds duplicate logic at the
  destination. Run the pass and name the candidate.

**Evaluation.** In the next five slices that only move code, count the passes
skipped and any problem a skipped pass would have caught, found later in review
or CI. Record the result and the first release that contains the response at
ODF-141.

<a id="land-a-launch-first-time"></a>

### Land a launch the first time

**Identity:** SEED-010#land-a-launch-first-time
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Goal:** An agent started from the Dashboard lands its first work on trunk at the
first attempt, without reading delivery scripts or guessing the checkout.

**Evidence.** [ODF-644](../../docs/maintainer/findings/ODF-644.md): a coordinator
read the scripts to learn that `fresh` accepts `--landing-context`.
[ODF-645](../../docs/maintainer/findings/ODF-645.md): a first landing from an
owned worktree was refused, and the refusal did not name the checkout it
expected. One execution each.

**Scope.** The `fresh` delivery guide and its usage line name the landing context
for a launch's first trunk publication. When the Dashboard refuses a landing
because it comes from another checkout, the refusal names the expected one. Which
checkout is accepted stays as it is.

**Key examples.**

- A Dashboard launch in Trunk Mode makes its first `fresh` publication: the guide
  shows the option to pass, and the landing is recorded.
- A first landing comes from a worktree while the launch recorded the main
  checkout: it is refused, and the message gives the main checkout's path.
- The checkout is right and the commits do not match: the message does not blame
  the checkout.

**Evaluation.** In the next five Dashboard launches that land on trunk, no
coordinator reads delivery scripts to find the option, and any refusal is
settled from its message. Record the result and the first release that contains
the response at ODF-644 and ODF-645.

<a id="measure-a-stated-bound-first"></a>

### Measure a stated bound first

**Identity:** SEED-010#measure-a-stated-bound-first
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Goal:** When a story must stay within a measured limit, the developer learns
whether the chosen design can meet it before several slices are built on it.

**Evidence.** [ODF-651](../../docs/maintainer/findings/ODF-651.md). A Lizard story
allowed a slowdown of less than 3%. Its new design was timed only after the
behavior slices, reached 4.46%, and was replaced, so production code from three
slices was dropped. One execution.

**Scope.** Planning guidance: when a story's acceptance depends on a measured
limit and the plan chooses a new design, the first slice builds the smallest
working version and measures it against that limit. The plan says what happens on
a miss. Stories without such a limit are planned as today.

**Key examples.**

- A story allows a slowdown below 3% and the plan introduces a new parser hook:
  slice 1 times a first working hook, before the other behaviors.
- That measurement misses the limit: the design is reconsidered before slice 2.
- A story states no measured limit: the plan gains no measurement slice.

**Evaluation.** In the next three plans with a measured limit, the first
measurement comes in slice 1 and no later slice is discarded for missing it.
Record the result and the first release that contains the response at ODF-651.
