# Read test optimization leads from a smaller reader

**Identity:** SEED-423#read-test-leads-from-a-smaller-reader
**Source:** [Story](../../seeds/SEED-423-shrink-the-installed-distribution.md#read-test-leads-from-a-smaller-reader)

## Goal and scope

`ci-proof-leads.mjs` keeps its command line, attempt choice, `--summary`
check, units and first leads, and drops the tail row, the Selection block,
per-gap remedy text and the gaps that repeat the Attempt line. The eleven
reader-only scripts in
`Distribution/src/skills/dough-test-optimization/scripts/` (`leads`,
`attempts`, `gaps`, `revisions`, `project`, `ranking`, `ranking-table`,
`leads-table`, `table-text`, `scope`, `scope-gaps`; 1,753 lines at
`d9f8c4739`) shrink to about 1,100 lines, with their tests shrinking to match.

Exclusions: `ci-proof-read.mjs`, `ci-proof-check.mjs`, `ci-proof-archive.mjs`,
the summary writer and its contract stay unchanged; the Dashboard and
`dough-execute-plan` use them. The installed copies under `.claude/` and
`.agents/` change only through the next release.

## Current decisions

- The developer set the size outcome to about 1,100 lines on 2026-12-03:
  slice 6 measured that 900 would need dropping observed behavior (the
  `--summary` refusal reasons, adapter failure detail, origin inference).

- Folders keep ranking the items beyond the leads, so their figures and
  order stay; counting lead items would swap `e2e/sessions` and
  `e2e/launches` on the key example. Only the Tail row goes.
- `evidence-and-leads.md` names each kind of gap once with its remedy, and
  always sends the agent to the CI configuration for the test selection.
- Every file stays within the 250-line limit, split by responsibility; no
  file merge exists only to cut the count.
- Tests drive `leadsReport` and the CLI with typed GitHub and adapter
  stand-ins, as today. Per
  [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  no new test-support wrapper; the existing fixtures may only shrink.
  [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md#decision)
  holds: the first leads are preserved while the code shrinks.

## Decisive premises

| Premise | Observation (form and profile) | When | Result |
| --- | --- | --- | --- |
| The eleven scripts have no consumer outside the reader and its tests | Moved all eleven out of the workspace, ran `bash scripts/test.sh` on the 28 other CI-proof tests (`dough-test-optimization` minus leads/ranking/scope/attempt, `Distribution/tests/support/dashboard-ci-proof*`, `dough-execute-plan/ci-command*`), restored | `d9f8c4739`, 2026-12-03 | exit 0; the same runner exits 1 on `ci-proof-leads.test.mjs` with `ci-proof-leads.mjs` moved, so it discriminates |
| The key example's baseline table | `node Distribution/src/skills/dough-test-optimization/scripts/ci-proof-leads.mjs --revision origin/main` in this workspace | `d9f8c4739`, 2026-12-03 | exit 0; run 46898856825 attempt 1, the leads, folders and two gaps the story records |
| The like-for-like comparison route | `git archive d9f8c473948a87d0a777be9b54728300308b078c Distribution/src` extracted to job tmp; its reader run from this workspace with `--revision d9f8c473948a87d0a777be9b54728300308b078c` | 2026-12-03 | exit 0; identical to the baseline below its header |

## Ordered slices

### 1. Drop the tail row

Type: Behavior
Status: done
Estimate: 10–15 active minutes

Behavior: a summary with timed items in both units → the reader ranks →
each unit shows its totals, its leads and its top folders beyond the
leads; no Tail row appears. Remove the tail figures from
`ci-proof-ranking.mjs` and the tail rendering from the table scripts.

Proof: `ci-proof-ranking.test.mjs` and `ci-proof-leads-table.test.mjs`
assert the leads and folders and no Tail row; run the
reader's test files. Run the comparison route below and confirm the same
first leads per unit and the same folder order.

Accepted: the 11 reader test files pass; the comparison route on origin/main
differs only by the two removed Tail blocks. The refactor pass dropped the
`items` figure only the Tail row read.

### 2. Name each gap in one line

Type: Behavior
Status: done
Estimate: 10–15 active minutes

Behavior: an attempt with untimed results, a missing file breakdown, or
no listable attempt → the reader prints → each gap is one line without a
remedy, and passed-over or unknown-revision attempts add no gap.
`evidence-and-leads.md` lists each gap kind with its remedy, including the
`--summary` route for GitHub Actions and for a CI adapter. Remove
`summaryRemedy` and the remedy fields.

Proof: `ci-proof-leads-gaps.test.mjs`, `ci-proof-leads-adapter.test.mjs`
and `ci-proof-leads-cli.test.mjs` assert the gap lines and exit 1 when
nothing ranks; a source search finds no `remedy` in the reader scripts.

Accepted: the 11 reader test files pass; no `remedy` remains in the reader
scripts; on origin/main only the Selection line changes. `chosenAttempt`
still returns `passedOver` and `unknown`, now unread; slice 6 removes them.

### 3. Drop the Selection block

Type: Behavior
Status: done
Estimate: 5–10 active minutes

Behavior: any reading → the table has no Selection block; an entry with
missing or ambiguous parts still shows a gap naming them. The guidance's
Selection bullet always reads the CI configuration at the attempt's
revision. Remove `selectionOf` and the Intent-location declaration text.

Proof: `ci-proof-leads.test.mjs` and `ci-proof-scope-units.test.mjs`
assert the missing-part gap and no Selection line.

Accepted: the 11 reader test files pass; on origin/main only the Selection
block disappears. `ScopeEntry.units[].present` is now unread; slice 5 removes
it with the scope-item simplification.

### 4. One table renderer

Type: Structure
Status: done
Estimate: 10–15 active minutes

Merge `ci-proof-leads-table.mjs`, `ci-proof-ranking-table.mjs` and
`ci-proof-table-text.mjs` into one renderer of the remaining table. The
table text is unchanged. Owns the story's size outcome for rendering.

Proof: the table tests pass unchanged in their assertions; the comparison
route's output is byte-identical to slice 3's.

Accepted: `ci-proof-leads-table.mjs` alone renders the table (240 lines);
the 11 reader test files pass unchanged; the comparison output is
byte-identical to slice 3's. Reader-only scripts: 1,458 lines in 9 files.

### 5. One scope ranking

Type: Structure
Status: done
Estimate: 10–15 active minutes

Fold `ci-proof-scope-gaps.mjs` into `ci-proof-scope.mjs` and simplify the
scope items to what ranking and the gap lines read; keep
`ci-proof-ranking.mjs` only if the 250-line limit needs it. The table is
unchanged.

Proof: the scope, ranking and leads tests pass, consolidated where they
repeat one observation; the comparison route's output is unchanged.

Accepted: `ci-proof-scope.mjs` holds the scope gaps; `ScopeEntry` is gone;
the 11 reader test files pass; the comparison output is byte-identical.
Reader-only scripts: 1,354 lines in 8 files.

### 6. One attempt reading

Type: Structure
Status: done
Estimate: 10–15 active minutes

Reduce `ci-proof-attempts.mjs`, `ci-proof-gaps.mjs`,
`ci-proof-revisions.mjs` and `ci-proof-project.mjs` to the attempt choice,
the `--summary` check, the ancestry with changed in-scope paths, and the
project context `ci-proof-leads.mjs` reads: remove the unread `passedOver`
and `unknown`, code nothing reads, and comments that restate the code. Keep
every observed behavior. The table is unchanged.

Proof: every reader test file passes; `wc -l` of the remaining reader-only
scripts is about 1,100; the comparison route against the trunk reader shows
the same attempt, the same first leads per unit, the same folder order and
the same two gaps; a consumer trace of the removed modules finds no
remaining caller.

Accepted: the 11 reader tests and the 27 other CI-proof tests pass; the
reader-only scripts total 1,151 lines in 8 files (from 1,753); the output is
byte-identical to slice 5's and, against the trunk reader, differs only by
the Selection and Tail blocks. `chosenAttempt` returns the attempt alone.
The refactor pass dropped the absence assertions for the Selection block and
passed-over gaps, which only named removed behavior.

## Comparison route

```sh
B="$CLAUDE_JOB_DIR/tmp/base-reader"; mkdir -p "$B"
git archive d9f8c473948a87d0a777be9b54728300308b078c Distribution/src | tar -x -C "$B"
R=$(git rev-parse origin/main)
node "$B/Distribution/src/skills/dough-test-optimization/scripts/ci-proof-leads.mjs" --revision "$R" > before.txt
node Distribution/src/skills/dough-test-optimization/scripts/ci-proof-leads.mjs --revision "$R" > after.txt
```

Both read live GitHub; run them back to back so they choose the same
attempt. Compare the Attempt line, the first leads per unit, the folder
order and the gap reasons.

## Local verification

Apply the installed MakeMe selection before test changes. Run
`npm run --silent lint -- --authored && bash scripts/test.sh <reader test files>`
at each slice, plus the 28 CI-proof tests from the premise table at slice 6.
Use the default timeout. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and [consumer trace](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace).

## Plan concerns

No refinement pass was needed: the three Behavior slices each remove one
part of the table with its own proof, and the three Structure slices each
own the size outcome for one responsibility with unchanged output as proof.
This review found no remaining slice-specific concern.

## Execution complete

Product advice: no reorder or new story. SEED-423's audit overstated how
much the reader could lose: the plan aimed for a 49–66% cut, and the
delivered 34% keeps every observed behavior. Settle a size-feasibility
premise before setting a line target in its remaining stories. Process
review is deferred into wrap-up, after one Dough Intent Coverage check of
the same first leads and gaps on 4c17545e.
