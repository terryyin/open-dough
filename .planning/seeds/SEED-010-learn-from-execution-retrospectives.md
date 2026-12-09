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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **Beneficiary and outcome.** A maintainer running the feedback cycle sees
  only findings that may need a response. An execution retrospective mentions
  a useful practice in its report without recording a process finding, and
  records one only as a proposed guidance change when the practice should
  become a rule.
- **Evidence.** The 2026-12-07 cycle reconciled and cataloged ODF-606 and
  ODF-607, successful practices with no response needed, and asked for a
  decision on each; they were pruned on 2026-12-09 (recovery
  `4539a40ab108c7da96bdf38be0aa695e401e5cf9`). ODF-603's budgeted
  trials show the adoptable form. The cause is shipped guidance:
  `dough-execution-retrospective/SKILL.md` lists "useful practices" among
  what a process review identifies, and
  `references/process-finding-recording.md` files them under **Other** and
  says "Record supported one-offs, practices, …".
- **Scope.** The shipped retrospective guidance and its recording reference in
  `Distribution/src`, following author-open-dough-skills. **Other** keeps
  friction without an established expectation and unclear causes. Existing
  practice entries in client logs are left to the feedback cycle's pruning.
- **Key examples.** A slice where read-only CI diagnosis ran alongside work
  yields a report sentence and no DearDough entry. A practice the reviewer
  thinks every project should follow yields a proposed guidance change with
  its evidence, not a finding. A friction observation with an unclear cause is
  still recorded under **Other**.
- **Evaluation.** Record the containing release; in the next feedback cycles
  after adoption, no new finding records only a successful practice.
