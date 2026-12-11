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

<a id="keep-successful-practices-out-of-process-findings"></a>

### Keep successful practices out of process findings

**Identity:** SEED-010#keep-successful-practices-out-of-process-findings
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1004-keep-successful-practices-out-of-process-findings/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"8039d76758383a48fbb38e7960e2a6010315c2b781702aecc3bf406285f49c12","plan":"2dc01f8e60eee198f8d7b19d45b83498edbe2c1c53e2920e20bd6940ecb72ac2"}}
```

- **Goal.** A maintainer running the feedback cycle spends review effort on
  supported process problems and uncertainties that may merit a response,
  rather than deciding what to do with successful practices. Preserve useful
  positive learning in the execution retrospective's report/handoff, without
  creating a process finding solely to retain it.
- **Evidence.** The 2026-12-07 cycle reconciled and cataloged ODF-606 and
  ODF-607, successful practices with no response needed, and asked for a
  decision on each; they were pruned on 2026-12-09 (recovery
  `4539a40ab108c7da96bdf38be0aa695e401e5cf9`). ODF-603's budgeted
  trials show the adoptable form. The cause is shipped guidance:
  `dough-execution-retrospective/SKILL.md` lists "useful practices" among
  what a process review identifies, and
  `references/process-finding-recording.md` files them under **Other** and
  says "Record supported one-offs, practices, …".
- **Scope.** When process review is enabled, distinguish report-only
  learning from recordable findings before log access or classification.
  Mention evidenced useful practices and their limits in the existing
  review report/context; when the reviewer recommends making a practice
  prescribed guidance, report the concrete proposed change and supporting
  evidence for decision, not a DearDough entry just for the practice.
  **Other** still records evidenced friction without an established
  expectation and observations with unclear causes. Preserve distinct
  supported problems even when they were encountered during a successful
  practice; no known remedy or established expectation is required for
  recording friction. Existing review selection, exemptions, evidence and
  recording/retention rules for eligible findings, and completion attention
  remain intact. Change the shipped retrospective guidance and its recording
  reference in `Distribution/src`, following author-open-dough-skills.
  Exclude migration or pruning of existing logs, changes to feedback
  maintenance, new storage or categories, release/client update, and
  changes to the reviewed practice itself.
- **Key examples.**
  - A process review of read-only CI diagnosis alongside slice work, with
    evidence of benefit and no distinct process problem or recommendation,
    retains a report sentence with its limits. It does not open, create or
    change DearDough or add an occurrence to an earlier practice finding.
  - A reviewer recommends prescribing a useful practice (for example,
    budgeted trials for high-impact guidance changes); the report proposes
    the specific rule, evidence and conditions for adoption, but no finding
    is recorded solely for the successful practice and no rule is adopted
    automatically.
  - When process history shows friction with an unclear cause, the review
    still records the qualified observation as **Other**, even if the same
    execution also demonstrates a successful practice. Distinct supported
    conflicts and defects retain their existing categories.
- **Evaluation.** Record the containing release and verified adoption when
  available. In subsequent feedback cycles, check for new finding records
  solely about a successful practice. Sample eligible process reviews
  independently of DearDough entries, including reviews without entries, to
  check that supported problems are still recorded and evidence of useful
  practices is retained in review context. Report coverage and limits; absence
  of new entries alone does not establish the improvement.
