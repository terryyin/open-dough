# Speed up Git-heavy Distribution checks

**Identity:** SEED-464#speed-up-git-heavy-distribution-checks
**Source:** [Story](../../seeds/SEED-464-optimize-distribution-test-feedback.md#speed-up-git-heavy-distribution-checks)

## Goal and scope

Make the native-comparison checks under
`Distribution/evaluation/tests/native-guidance-checks/` measurably faster in
CI while keeping proof of their distinct Git and product behavior. This is
the slowest Git-heavy family in the baseline below. Each of its shell files
copies the harness into a fresh repository, builds a payload release
repository, then runs several real comparison pairs through
`native-guidance-check.sh`. Most pairs exist only to reach one branch of the
baseline-reuse rule in
`Distribution/evaluation/src/native-comparison-baseline-applicability.mjs`.

Included: direct Node tests of that rule over small saved baselines;
removing pair runs whose regression those tests or a surviving real run
detect; shrinking the remaining inputs; a measured experiment reusing one
immutable pair fixture across cases; and a CI timing comparison.

Excluded: the `git-publication`, `delivery-evidence`, `native-harness`,
`installation` and `dough-execute-plan` families, and
`native-guidance-check-launch-command-tests.sh`. The sibling story
[Run Distribution tests in one fast CI job](../../seeds/SEED-464-optimize-distribution-test-feedback.md#run-distribution-tests-in-one-fast-ci-job)
measures and reduces the remaining costs. No change to the CI matrix or
shard patterns. No product behavior change.

Assumption: a reused-baseline decision still needs one real pair, because
its reassessment (`assessBaseline`) reads the copied source and its
temporary tree. The miss branches all throw before that point.

Gates: the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
applies to every failure. A delegated focused proof command starts with
`npm run --silent lint -- --authored &&` (AGENTS.md). Run
`npm run --silent format` before each commit. Apply
[`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md): the
Distribution entry in `.planning/open-dough.json` selects it for
`evaluation/tests/**/*.test.mjs`. Local timing comparisons are relative,
before and after, in the same session, with the load average recorded. No
full suite is required: no shared path changes, and hosted CI runs the rest.

## Baseline

CI means over the three successful `main` runs
[47252507295](https://github.com/terryyin/open-dough/actions/runs/47252507295),
[47235990611](https://github.com/terryyin/open-dough/actions/runs/47235990611)
and [47233372385](https://github.com/terryyin/open-dough/actions/runs/47233372385),
from `files[].durationMs` in each `ci-proof-fragments-distribution-tests-N-attempt-1`
artifact's `distribution-file-N.json`:

| File | Mean seconds | Pair or capture runs |
| --- | --- | --- |
| `native-comparison-baseline-misses.sh` | 56.8 | 7 |
| `native-comparison-baseline-reuse.sh` | 54.5 | 9 |
| `native-comparison-baselines.sh` | 40.9 | 2 + replays |
| `native-comparison-incomplete.sh` | 23.5 | 1 + refusals |
| `native-comparison-refresh.sh` | 19.6 | 3 |
| `native-comparison-pairs.sh` | 18.7 | 3 |
| Family total | 214.0 | |

Distribution as a whole summed about 2,279 s per run over 649 files.

## Decisive premises

Observed at `d6ee2b09b` in this preparation workspace on 2026-12-04, load
average 12.7, with Homebrew Bash 5.

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| Pair runs, not fixture setup, dominate each file. | A scratch script sourcing `support/native-comparison-pair-fixture.sh` timed each step with `SECONDS`: `native_comparison_pair_fixture`, `_rule`, `_capture`, a concurrent `_record`, then a sequential `_record --reuse-baseline`. | Fixture 5 s, rule 1 s, capture 7 s, fresh pair 8 s, reused pair 6 s. Seven runs in `baseline-misses.sh` account for most of its time; fixture reuse can save about 5 s per file. |
| Every miss reason is decided by `baselineApplicability(file, current)` before any host run. | Read `native-comparison-baseline-applicability.mjs`; `native-comparison-pair.sh:40` calls it. | Fresh request, no file, unreadable or malformed file, case or payload differs, unknown project basis, host/version/route/machine differs, settings differ, material inputs differ, missing measurement, and required usage incomplete each return `reused: false` with a named reason. Only the match calls `assessBaseline`. |
| A small saved baseline can be built in a test. | Read `readBaseline` in `native-comparison-archive.mjs` and `digest` in `native-comparison-archive-evidence.mjs`. | Requires schema `native-comparison-baseline/v1`, `integrity` = `digest(JSON.stringify(rest))`, a complete capture, one completed turn, one input and a 40-hex payload revision. `digest` is exported. |
| CI reports per-file time for comparison. | Downloaded the three runs' artifacts above with `gh run download -p '*distribution*'`. | Each fragment lists `files[].durationMs`; the table above is computed from them. |

The proof premise for slice 1 (each new case fails without its branch) is
observed during that slice by a scratch disable of each branch.

## Ordered slices

### 1. Decide baseline reuse directly in Node
Type: Structure
Status: done

Add `Distribution/evaluation/tests/native-guidance-checks/native-comparison-baseline-applicability.test.mjs`.
Each case writes a small saved baseline and input manifest into a temporary
directory and calls `baselineApplicability`. Build the baseline through a
MakeMe builder step in `Distribution/tests/support/makeMe.mjs` (one
completed turn with measurements, one input, valid integrity). Cover:
explicit fresh, no file, missing and truncated file, case or payload differs,
unknown project basis, each condition (host, version, route, machine),
model and reasoning settings, a changed material input, an immaterial
`assess.bash` change that still matches, a missing measurement, and required
usage that is incomplete. Assert the returned `reason`.

Enables slice 2 and 3: those pair runs become redundant.

Proof: each case fails under a scratch disable of its branch, then passes.
`npm run --silent lint -- --authored && scripts/test.sh Distribution/evaluation/tests/native-guidance-checks/native-comparison-baseline-applicability.test.mjs`.

### 2. Keep only real-history misses in the baseline-misses check
Type: Behavior
Status: done

Behavior: from one frozen capture, a committed task change and a changed
payload revision each acquire fresh arms, the changed-payload baseline is
reused by the next matching pair, and the supplied baseline's bytes stay
unchanged. A broken Git basis or ref handling still fails this file.

Remove the missing, truncated, required-usage, model and reasoning pair runs
from `native-comparison-baseline-misses.sh`; slice 1 covers their reasons.
Keep one assertion that a fresh acquisition launches two sessions. Update
its purpose comment.

Proof: `npm run --silent lint -- --authored && scripts/test.sh Distribution/evaluation/tests/native-guidance-checks/native-comparison-baseline-applicability.test.mjs Distribution/evaluation/tests/native-guidance-checks/native-comparison-baseline-misses.sh`,
with local elapsed time recorded before and after.

### 3. Keep only real launches in the baseline-reuse check
Type: Behavior
Status: done

Behavior: a sufficient historical baseline, including a failed one, launches
only the candidate (one new session) and its record is distinct from a fresh
pair's. An archived pass cannot supply a missing fact.

Review the nine runs in `native-comparison-baseline-reuse.sh`. Remove those
whose only distinction is a condition or evidence-requirement reason that
slice 1 asserts. Keep the runs that prove session counts, the failed-baseline
reuse, and the fresh-versus-reused record difference. Shrink the remaining
inputs to the fewest files, commits and records the assertions need.

Proof: `npm run --silent lint -- --authored && scripts/test.sh Distribution/evaluation/tests/native-guidance-checks/native-comparison-baseline-applicability.test.mjs Distribution/evaluation/tests/native-guidance-checks/native-comparison-baseline-reuse.sh`,
with local elapsed time recorded before and after.

### 4. Remove overlap in the remaining comparison checks
Type: Behavior
Status: done

Behavior: replayable frozen baselines, refused and incomplete pairs, pair
verdicts, and refresh and recovery by basis hash each still fail their own
check when broken.

Review `native-comparison-baselines.sh`, `-incomplete.sh`, `-refresh.sh` and
`-pairs.sh` against slice 1 and each other. Remove a case only when a named
surviving case detects the same regression, and record that pairing in
Learnings. Shrink retained examples to the fewest files, commits, refs and
records. If the review finds no overlap in a file, leave it unchanged.

Proof: `npm run --silent lint -- --authored && scripts/test.sh` with the
four files and the slice-1 test, with local elapsed time recorded before and
after.

### 5. Reuse one immutable pair fixture across cases (measured experiment)
Type: Structure
Status: done

Build the harness copy and payload repository once per test run, keyed by
the digest of the copied inputs, and give each case a private writable
clone. Add one check that starts two cases concurrently from the same
template: one commits and moves refs, and the other sees none of its refs,
files or results (key example 2).

Keep the change only when three repeat runs and one parallel run of the six
comparison files pass, and their total local elapsed time is lower than the
same runs without it. Otherwise revert it and record the measurement in
Learnings. Enables slice 6's comparison either way.

Proof: the independence check, then
`npm run --silent lint -- --authored && scripts/test.sh` over the six
comparison files and the slice-1 test, three times and once in parallel.

### 6. Compare CI timings for the comparison family
Type: Behavior
Status: done

Behavior: comparable CI timings show lower elapsed time for the comparison
family, and the comparison names each removed case and the proof that
covers it (key example 3).

Read `files[].durationMs` for the comparison files from at least three CI
runs of the final revision (reruns allowed). Record the per-file means
against the baseline table, and list removed cases with their covering
proof. A family total not lower than 214 s stops for review.

Proof: the recorded table, citing the CI run IDs.

## Proof map

| Promise | Slice |
| --- | --- |
| Example 1: decision variants use small saved evidence; real history still catches a Git regression | 1, 2, 3 |
| Example 2: concurrent cases from one immutable fixture stay independent | 5 |
| Example 3: lower CI time, with removed cases and their covering proof | 4, 6 |

## Current decisions

- Target the native-comparison family only. It leads the Git-heavy files by
  CI time, and its pair runs mostly reach one pure rule. Other families go
  to the sibling single-job story.
- Keep the reused path in real pairs: its reassessment needs the copied
  source tree.

## Learnings

- Slice 1: `native-comparison-baseline-applicability.test.mjs` covers every
  listed reason; each of 14 scratch branch disables failed its case. The
  match branch runs without a real pair: a temporary tree with a stub
  `assess.bash`, empty `case.bash` and `native-observation.sh` lets
  `assessBaseline` reassess. The `derivedReaders` exemption stays uncovered
  (outside this slice's list). `scripts/test.sh` is not executable; invoke it
  as `bash scripts/test.sh`.
- Slice 2: `native-comparison-baseline-misses.sh` dropped the missing,
  truncated, required-usage, model and reasoning pair runs (covered by the
  slice-1 cases "a missing or truncated saved file is insufficient",
  "required usage that is incomplete is insufficient" and "a different model
  or reasoning setting is insufficient"). The not-comparable outcome of fresh
  arms under `--require-usage` moved onto the task-change run. Local time
  59.3 s → 25.8 s at load about 4.4. A scratch break of
  `native_comparison_pair_commit` ref resolution fails only the task-change
  run; a broken basis commit fails at the shared fixture capture.
- Slice 3: `native-comparison-baseline-reuse.sh` went from 9 to 8 runs. The
  separate reassessed run is covered by the slice-1 case "a changed assessor
  alone still matches and is reassessed", with its `baseline-assessment.json`
  provenance assertion moved onto the matched reuse run. The reused
  regressed run was first removed on the claim that the fresh regressed pair
  in `native-comparison-pairs.sh` covered it; wrap-up's Intent Coverage check
  on `63a03032c` disproved that (a judge fault returning `preserved` for a
  reused passing baseline against a failing candidate passed both files), so
  the run is restored and now fails under that fault. Kept: the
  insufficient-archive fresh pair (only proof that an archived pass cannot
  supply a missing fact), the applied-settings mismatch, explicit
  `--fresh-pair` (only end-to-end use of that option), and the failed-baseline
  reuse. File alone: 49–51 s before, 39–46 s after at load 4.2–5.3, before the
  restoration added one candidate session (about 6 s).
- Slice 4: `native-comparison-baselines.sh` lost the stream-adapter reader
  pair (covered by the new Node case "a changed stream or session reader is
  insufficient" plus the retained session-reader pair) and its separate
  export pair (export now reads the reader pair's result folder).
  `native-comparison-pairs.sh` lost the no-commit revision run (covered by
  the `unknown-payload` refusal in `native-comparison-incomplete.sh`).
  `-incomplete.sh` and `-refresh.sh` had no overlap and are unchanged.
  `baselines.sh` alone 34–38 s → 20–21 s at load 4.6–10.3; `pairs.sh`
  unchanged in time.
- Slice 5: reverted without a product change. Each of the nine fixture users
  calls `native_comparison_pair_fixture` once, and `scripts/test.sh` runs each
  file as its own job without exporting a shared run directory, so a
  once-per-run template cannot beat one build per file: sequential runs still
  build once each, and parallel files start together and would wait on the
  same ~5 s build. Only a cache surviving across runs could win, which is
  outside this slice. Without the change, the seven files one at a time took
  346 s at load about 5.4; the ceiling was about 30 s (6 × 5 s).
- Slice 6: CI means over attempts 1–3 of
  [47324861062](https://github.com/terryyin/open-dough/actions/runs/47324861062)
  at `0de17354c` (this story's final code merged with trunk), from
  `files[].durationMs`:

  | File | Baseline s | Final s |
  | --- | --- | --- |
  | `native-comparison-baseline-misses.sh` | 56.8 | 24.9 |
  | `native-comparison-baseline-reuse.sh` | 54.5 | 46.4 |
  | `native-comparison-baselines.sh` | 40.9 | 25.7 |
  | `native-comparison-incomplete.sh` | 23.5 | 27.4 |
  | `native-comparison-refresh.sh` | 19.6 | 24.3 |
  | `native-comparison-pairs.sh` | 18.7 | 23.6 |
  | `native-comparison-baseline-applicability.test.mjs` | — | 0.3 |
  | Family total | 214.0 | 172.6 |

  The unchanged `-incomplete.sh` and `-refresh.sh` ran 1.20× their baseline,
  so these runners were slower than the baseline's; scaled to the baseline's
  runner speed the family is about 144 s. Removed cases and their covering
  proof are listed under slices 2–4 above. Attempt 2 of the earlier run
  [47270951223](https://github.com/terryyin/open-dough/actions/runs/47270951223)
  failed `e2e/intent/intent-scope-collected-file-timing-gaps.spec.ts`, a
  launch-record race trunk fixed in `81a1d9333`; merging trunk (`0de17354c`)
  repaired it, and all three attempts above passed.

  After wrap-up restored the reused regressed run (`1f15e26e6`, slice 3
  learning), attempt 1 of
  [47331725643](https://github.com/terryyin/open-dough/actions/runs/47331725643)
  passed with a family total of 210.3 s (`-baseline-reuse.sh` 61.6 s) on a
  runner where the unchanged `-incomplete.sh` and `-refresh.sh` ran 1.46×
  their baseline, about 144 s at baseline runner speed. Its queued attempt 2
  was cancelled to spare about 20 minutes of sequential reruns for a one-run
  difference; the three 0de17354c attempts above carry the mean.

## Concern evidence

Refinement not needed: six slices within the limit, each with its own proof
loop and one file or rule in focus. Slice 4 may find no overlap in some
files; that leaves them unchanged and does not widen the slice. Slice 5 is a
bounded experiment with an explicit keep-or-revert rule. This review found no
remaining slice-specific concern.

## Execution complete

Product advice: no change to priorities. Carry one learning into the sibling
story [Run Distribution tests in one fast CI job](../../seeds/SEED-464-optimize-distribution-test-feedback.md#run-distribution-tests-in-one-fast-ci-job):
its "isolated fixture reuse" lever only pays when `scripts/test.sh` provides a
shared run directory or a cache that survives across runs (slice 5).
`native-comparison-baseline-reuse.sh` is now the family's largest remaining
cost. Wrap-up's Intent Coverage check found and this story restored the
reused regressed run.
