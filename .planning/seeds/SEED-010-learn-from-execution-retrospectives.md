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

<a id="prove-a-removal-on-the-removed-cases-path"></a>

### Prove a test removal on the removed case's own path

**Identity:** SEED-010#prove-a-removal-on-the-removed-cases-path
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Goal.** A developer whose tests are trimmed for redundancy, or whose guard
is dropped as covered, keeps the protection the removed case gave. A removal
is accepted only when a fault on the removed case's own path makes the named
surviving test fail.

**Evidence.** [ODF-627](../../docs/maintainer/findings/ODF-627.md): two
executions on 0.3.122. In Pygardon SEED-20261129, one of 55 removals lost
protection: its survivor failed under a fault on the survivor's own path,
which the removed case's arrangement (a present, unsupported push policy)
never reached. Closure review caught it by sampling 10 removals, and the case
was restored at `a3ab5408c`. In Open Dough plan 994, two recorded protection
claims were wrong: one fault failed nothing, and one retained case was matched
by title only. Related: [ODF-592](../../docs/maintainer/findings/ODF-592.md),
where fault checks correctly refused removals.

**Scope.**

- Test optimization's redundancy audit and its delegated briefs, and
  execution acceptance of a dropped guard or retained-case claim, require
  the fault to sit on what the removed case distinguishes. The named
  survivor must fail under that fault.
- A survivor matched by name, or a fault that only breaks the survivor's own
  arrangement, does not prove the removal safe.
- Key example: a removed case arranges an exact CI pass under an unsupported
  policy, and the survivor arranges an exact pass with no policy. A fault in
  the shared "exact pass admits" rule fails the survivor but proves nothing
  for the removed case. A fault in the policy branch must fail a survivor.
- Scope limits: no change to which removals are proposed or to the
  read-only audit's rating. No new mutation tooling.

**Evaluation.** A guidance walk with Pygardon's arrangement refuses the
survivor-path fault and asks for a fault on the removed case's path. The next
real redundancy audit records that fault for each accepted removal. Completion
records the actual response and its containing release at ODF-627.

<a id="show-a-taken-story-no-session-holds"></a>

### Show a Taken story that no session holds

**Identity:** SEED-010#show-a-taken-story-no-session-holds
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Goal.** A developer looking at the Dashboard sees when a Taken story has
no running or kept session holding it, so a claim made inside another
story's launch does not sit idle unnoticed.

**Evidence.** [ODF-626](../../docs/maintainer/findings/ODF-626.md): Open
Dough session `bb370e93`, launched for SEED-010#start-in-the-plans-trunk-mode,
claimed and planned SEED-472 and then completed its launch with a reminder
that SEED-472 needed decisions. SEED-472 stayed Taken with no progress for
about 34 hours while main CI kept failing, until the developer asked who
owned it.

**Scope.**

- First confirm how the current Dashboard presents a Taken story whose
  claim no running or kept launch holds.
- Show such a story as waiting on the developer, with the claim's origin
  where it is known, wherever Taken stories are listed.
- Key example: a launch for story A claims story B, plans it and completes.
  Story B then shows as Taken with no session holding it.
- Scope limits: no automatic resume, release or reassignment of the claim.
  No change to how sessions report completion.

**Evaluation.** A Dashboard journey with a claim held by a completed launch
shows the story as waiting. The next such claim is noticed without the
developer asking who owns it. Completion records the actual response and its
containing release at ODF-626.
