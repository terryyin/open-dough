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


<a id="leave-no-admitted-draft-behind"></a>

### Leave no draft behind in the checkout that admitted it

**Identity:** SEED-010#leave-no-admitted-draft-behind
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1023-leave-no-admitted-draft-behind/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"f6c5bf93896e6c2956365fa19fb8c3c6e640a3aa4e1ab48643328e9d9f514504","plan":"4143b9070ce728f78964beae143735c0885cff5dda18382db2396a8a96f0d164"}}
```

**Goal:** An agent that drafts accepted work in a worktree admits it from that
worktree and is left with no cleanup: the worktree holds no leftover copy of
the published seed and plan, and the agent starts execution in the worktree it
was given instead of making a second one. Coordinators stop comparing and
removing drafts by hand after each such admission.

**Evidence.** [ODF-634](../../docs/maintainer/findings/ODF-634.md) and
[ODF-479](../../docs/maintainer/findings/ODF-479.md). In Open Dough, admission
published the drafts from a preparation worktree and then stopped its cleanup
with `unexpected-branch`, because that checkout was not on the target branch;
the coordinator compared and removed the drafts by hand. In Pygardon, admission
refused one worktree as both the draft holder and the owned workspace, and the
second worktree it forced left the draft stranded the same way. Decision (Terry,
2026-12-21): queue a response.

**Scope.** Admission of drafted work (`start --admit` with the draft's checkout
as `--integration`) when that checkout is a linked worktree on its own branch.

- *Withdrawal does not depend on the branch.* After the claim is confirmed,
  each published seed section and plan that still matches what was published
  is withdrawn from the draft's checkout, whatever branch it is on. The
  present protections stay: a draft edited, re-moded or staged since, sibling
  sections, and a checkout whose `HEAD` is not an ancestor of the claim are
  left alone.
- *The result says what happened to each draft.* It names every withdrawn path
  and every published path it kept, so a kept draft is visible without
  comparing files.
- *A draft worktree is not a default checkout to refresh.* For a linked
  worktree on its own branch the result carries no `unexpected-branch` stop.
  The repository's main checkout off the target branch keeps that report.
- *One worktree may hold the draft and be the owned workspace* (decided in
  refinement, 2026-12-21: the goal is to start where the agent was placed, and
  a refusal with better wording would still force the second worktree). A
  start naming the same worktree as `--integration` and `--workspace`, on that
  worktree's branch, publishes the claim from it. The worktree then stands at
  the accepted claim with the admitted seed and plan committed in it. Its
  other uncommitted edits remain, uncommitted; when trunk moves during the
  claim push a staged file may come back unstaged.
- [Admit accepted work](../../Distribution/src/skills/dough-execute-plan/references/admit-accepted-work.md)
  says how an agent already placed in a worktree admits from it.

Scope limits: drafts committed on the worktree's branch are not withdrawn or
rewritten; a worktree with commits fetched trunk lacks keeps the present
refusal to continue on fetched trunk; queued Take, launch-owned drafts
(`--owned-draft`), `--carry` and one-shot starts are unchanged. Admission from
a default checkout on the target branch keeps its present behavior and gains
only the per-draft report.

**Key examples.**

- A preparation worktree on its own branch holds an uncommitted seed section
  and plan; admission names it as `--integration` with a separate workspace →
  after the Take the preparation worktree has no pending changes, and the
  result lists both paths as withdrawn with no `unexpected-branch`.
- The same, but the plan was edited after the claim candidate was composed →
  the seed section is withdrawn, the plan stays as edited, and the result
  names the plan as kept.
- An agent placed in worktree `W` on branch `b` drafts the story there and
  starts with `--integration W --workspace W --branch b --admit` → the claim
  is published, `W` is at the claim on `b` with no pending draft, and no second
  worktree exists.
- The same, with an unrelated uncommitted edit in `W` → the edit is still
  there, uncommitted, after the start.
- The main checkout, switched to a feature branch, holds the draft → matching
  drafts are withdrawn and the result still reports `unexpected-branch` for
  the refresh.

The [plan](../slice-plans/1023-leave-no-admitted-draft-behind/PLAN.md) holds
the observations and slices.

**Evaluation.** In the next three admissions from a worktree that is not on the
target branch, no coordinator removes drafts by hand, no result carries
`unexpected-branch`, and no start is refused for naming one worktree in both
roles. Record the result and the first release that contains the response at
ODF-634 and ODF-479.
