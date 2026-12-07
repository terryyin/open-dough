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

## Queued feedback responses

<a id="prove-consumers-that-enumerate-changed-files"></a>

### Prove consumers that enumerate added or removed files

**Identity:** SEED-010#prove-consumers-that-enumerate-changed-files
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **Beneficiary and outcome.** A coordinator accepting a slice that adds,
  removes or renames shipped files selects proof that reaches the consumers
  that enumerate files — inventories, payload or identity fixtures and
  whole-tree guards — not only importers, and does not let a plan or brief
  narrow that selection below the changed effect.
- **Evidence.** [ODF-150's 2026-12-07 response observation](../../docs/maintainer/findings/ODF-150.md#response-observation-2026-12-07):
  after the effect-to-proof response shipped in `v0.3.118`, four Open Dough
  executions on 0.3.121–0.3.122 (plans 983, 986, 987, 989) added modules
  whose enumerating consumers no effect-table row covers, and two (plans 972
  on 0.3.119, 977 on 0.3.120) accepted a plan- or brief-narrowed selection.
  Each cost a red CI run and a repair or pause.
- **Scope.** The shared proof-selection guidance and acceptance in
  `Distribution/src` that the `v0.3.118` response introduced. Project test
  layouts stay project-owned.
- **Key examples.** A slice adds a script module that a payload inventory test
  enumerates: the selected proof includes that test. A brief that offers
  "consumer specs or typecheck" for a changed contract does not let the
  implementer drop the consumer specs.
- **Evaluation.** Record the containing release at ODF-150 and observe the
  next executions that add or remove shipped files: no CI failure in an
  enumerating consumer that focused proof skipped.

<a id="start-in-the-plans-trunk-mode"></a>

### Start a plan's execution in the mode its plan decided

**Identity:** SEED-010#start-in-the-plans-trunk-mode
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/991-start-in-the-plans-trunk-mode/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"90ae6fac20b63ed8fc3f71d0f824fbe7dde5f0c586e21e8957fa9f636f291599","plan":"903f291dfc1a7184e6316b9ac6831422c34ec57c58d676729e76cb7a81325bb0"}}
```

**Goal.** A developer starting a planned story from the Dashboard gets the
execution mode its published plan decided, without a mid-execution mode
question, unexpected keep-worktree landing, or split. A contradictory
explicit choice is resolved before the Take, not after the claim.

**Evidence.** [ODF-551](../../docs/maintainer/findings/ODF-551.md): seven
executions (Pygardon DD-531 on 0.3.116; Open Dough DD-672 plans 920, 947,
950, 951, 973 and 975 on 0.3.117–0.3.120) where the plan chose Trunk Mode
and the established start carried `mode: story-branch`. Effects: developer
questions, extra Dough Land runs and one split (plan 973 → 975).

**Scope.**

- Honor the selected, published plan's affirmative execution-mode decision in
  Current decisions (including existing Trunk Mode (`--trunk`) wording).
  The normal Dashboard Start needs no second choice or confirmation.
  Without a decision, keep Story Branch Mode as the default.
- Resolve the mode before publishing the Take; the resulting assignment,
  remote branch presence, established start handed to the agent, and kept
  start/retry must agree. An already accepted claim retains its mode;
  an explicit conflicting new start choice is refused before publication,
  identifying both modes and how to resolve the conflict. A plan may
  need trunk for its planned procedure, so silently overriding a decision
  is not safe.
- Use the plan selected from fetched trunk, not a different local draft,
  example, or later slice's checkpoint text. Unchanged claim ownership,
  readiness, source freshness, and publication guards still apply.
- Scope limits: no mode picker, migration of already Taken stories, new
  execution modes, or change to planless, one-shot or ad hoc mode defaults.
  Deliver the behavior with the corresponding installed execution-start
  capability; older installations retain their existing compatibility path.

**Key examples.**

- A Ready plan records “Execute in Trunk Mode (`--trunk`)” → Start from
  Dashboard → one Take in Trunk Mode, no remote story branch, and the
  established start names Trunk Mode so slices publish to trunk.
- A Ready plan has no execution-mode decision, even if a slice mentions
  trunk or a landing checkpoint → Start → the existing Story Branch Mode
  journey (remote story branch and matching established start).
- The published plan decides Trunk Mode and a new explicit Story Branch
  start is requested → the start names the conflict, no Take or launch
  occurs, and the developer can use the decided mode or revise and publish
  the plan before starting.
- A Trunk Mode Take was accepted but the launch result or native launch was
  interrupted → retry for the same publisher → reuse the original claim
  and workspace with Trunk Mode, not a new Story Branch Take.

- **Evaluation.** Record the containing release at ODF-551 and observe the
  next Trunk Mode plans started from the Dashboard: no mode question,
  checkpoint landing or split caused by the mismatch.
