# Prove affected consumers before accepting a slice

**Source:** [Find and prove every affected consumer before a slice is accepted](../../seeds/SEED-010-learn-from-execution-retrospectives.md#prove-every-affected-consumer)

**Identity:** SEED-010#prove-every-affected-consumer

## Goal and scope

Choose local proof from the behavior the slice changes. A coordinator can accept
the observation, reuse applicable proof, or return the specific gap. Preserve
asynchronous CI and its final wait. The retrospective exemption is already a
separate decision. Historical product repairs are fixtures for evaluation.

## Current decisions and evidence

- [ODF-150 and its project evidence](../../../docs/maintainer/findings/ODF-150.md)
  supply the failures and controls. Its October 29 compact-handoff trial lost a
  discovery lead and increased combined effort despite saving review time.
  Compare discovery, implementation and review together.
- At preparation revision `0f709bc84`, the three consumer-trace scripts total
  369 lines. The real CLI tests passed 9/9 with the command below. They cover
  useful removed-literal and untouched stand-in discovery, malformed input,
  and output requirements such as one kind and disposition per matched file.
  A passing formatting assertion measures the old output contract. Preserve
  its useful discovery through the supported workflow when replacing it.
- The existing shared owner is
  [executable proof](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace).
  Delegation, return-report, post-change-refactor and wrap-up repeat parts of
  its search or evidence requirements. Inspect the delivery handoff too.
  Use the current focused runners, repository search and proof links before
  introducing any mechanism. One decision and one observation should survive
  all handoffs. Keep independent static, runtime and layout obligations when reached.
- **Slice 1 result (evidence and decision; slice 2 not started).** Inputs were
  frozen before any alternative ran, each as slice revision and parent with
  the recorded mismatch as assessor answer: 838 Changes only
  `78352e1b9`^`4256182d1`; 853 response and tab order
  `a58ebe395`^`f9cc29d42`; 888 stale ref reader `fc5d1a888`^`1e821191a`;
  854 JS-string callback `d78f43412`^`30000855d`; 868 shell regex
  `2fc4cdd17`^`53a1e7ab6`; 771 typed lint `9906d7004`^`7ff45deab`;
  controls Pygardon plan 553 (`c657fd721`) and plan 625 slice 2
  `55d98f179`^`fe871dfe5`. The current trace, run with `--base <parent>` at
  each slice revision, printed 593–1,460 rows per slice (37–84% matched only
  by the slice's own plan path) and listed the missed consumer in one of six
  failure inputs (771), where `git grep publishSessionClose` returned the same
  single file and the miss was an acceptance exclusion. Plain search chosen
  from the changed boundary found 888's reader (`origin/${` in
  `dashboard/server`, 15 lines) and 868's shell test (`serving-modes` stem,
  7 lines); neither aid finds 838, 853 or 854, which only the affected
  surface's runner observes. Plain search lost no assessor consumer the trace
  found. Decision for slice 2: retire the per-file Disposition worksheet, its
  renderer and kind rules, and the repeated search and transcription
  instructions in the callers. Select proof by effect: changed default or
  visibility → every test directory opening the surface, failures counted
  from each runner's summary (838: `e2e/review` + `e2e/intent`, 103 of 422
  specs, plus the mounted directories); rendered row or whole answer → the
  surface's mounted directory plus specs comparing the answer whole; typed
  contract with runtime or string callers → the owning backend directory;
  signature or return type → full check-only lint and typecheck; stopped
  state writer → state-reader search, then a discriminating check; moved
  test file → stem search including `Distribution/tests`. Term derivation is settled: retire
  `consumer-trace-terms.mjs`. On the trace tests' own fixtures (removed
  literal, untouched stand-in, import form, untracked reader, rename inside
  one file) `git grep --untracked -l -i -F` over the changed paths, their
  basenames and stems and the diff's removed quoted literals returned the
  identical consumer sets (3, 7 and 0 files) in 0–236 bytes against 933–2,807.
  Slice 2's withheld-verdict proof still owes two observations: an agent given
  only the planned effect chooses the state-reader search (888) and the stem
  search (868), since those terms were chosen here knowing the recorded
  inference; and a consumer reachable only through a changed declared
  identifier, which no fixture or frozen input isolates. The historical
  implementers' supplied terms are unrecoverable and no historical suite was
  rerun (runner coverage is membership plus the recorded CI result).
- **Slice 2 result.** The shared owner is now
  [choose proof from the changed effect](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect):
  a nine-row effect-to-proof table replaces the worksheet, and the three
  trace scripts (369 lines) with their tests and fixture (389 lines) are
  retired; `git-changes.mjs` keeps only what `test-entry-rules.mjs` uses.
  Withheld-verdict trials gave fresh agents only that section and each frozen
  slice revision. Final wording selected every assessor answer: 838
  (`e2e/review`, `e2e/intent`, sessions importers), 853 (tab-order spec,
  `snapshotButtons` callers and whole-answer readers named individually, 571
  spec files after the first wording selected about 760), 888 (reader at
  `storyReviewPublishedLanding.ts:45` and a recorded-landing discriminating
  check), 854 (`backend-tests/launches`), 868 (`dashboard-concurrent-runs.sh`),
  771 (whole-project lint, on the third wording). The 625 control kept its
  recorded proof with no added spec run or record; the assessor added one
  whole-project lint. Rows changed after round 2 were retried only on 771.
  For slice 3: the owner file grew from 1,600 to 1,688 words while the six
  edited guidance files fell from 7,201 to 7,057; the importer trigger of
  the static row selects the whole-project static check for most changes in
  a typed project; assessors still found "the smallest suite" unclear
  between named files and directories; the refactor handoff in
  `deliver-the-change.md` still re-supplies inspected setup and observations;
  `planning.md#own-executable-proof` remains an indirection; installed copies
  under `.claude` and `.agents` hold the old rule until release, so replays
  read `Distribution/src`. The refactor pass named two more candidates: the
  obtain-or-return rule is stated twice in the owner section and again in
  `wrap-up.md`, and `dough-post-change-refactor/SKILL.md` "Decide before
  editing" still applies the proof rule to the incoming change as well as
  the refactor's own edits. Trial returns are in the session; the
  implementer's report is `slice-2-report.md` in the checkout's evidence
  location.
- **Slice 3 result.** The six guidance files are 6,933 words (7,201 at
  `af6bd8ea2`, 7,059 after slice 2); the owner file is 1,672 against 1,600
  and cannot return to base without editing the nine rows. Trace logic is 72
  lines (`git-changes.mjs`) against 513 plus 389 of tests, nothing relocated.
  On the 625 control the old path required at least 2 script runs, 3 proof
  records and 4 coordinator re-inspections; the candidate requires 0, 1 and
  1, the same single test command, and one whole-project check-only static
  command the static row adds (unknown for Pygardon 553). All six frozen
  misses are selected, by blind selection rather than rerun suites. Queued
  plans 611, 612, 617 and 865 now point at the effect rule; Taken plans 607
  (L128–131), 896 (L220–222) and 902 (L101–103, L186) still direct the
  retired trace. Verdict: simpler in guidance and scripts with no lost lead;
  the owner-file size and the added static command are the two open points.
  Detail is in `slice-3-report.md`.
- [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  and [ADR 0006](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md)
  govern simplicity and one shared instruction owner.
  [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md) and
  [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
  govern matched comparisons and total cost. The current North Star topics
  concern Dashboard implementation; historical Dashboard cases supply evidence only.

## Local gate and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
in each brief and repair. For trace changes run
`npm run --silent lint -- --authored && node --test Distribution/tests/skills/dough-execute-plan/consumer-trace*.test.mjs`
or their maintained successor. Run the payload link and installation checks
when references or shipped files change. Per [AGENTS.md](../../../AGENTS.md),
run long macOS checks fully awake on AC under `caffeinate -s -i`.
Use ordinary independent refactor, focused proof, publication and overlapping CI.

## Ordered slices

### 1. Establish which proof choices lose a consumer

Type: Behavior
Status: done

From the linked ODF-150 catalog, account once for every retained miss on a
known release containing 0.3.102 or later. Mark uncertain releases separately.
At each plan, discovery and acceptance step distinguish observed omissions,
incorrect exclusions and unknowns. Use the recorded parent revisions and
actual commands or returns where recoverable. Keep a compact case-to-source
table here during execution. Bound the first pass to the catalog and linked
evidence. If recovery outgrows a slice, divide by project before continuing.

Case-to-source table (O observed omission, X incorrect exclusion, N named by
the plan, ? unknown;
plan / discovery / acceptance; lines are in
[ODF-150](../../../docs/maintainer/findings/ODF-150.md)):

| Case | Release | Project | Source | P / D / A |
| --- | --- | --- | --- | --- |
| 771 typed lint of unchanged spec | 0.3.110 | Open Dough | L170, `9906d7004` → `220f9999c` | O / X / X |
| 773 path-scanning stream guard | 0.3.110 | Open Dough | L171, `209ef6682` → `f2de57e17` | O / X+O / O |
| 766 install payload list | 0.3.110 | Open Dough | L172, `c4b05ec8c` → `e230e0dce` | O / O / O |
| 747 incomplete install, evaluation fixture | 0.3.110 | Open Dough | L173, `7618eb83c`, `534819515` | O / O+X / O+X |
| 823 REST-to-Git shared fixture | 0.3.117 | Open Dough | L198, `f20d569a4` → `2cedaf2be`, `bd0d18913` | O / O / O |
| 853 whole response, keyboard order | 0.3.116 | Open Dough | L199, `a58ebe395` → `92ce46436`, `27835e4fe` | O / X / X |
| 854 JS-string settlement fixture | 0.3.116 | Open Dough | L200, `d78f43412` → `c64a51f65` | O / O / O |
| 827 Board helpers and installed route | 0.3.114 | Open Dough | L201, `7c954f1e6`, audit `6f977bf30` | N / O / O |
| 838 browse tree | 0.3.114 | Open Dough | L202, `c01b0e95c` → `91dd9aab1`, `301516b31` | O / O / O |
| 837 story evidence | 0.3.114 | Open Dough | L203, `c5397d479` → `d9278674b`, `56c052899` | O / O / O |
| 837 sidebars below 52rem | 0.3.114 | Open Dough | L204, `fcefc22ac` → `a2343a170`, `47788abc2` | O / O / O |
| 900 toolbar outside scroll container | 0.3.117 | Open Dough | L206, `604884bc0` | O / O / O |
| 838 Changes only default | 0.3.114 | Open Dough | L207, `78352e1b9` → `ea182f834` | O / O / O |
| 868 shell regex on moved spec | 0.3.116 | Open Dough | L208, `2fc4cdd17` → `eebacad85` | O / O / O |
| 887 retired provider holds and counts | 0.3.117 | Open Dough | L209, `44e861b6f` → `ebba3982e` | O / O / O |
| 888 stale ref reader | 0.3.117 | Open Dough | L210, `fc5d1a888` → `f9bf05a82` | O / O / O |
| DD-529 typed builder, Vitest only | 0.3.105 | Pygardon | [evidence](../../../docs/maintainer/findings/ODF-150-pygardon-evidence.md#pygardon--dd-529), `41422a75` → `44a53352` | O / ? / O |
| *Uncertain:* 858 unprobed plan decisions | unknown | Open Dough | L205, Take `7a61ef705` | O / ? / ? |
| *Uncertain:* SEED-372 layout consumer (plan 639) | unknown | Open Dough | [evidence](../../../docs/maintainer/findings/ODF-150-open-dough-evidence.md), `1fc77eab2` | ? / X / X |
| *Uncertain:* SEED-119 Markdown autosave | modified, base unknown | Doughnut | [evidence](../../../docs/maintainer/findings/ODF-150-doughnut-evidence.md), `3349feafb` → `c5134729b` | ? / O / O |

Plan-step entries come from a keyword search of each PLAN.md for the missed
consumer or purpose: at the slice's parent for the six frozen cases, at the
Take revision for the other Open Dough plans (900 at `604884bc0`, its first
revision holding the plan), and from the recorded Pygardon plan. Plan 827
names the installed HOME route it then qualified. The three uncertain-release
plans were not read. Original private traces and returns were not recovered,
so discovery entries rest on the catalog wording.

Proof: Freeze representative inputs before trying alternatives. Include the
Changes only default (838), whole response and keyboard order (853), stale
ref reader (888), one runtime or cross-language consumer and a static check.
Use the recorded mismatches as assessor answers. Include the successful
out-of-directory importer and a clean unchanged-boundary reuse control.
Compare plain project search plus the affected runner with the current trace.
The result identifies which discovery aid pays for itself, what duplicate
work to delete, and the smallest affected suite when enumeration is unreliable.
An inconclusive comparison keeps dependent edits pending.

### 2. Select evidence from the changed behavior in one place

Type: Behavior
Status: done

Replace the per-file disposition worksheet with the smallest discovery path
supported by slice 1. Retire the renderer and classification rules that serve
only that worksheet. Retain a smaller search helper only if the comparison
requires it. Update the shared proof rule and its direct callers together.
The plan names the affected behavior, the implementer supplies the observing
check, and the coordinator reuses that result or returns the missing purpose.
An unsearchable default or shared boundary calls for the smallest suite that
covers it. If an existing suite cannot observe the consequence, obtain a
discriminating check before acceptance.

Proof: Withhold the later CI verdict in the frozen default, enclosing-response
and state-reader cases. Verify selection of the affected journeys, both
response and tab-order checks, and a check that loses the landing choice on
the stale ref respectively. Recheck the runtime and static examples and the
known positive discovery leads. A neighboring green result leaves the gap
open. Run the real entry points for retained search behavior and update or
retire obsolete output assertions with their consumers.

### 3. Carry accepted proof through the remaining handoffs once

Type: Behavior
Status: done

Replay a clean slice from planning through independent refactor and coordinator
acceptance, then a repair that changes what the consumer observes. Remove
residual instructions to regenerate or transcribe discovery and proof.
Reuse the original observation in the first case and obtain only the newly
owed observation in the second. Branch CI continues during the next slice.

Proof: Compare the old and candidate workflows on the same frozen cases.
All missed purposes must be selected and proved or explicitly held before
acceptance. Both clean controls must pass with no additional test commands
and no additional proof records. Show the removed responsibilities in the
scripts and the deleted instructions across all affected phases. Compare
total runtime guidance words, maintained trace logic including any relocation,
and combined preparation/review effort. Accept only a simpler result in both
guidance and scripts with equivalent or better discovery. If a case loses
a lead or shifts work to another phase, revise or discard the candidate.

### 4. Keep the static check to changed modules and their importers

Type: Behavior
Status: done

Developer direction on 2026-11-30 after the execution-complete handoff: the
whole-project static check on clean slices should give way to a simpler,
faster alternative that covers most cases. The static row now runs the
static check on the changed modules and the files that import them, and the
typecheck only when a signature or type was edited. Importers reached only
through another module are left to CI.

Proof: a fresh agent given only the reworded section and the 771 revision
selected `npx eslint` on eleven files including
`e2e/sessions/recently-done-published-sessions.spec.ts`, the recorded miss,
and no typecheck. Type-aware ESLint on that spec alone took 4 s here against
1 min 42 s for the whole project. The link and three install checks passed
(`s4-proof` in the evidence location). The other frozen cases were not
retried; their rows are unchanged.

## Execution complete

Product advice: no backlog change. Taken plans 607, 896 and 902 still direct
the retired trace; by the developer's decision each is repointed as its
execution closes, or before the containing release. The trials observed
selection only: no frozen suite was rerun, and wording changed after round 2
was retried on 771 alone, so effectiveness rests on the evaluation after
delivery. `docs/maintainer/findings/ODF-150.md` line 133 links the removed
`#record-the-consumer-trace` anchor and is corrected with the response
record. Process review is deferred into wrap-up.

## Story obligations

### G1. Open plans still direct the retired trace script
Reported: slice 2 — "Active plans 607, 611, 612, 617, 865, 896 and 902 mention the consumer trace in their own text. I did not check how each uses it, and they are not mine to edit. Any that tell the executor to run the script will break once this change is released."
Story clause: "Remove repeated instructions and script responsibilities"
Disposition: proved by slice 3: `grep -n -i -E "consumer-trace|record-the-consumer-trace|consumer trace" .planning/slice-plans/{611,612,617,865}-*/PLAN.md` returns nothing and no shipped file under `Distribution/src` names the trace; the Taken plans 607 (L128–131), 896 (L220–222) and 902 (L101–103) belong to running executions whose installed copies keep the script until they update, and their lines are carried to wrap-up as a follow-up

## Evaluation after delivery

Record the response and first containing release at ODF-150. In the next
ordinary executions of that release in Open Dough and one client, count plans,
omitted-consumer failures, added local proof, repeated work and interruptions.
Include clean plans and record unknown costs. Future exposure establishes
effectiveness. Historical replay establishes only what it observed.

## Preparation assessment

The first slice bounds the unresolved choice about which search behavior to
retain. The next two slices have distinct observable outcomes: selecting
sufficient proof and carrying it through later handoffs without repetition.
No separate plan-refinement pass or remaining slice-specific concern.
