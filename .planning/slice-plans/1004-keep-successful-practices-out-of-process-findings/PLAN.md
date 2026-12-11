# Keep successful practices out of process findings

**Identity:** SEED-010#keep-successful-practices-out-of-process-findings

**Source:** [Keep successful practices out of process findings](../../seeds/SEED-010-learn-from-execution-retrospectives.md#keep-successful-practices-out-of-process-findings)

## Goal and scope

A maintainer reviewing feedback should receive supported process problems and
uncertainties that may merit a response, not entries solely celebrating
successful practices. Retain the useful positive observation in the enabled
execution retrospective's report/handoff, or a concrete evidence-backed
guidance proposal if the reviewer recommends prescribing it. Neither is a
process finding merely because the practice succeeded. Preserve qualified
friction, distinct supported failures, and ordinary findings' lifecycle.

Change only the shipped execution retrospective guidance and recording
reference (including its direct Dough Land review reference if necessary to
preserve the existing attention contract). Existing logs remain recoverable and unchanged by this change;
their disposition belongs to feedback maintenance. No new category, log,
automatic adoption, installer change, release or client update. Preserve
independent process selection, design-choice exemptions, recording safeguards
and quiet completion/attention rules.

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
throughout. Local gate: representative skill behavior review below and
`git diff --check` (no changed executable code or installation mechanism).
Under AGENTS.md, any long macOS checks run from a fully awake machine on AC
power under `caffeinate -s -i`; this slice requires no long local check.

## Existing direction and evidence

- PFE: change the existing retrospective's eligibility decision before
  classification, not the feedback cycle's pruning or the existing bounded
  writer. The retrospective already reports process proposals and evidence in
  review context, and only loads its recording reference for supported findings.
  The recording reference currently puts practices under **Other**, explicitly
  records them, and matches problem/practice on recurrence. Align those
  instructions with the eligibility decision; no second store or classifier.
- Baseline at `46f5af89f`, 2026-12-11: recovered [ODF-606](https://github.com/terryyin/open-dough/blob/4539a40ab108c7da96bdf38be0aa695e401e5cf9/docs/maintainer/findings/ODF-606.md)
  and [ODF-607](https://github.com/terryyin/open-dough/blob/4539a40ab108c7da96bdf38be0aa695e401e5cf9/docs/maintainer/findings/ODF-607.md)
  show actual **Other** practice occurrences on 0.3.117, followed by feedback
  review and pruning. [ODF-603](../../../docs/maintainer/findings/ODF-603.md)
  shows the benefit, limits and cost of an adoptable practice. Walking today's
  shipped instructions for ODF-606 reaches the record-supported-findings
  trigger, explicitly selects Other, and instructs a practice occurrence
  write. A friction observation with no established expectation reaches the
  same existing Other path. This is the baseline guidance review, not a
  claim of a new native-session replay.
- Direct consumers: deferred review in
  [Story Wrap Up](../../../Distribution/src/skills/dough-story-wrap-up/SKILL.md#complete-a-deferred-process-review)
  and [Dough Land's process review](../../../Distribution/src/skills/dough-execution-retrospective/references/process-review-of-a-run.md)
  reuse the retrospective eligibility/recording path. Preserve both links,
  the report's retention of context, and the no-log-change/no-extra-commit
  behavior when no eligible findings exist. Project findings maintenance uses
  the recording reference's provenance and three categories for existing
  findings under separate maintenance authority; leave this intact (including
  the ability to dispose of historical practice entries).
- ADR 0002 (empiricism, low coordination cost, one representation of a
  responsibility), ADR 0006 (executing-agent audience), ADR 0003 (shared
  shipped source), ADR 0005 (representative behavior review for routine
  guidance), and ADR 0010 (actual-use evaluation including non-recorded
  cases) govern this change. No North Star topic bears on a prose-only
  retrospective eligibility correction, and no new architectural direction
  is necessary.
- Proof is the maintainer's
  [behavior review](../../../.agents/skills/author-open-dough-skills/SKILL.md#behavior-review)
  of the actual candidate instructions through the shared review and recording
  path. No deterministic test of this semantic decision was found in the
  Distribution tests/evaluation or scripts. No host-specific integration or
  paid/native session is a premise of this routine guidance change. The
  walkthrough checks what the prose directs; it does not prove every model
  applies it in practice.

## Execution context

- Story Branch Mode; workspace
  `/Users/terryyin/git/open-dough/.worktrees/keep-successful-practices-out-of-process-finding`,
  branch `codex/keep-successful-practices-out-of-process-finding`,
  publisher `dashboard-territory.local-open-dough`, agent Honoka-chan.
  Authorized target `origin/main`; ordinary delivery targets the execution branch.
- Established starting revision `6ca312fbf54c2648654dfd6346450a1c9258c6b9`;
  Take accepted at `f855ddad2c0a2f3022a4e1645d7b95c04a976775` on both
  remote branches. Checkout locked install (`npm ci`) and `npm run --silent lint
  -- --authored` succeeded; no local long suite is required.
- Observer: GitHub Actions `terryyin/open-dough`, `ci.yml` (CI), push;
  coordinator `honoka-42d52ba0`, directory `/tmp/dough-ci-501/watch-PkoD2t`,
  PID 53423, Codex cell `g13:8`, command session 29537, bound to the execution
  branch and checkout. The trunk Take preceded observation; no claim CI coverage.
- Existing planning authority retained; no additional replan authority.

## Ordered slices

### 1. A process review reports positive learning without making it a finding

Type: Behavior
Status: done

Behavior: Given enabled process review and real execution evidence, when the
reviewer evaluates it, report supported useful practices without opening or
changing DearDough for those alone. Report a proposed guidance change, its
support and limitations when recommending adoption, leaving adoption to
existing authority. For actual supported process issues, apply current
exemptions and existing classification/recording rules, including Other for
friction with unknown cause. Distinguish a positive practice from an
independent problem in the same record.

Implementation direction:

- Work in `Distribution/src/skills/dough-execution-retrospective/` under
  [author-open-dough-skills](../../../.agents/skills/author-open-dough-skills/SKILL.md).
  Keep one eligibility boundary before log access, with the recording
  reference classifying only eligible findings. Remove conflicting practice
  admission and recurrence instructions from the reference; preserve the
  ordinary candidate write, identity, provenance, no-duplicate and retention
  rules for actual findings (no retroactive rewrite).
- `SKILL.md` is already 252 lines (`wc -l` at the baseline); the slice owns
  shortening it to at most 250 as part of the changed process section.
  Cohesively consolidate the process-only analysis, evidence constraints and
  recording gate under the existing **Review process only from a real record**
  heading, replacing redundant general instructions to persist findings with
  the explicit eligibility/recording decision. Keep report obligations in
  **Report**, compactly integrating positive learning with the existing
  proposal/evidence retention. Preserve the referenced heading anchors, all
  history requirements, enabled/skip behavior, exemptions, and return/attention
  semantics. Keep detailed classification and writing responsibilities in the
  existing 121-line recording reference. No arbitrary line cut or unrelated
  restructuring. Independent review found the direct landing caller's
  no-findings “or wording” clause could now suppress an unresolved practice
  adoption decision, contrary to the promised attention rule. Clarify in
  that same retrospective reference that quiet no-findings completion
  excludes routine wording, not actionable attention; renew that caller
  walkthrough. This is an affected consumer of the same eligibility change.
- Use the shipped source only, not the installed managed copies. Do not edit
  actual process logs or add a test that merely searches for mandated words.

Proof: Walk the candidate guidance in the role of the retrospective reviewer,
starting from the real record and enabled selection, through report/handoff
and the recording reference only where applicable. Record the scenario,
observed decision, exact guiding passages, log consequence and limitations
for each row. Compare the legacy baseline above with the changed outcome;
check the direct callers' existing links/behavior and search shipped guidance
and test selectors for remaining instructions to record practices. Run
`git diff --check` and `wc -l` on the changed guidance files. No browser tests
or broad Distribution run: the effect is entirely a semantic instruction
decision, and the authoring/ADR 0005 review is the focused proof.

| Promise (all owned by slice 1) | Discriminating walkthrough observation |
| --- | --- |
| Useful success, no process problem (ODF-606) | Report/context contains the supported observation with its single-execution limits; no DearDough resolution, read, new row or edit for the practice, even if an earlier practice finding exists. Existing quiet completion remains quiet absent an actionable issue. |
| Recommended rule (ODF-603-type evidence) | In the report, name the proposed guidance, evidence, costs/limits and conditions of adoption; no process finding solely for the practice, no guidance/backlog edit or automatic adoption. A human-owned unresolved adoption decision remains attention under existing rules. |
| Friction with unclear cause, alongside a successful practice | Report the positive observation separately; the friction still reaches Other and ordinary evidence/occurrence recording. No restriction requiring a known cause or remedy. Distinct supported concrete defects and principle conflicts keep their categories; fully exempt design choices remain exempt. |
| Skipped, unresolved, or insufficient-history review and ordinary recording safeguards | Follow existing independent selection and missing-history rules; no log access for skipped/unresolved review. For a qualified eligible finding with missing identity, retain the finding without inventing a countable row; identical rereview changes no log. Pending CI and unrelated review behavior remain intact. |
| Existing records and alternate callers | Neither main nor deferred nor landing review creates practice-only entries; report context is retained without a new artifact or commit for a practice. Historical log content is not migrated or purged; explicit maintenance may still handle old entries. |

## Accepted slice proof

Candidate guidance walked in the enabled reviewer role against the recovered
baseline, with no new runtime session or log mutation:

- ODF-606: old Other admission/occurrence path is replaced by report-only
  positive learning (single execution, no comparison). Even a prior practice
  record does not trigger a log read, write or reference load. Settled review
  remains quiet.
- ODF-603-type: report the specific budgeted-trial guidance, evidence,
  costs/limits and adoption conditions; no practice finding or automatic
  adoption. Unresolved human adoption remains actionable.
- Separate supported friction still reaches Other, without a known cause or
  remedy; category priority and exemptions preserve distinct concrete defects
  and principle conflicts. The useful practice stays in report context.
- Independent skip/unresolved selection and missing-history stops still apply;
  for eligible findings, missing identity/tool prevents a countable row,
  identical rereview makes no edit, and bounded candidate and recovery rules
  are unchanged. Pending CI remains pending.
- Main, deferred and explicit landing review retain report context. Independent
  refactor review identified and corrected the landing caller's no-findings
  wording: the renewed ODF-606 and ODF-603-type walks show no extra log,
  commit or publication, with attention for unresolved adoption even without
  a finding. Historical log disposition remains separate maintenance.

Observation locations: shipped retrospective **Select reviews**, **Review
process only from a real record**, **Record supported process findings** and
**Report**; recording reference **Classify the finding** and **Record the
evidence**; direct caller `references/process-review-of-a-run.md`, final
paragraph, and wrap-up's deferred review. Searches of shipped guidance and
Distribution tests/evaluation/scripts found no remaining practice admission
instruction or executable selector of that decision. No tests changed.

Focused proof: `npm run --silent lint -- --authored && git diff --check && wc -l
Distribution/src/skills/dough-execution-retrospective/SKILL.md
Distribution/src/skills/dough-execution-retrospective/references/process-finding-recording.md`
passed (250/121 lines; clock terminal exit 0). Independent refactor renewed the
same command with `Distribution/src/skills/dough-execution-retrospective/references/process-review-of-a-run.md`
added to `wc -l`; passed (250/121/28). Both observed the uncommitted candidate;
no proof was inferred from lint. Active slice 3.8 minutes, no overrun.
Actual adoption/generalization remains the later evaluation below.

## Later evaluation

At release/feedback maintenance, identify the containing release and actual
adoption. Independently sample eligible enabled reviews, including reviews
with no entry, and compare execution evidence to reports/findings. Check for
new practice-only records and missed supported issues; note retained useful
learning and proposals, exposure, counts and limitations. Subsequent feedback
cycles own this actual-use evaluation; delivery or an empty DearDough diff
alone is not evidence of observed improvement.

## Planning review

Slice-plan refinement not needed: one cohesive eligibility rule and one
representative report/record walkthrough loop, with the small necessary
prose consolidation in the same slice. Fits 15 active minutes with no code,
host rollout, or additional proof infrastructure. No remaining slice-specific
concern.

## Execution complete

Product advice: no change. The delivered increment `5ac27f096a8c02ee810836eca3df04e75c2638f2`
implements the selected scope and proof, including the necessary direct-caller
clarification. No correction or backlog reorder is supported. No E2E test
change; the shipped prose's semantic behavior review is the appropriate
boundary (ADR 0005); actual use remains the existing later evaluation. No
North Star topic is affected, and no intent-coverage protection risk remains.
