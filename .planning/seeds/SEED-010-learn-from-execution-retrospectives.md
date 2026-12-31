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
