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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/903-prove-affected-consumers/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"ba81c10b364241b341bdb432ac76a51a1724bbc50c0108d523a3bc7d8c1fadd9","plan":"0cd5c59eb69273d29035abc304a25d36c75a00f85f557626ded1d7f638ca9d82"}}
```

- **Goal.** Before accepting a slice, the coordinator can point to focused proof of what depends on the changed behavior. An unproved dependency is returned to the implementer. Clean slices stay cheap and branch CI overlaps the next slice.
- **Problem.** Delegated slices pass their focused proof and acceptance, then
  branch CI fails in tests that depend on the change but were never selected
  ([ODF-150](../../docs/maintainer/findings/ODF-150.md)). Terry classified
  this as a bug on 2026-11-30 and asked for a deep analysis and an integrated
  fix rather than another partial response.
- **Evidence.** The catalog retains about 84 executions across Open Dough,
  Pygardon and Doughnut, in Claude Code, Codex and Cursor. The
  [2026-11-30 observation](../../docs/maintainer/findings/ODF-150.md#response-observation-2026-11-30)
  adds 13 Open Dough executions (6 Claude Code, 7 Codex). Twelve ran on
  0.3.114–0.3.117 and one has an unknown release. Missed consumers included:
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

  Recorded costs included branch CI repairs, parked slices and added slices.
- **Decision.** Keep focused local proof and overlap the next slice with branch
  CI. A repair pause is an expected cost. Investigate which affected behavior
  the local proof should have covered and what extra work the interruption caused.
  In 73 Open Dough plans closed November 25–29, 165 first-attempt green
  intermediate slices offered about 1,394 minutes of CI overlap. Across
  the same branches, 66 attempts had a failed job before the final slice
  publication. The 46 matched clean Claude Code windows put the next
  implementer in flight for 76.5% of that sample's time. Retained work and
  time lost specifically to interruption were unmeasured.
- **Prior responses.** None stopped it:
  - consumer selection in 0.3.57;
  - SEED-132's indirect-consumer acceptance in 0.3.61;
  - `consumer-trace.mjs` in 0.3.69;
  - SEED-376's affected-purpose proof in 0.3.102.

  Pygardon's `makeme-search-run-records` on 0.3.117 is one bounded positive.
- **Scope.** Classify the retained misses since 0.3.102 at planning, discovery and
  acceptance, including gaps in the evidence. Use the classification to simplify
  the existing path from plan to proof to acceptance. Keep one shared rule and
  one reusable observation. Remove repeated instructions and script responsibilities
  wherever the ordinary project tools give equivalent results. Judge the total
  reading, search output and proof work across all roles.
- **Key examples.**
  1. Switching Changes only on hides untouched files. Journeys opening those
     files depend on the default even when they never name the filter (838).
  2. Adding a Refresh control and response field reaches whole-response equality
     and tab order. A locator search cannot justify excluding either (853).
  3. Moving the writer to a new Git ref leaves a reader of the old ref behind.
     Prove that recorded landing choices survive a subsequent origin advance (888).
  4. A clean change with equivalent proof already run reuses it. A late CI
     repair of an otherwise correctly proved slice follows the normal overlap
     policy. Neither case requires a second trace report.
- **Evaluation.** Replay representative misses at their original revisions.
  Retain the simpler approach only if it covers the affected purposes, costs
  no more on clean controls, and reduces both the guidance an agent must read
  and the script logic maintained. Compare total proof and rework in subsequent
  ordinary executions in Open Dough and one client, including clean plans.
  Record the response and first containing release at
  [ODF-150](../../docs/maintainer/findings/ODF-150.md).
