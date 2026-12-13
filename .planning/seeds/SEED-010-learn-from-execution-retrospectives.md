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

<a id="settle-records-only-completion-through-a-ci-adapter"></a>

### Settle a records-only completion tip through a CI adapter

**Identity:** SEED-010#settle-records-only-completion-through-a-ci-adapter
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Goal.** A developer whose project's CI ignores planning records and is
observed through a configured `ciAdapter` sees the completion wait settle a
records-only execution-complete tip from its implementation ancestor's
result once that result is known. The wait does not run out its ten-minute
bound with the tip `undiscovered`.

**Evidence.** [ODF-600](../../docs/maintainer/findings/ODF-600.md#response-observation-2026-12-14):
`v0.3.122` let an excluded revision inherit CI status
(SEED-469#inherit-ci-status-through-skipped-commits). Pygardon installed it
on 2026-12-05. On 2026-12-09 its SEED-20261129 completion wait on the
records-only successor `cc1563a29` still timed out with that revision
`undiscovered` after ten minutes, delivering a real failure late. Eleven
earlier Open Dough executions (0.3.119–0.3.122) showed the same wait before
the response.

**Scope.**

- First establish, against the current release, whether exclusion
  inheritance reaches observation through a configured `ciAdapter`, and
  whether the Pygardon observer ran the response's code. If it did reach the
  adapter path, record that and narrow the story to the actual cause.
- Repair the shared observation so an adapter-backed project's excluded tip
  inherits its ancestor's result as GitHub-observed projects do.
- Key example: an implementation revision whose adapter-reported CI fails,
  followed by a `.planning/**`-only execution-complete commit. The wait
  reports the failure when the adapter reports it, not at the bound.
- Scope limits: projects keep their path filters and adapters. No new CI
  provider and no change to the ten-minute bound.

**Evaluation.** Proof shows an adapter-backed excluded tip settling from its
ancestor's result. After release, the next Pygardon closure with a
records-only tip settles without a timeout. Completion records the actual
response and its containing release at ODF-600.
