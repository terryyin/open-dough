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
release. The [research report](../../docs/maintainer/empirical-process-control-research.md)
retains the findings and evaluations, including the completed assessment of
Doughnut's note-details disclosure. The
[maintenance runbook](../../docs/maintainer/retrospective-findings-runbook.md)
and [response watch list](../../docs/maintainer/near-term-watch-list.md) track
the current workflow and outstanding observations.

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

## Stories

<a id="prove-every-affected-consumer"></a>

### Find and prove every affected consumer before a slice is accepted

**Identity:** SEED-010#prove-every-affected-consumer
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **Problem.** Delegated slices pass their focused proof and acceptance, then
  branch CI fails in tests that depend on the change but were never selected
  ([ODF-150](../../docs/maintainer/findings/ODF-150.md)). Terry classified
  this as a bug on 2026-11-30 and asked for a deep analysis and an integrated
  fix rather than another partial response.
- **Evidence.** The catalog retains about 84 executions across Open Dough,
  Pygardon and Doughnut, in Claude Code, Codex and Cursor. The
  [2026-11-30 observation](../../docs/maintainer/findings/ODF-150.md#response-observation-2026-11-30)
  adds 13 Open Dough executions on 0.3.114–0.3.117 (6 Claude Code, 7 Codex),
  all after the latest response. Missed consumers included:
  - shared fixtures, including a legacy settlement fixture that calls a
    callback from a JavaScript string;
  - specs that only work under a changed default (Changes only, drawer below
    52rem, Vitest's 390×844 viewport);
  - journeys that hold or count a retired provider's requests (105 browser
    cases in plan 887, 342 mismatches in plan 827);
  - state readers of a ref that stopped advancing (plan 888);
  - shell tests that select a moved spec by regex (plan 868);
  - journeys that open untouched files without naming the changed terms
    (plan 838).

  Each one cost branch CI repairs, parked slices or added slices.
- **Prior responses.** None stopped it:
  - consumer selection in 0.3.57;
  - SEED-132's indirect-consumer acceptance in 0.3.61;
  - `consumer-trace.mjs` in 0.3.69;
  - SEED-376's affected-purpose proof in 0.3.102.

  Pygardon's `makeme-search-run-records` on 0.3.117 is one bounded positive.
- **Scope.** First, a deep analysis: classify every retained miss since
  0.3.102 by why the plan, the trace and acceptance each missed it (search
  terms, file boundary, default or viewport, runtime-only reference, provider
  cutover, cost limit on running the found set). Then one integrated fix
  across planning, consumer tracing, delegation and acceptance, chosen from
  that classification rather than adding another rule to one phase. Keep
  proof cost proportionate: a whole affected suite is acceptable where the
  analysis shows enumeration cannot be trusted.
- **Evaluation.** Replay a representative set of the retained misses at their
  parent revisions: the fixed workflow must select or run each failing
  consumer before acceptance. Clean controls must keep their proof cost within
  a stated bound. Then count owned branch CI failures from consumers the slice
  did not prove across the next ordinary executions in Open Dough and one
  client. Record the actual response and first containing release at
  [ODF-150](../../docs/maintainer/findings/ODF-150.md).
- **Effort.** Large; the analysis may split the fix into ordered stories.
