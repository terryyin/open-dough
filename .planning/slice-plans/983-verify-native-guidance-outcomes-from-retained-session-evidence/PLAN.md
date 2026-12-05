# Verify native guidance outcomes from retained session evidence

**Identity:** SEED-464#verify-native-guidance-from-session-evidence

**Source:** [Verify native guidance outcomes from retained session evidence](../../seeds/SEED-464-optimize-distribution-test-feedback.md#verify-native-guidance-from-session-evidence)

## Goal and scope

Check each pair, archive, recovery and supplier-publication decision once, at
the operation that makes it, from retained session evidence in a private
directory. Retire the launched journeys in
`Distribution/evaluation/tests/native-guidance-checks/` that exist only to
obtain records: `native-comparison-incomplete.sh`, `native-comparison-refresh.sh`,
`native-comparison-baselines.sh`, `native-comparison-pairs.sh` and the extra
journeys of `native-guidance-check-supplier-watch.sh`.

Excluded: arm selection, `native-comparison-baseline-reuse.sh` and
`native-comparison-baseline-misses.sh` (the landed baseline story, plan 981), the folder's
other files, and the CI job layout. Retained records, archives
and the maintainer entry's output keep their formats.

This plan starts after the baseline story lands, as its recorded dependency
states. Its Distribution E2E, `e2e/distribution/saved-baseline-reuse.spec.ts`,
then proves that the maintainer entry launches, retains and judges a real
scripted session, and its baseline-misses journey keeps a fresh pair through
the entry.

## Baseline

[Main run 47464691067](https://github.com/terryyin/open-dough/actions/runs/47464691067#artifacts),
attempt 1, at `0be138bf4`, from the three `test-times` artifacts:

| File | Seconds |
| --- | ---: |
| `native-comparison-incomplete.sh` | 35.3 |
| `native-comparison-refresh.sh` | 32.5 |
| `native-comparison-baselines.sh` | 32.3 |
| `native-comparison-pairs.sh` | 30.4 |
| `native-guidance-check-supplier-watch.sh` | 16.3 |

The folder summed to 280.8 s. The five files this plan owns sum to 146.8 s.
Locally the shared pair fixture took 7 s to build and one concurrent
substitute pair 9 s (load about 12, 2026-12-05).

Before changing a family, time its original file and its replacement with the
same `bash scripts/test.sh` invocation and load, and count its shell
scenarios. Report the figures the
[family timing criteria](../../seeds/SEED-464-optimize-distribution-test-feedback.md#family-timing)
name in the slice's proof record.

## Decisive premises

Observed in the preparation worktree at `dc4a2e690` on 2026-12-05 with Node
24.21.0 and Homebrew Bash 5. Evidence came from one scratch run of
`native-comparison-pair-fixture.sh`: a preserved pair, a pair whose candidate
was interrupted, and a capture under the `shortcut` rule. The attempts were
copied to a private directory and the fixture directory was moved away before
each observation below.

| Premise | Consuming operation and result |
| --- | --- |
| Archive export and reassessment need only a retained attempt directory and this checkout's case files. | `node Distribution/evaluation/src/native-comparison-archive.mjs export <attempt> <out> <checkout> <tmp>` on the copied failing attempt saved an archive with `baseline-outcome: fail` in 0.11 s. `assess` on that archive returned its `sourceIntegrity` in 0.07 s. The same export on the interrupted attempt exited 2 with `baseline stopped before its outcome was judged` and wrote no archive. One attempt holds 33 kB in 17 files; its `record` names two absolute paths. |
| The pair judge and its report lines read only a pair observation file. | Sourcing `native-comparison-verdict.sh` and calling `native_comparison_judge` on the copied `pair-observations.txt` gave `preserved` in 0.07 s. The interrupted pair gave `incomplete` with the stopped-arm reason, and `native_comparison_verdict_recovery` printed its three recovery lines, in 0.03 s. |
| Recovery works on a tiny hand-built history and record. | A scratch repository with three one-line inputs, a record naming their hashes, a rename of the case directory and a later edit of one input: `native-guidance-check.sh --recover <record> --payload-repo <tiny>` with a stub `codex` on `PATH` exited 0 in 1.0 s, searched 2 commits and named the earlier directory `cases/comparison/tiny`. With the record's verdict line edited it exited 1 in 0.26 s with `record-history: edited since … (2 versions)`. On the 837-file fixture copy with 68 inputs the observer alone took 4.7 s. |
| A JSDoc contract can be checked statically and rejects a wrong shape. | `tsc --noEmit --allowJs --checkJs --strict --module nodenext --target es2022 --skipLibCheck` (TypeScript from the repository's locked dependencies) on a scratch `// @ts-check` operation and caller reported TS2322 for a wrong argument type and TS2339 for a wrong result property. The same command on `native-comparison-archive-assessment.mjs` reports implicit-any errors in `native-host-stream.mjs`, so a checked contract lists its own modules. No CI step checks Distribution `.mjs` files today: `npm run typecheck:dashboard` is the only type check. |
| Only `native-comparison-incomplete.sh` proves that the runner never resubmits a stopped turn. | `grep -rl 'resubmit\|neither retried\|never retries'` over `Distribution/evaluation/tests` and `src` names that check and the two production files alone. Slice 4 keeps a launching check for it. |
| The baseline story's journey and static check exist when this plan starts. | Landed on `origin/main` at `319ea849b` (2026-12-05): `e2e/distribution/saved-baseline-reuse.spec.ts` captures and compares through the public command, and `npm run typecheck:distribution` checks the `files` list of `Distribution/evaluation/tsconfig.json` in the CI lint job and the pre-commit hook. `native-comparison-baseline-misses.sh` keeps the fresh launches, now with one explicit fresh pair. Slice 1 extends that list and slice 4 names that journey as the wiring owner. |

## Ordered slices

Each slice ends with its focused proof, composed as
`npm run --silent lint -- --authored && bash scripts/test.sh <files>` with
Bash 5 on `PATH`. Before a slice removes a check, a scratch fault in the
production rule must fail the surviving check, and the slice's proof record
names that pairing for every removed scenario.

### 1. Judge a pair by a checked operation

Type: Behavior
Status: done

Move the decision of `native_comparison_judge` into a `// @ts-check` module
beside it, taking a typed pair observation and returning the outcome, status
and reason. The shell function keeps its name and globals and delegates to
it. A Node test owns one case per outcome (`preserved`, `improved`,
`regressed`, `neither-passed`, `incomplete`, `not-comparable`) and one per row
of `native-comparison-verdict-counterexamples.sh`, which then goes. Check the
module and its test with the scoped static check the baseline story lands,
extended to these files. Show that it rejects a wrong argument and a wrong
result property.

Proof: the new judge test, `native-comparison-pairs.sh` unchanged and green,
and the static check's two rejections.

Accepted proof: all 17 checked verdict cases passed, including all six
outcomes and each previous counterexample. Before helper retirement, isolated
production faults failed the named surviving case for each of the 14 rows:
improvement, neither passed, cheaper failed candidate, missing assessment,
both incomplete arms, both mutable payloads, case basis, project basis,
different settings, unknown settings, different host and different events.
Unfaulted unit cases: median 0.057 ms, p95/max 0.857 ms, none over 100 ms.
The two launched journeys keep all assertions; only the retired helper
source and invocation were removed. Focused runner, saved-baseline conclusion
test and scoped static check passed; deliberate argument TS2322 and result
TS2339 rejected. The refactor found that a failed Node judge could otherwise
append an unjudged verdict in an OR-list; explicit propagation and a
conclusion regression case passed. The module is included in the committed
comparison basis. Full proof and fault map in checkout Git evidence
`slice1-return.md`, `slice1-refactor-return.md` and corresponding run records.
The refactor focused command selected verdict, pairs, baseline judgement and
Distribution typecheck (48.055 s including lint). No remaining gap in slice
1. Shared MakeMe factory is 248 lines before formatting: assess a cohesive
split before additional accessors cross the 250-line limit. Align retired
counterexample navigation references when retiring the launched pairs.


### 2. Report effort, unknowns and recovery guidance from the same operation

Type: Behavior
Status: done

Move `native_comparison_verdict_effort`, `_unknowns` and `_recovery` behind
the slice 1 module with the same printed lines. Cases: an incomplete pair
computes no effort difference and names the stopped arm's unobserved turns;
a not-comparable pair names the unknown settings; a regressed pair's lower
effort is `not a gain`; a preserved pair reports the command difference.

Proof: the report cases, and `native-comparison-pairs.sh` and
`native-comparison-incomplete.sh` unchanged and green.

Accepted proof: seven direct checked report cases cover incomplete partial
effort, one/range unobserved turns and recovery, unknown settings/workers,
regressed lower effort, preserved delta, and complete/unavailable native
accounting. Seventeen verdict cases, unchanged launched pairs and incomplete
journeys, saved-baseline judgement and Distribution typecheck passed.
Byte parity of prior shell and new individual/combined adapters across all
six outcomes passed. Refactor unified the kept/comparable outcome semantics
and added the shared module to the retained basis; reran five-file focused
authored-lint + runner, typecheck and parity, 33.472 s. No gap or retired
checks in this slice. Evidence: checkout Git evidence slice2-return.md,
slice2-refactor-return.md, and corresponding retained run records.


### 3. Observe an arm from retained evidence

Type: Behavior
Status: done

Add a MakeMe builder that writes one retained attempt (record, observations,
turn streams, session copy, proof receipts) into a private directory, shaped
like the substitute's evidence observed above, with relative paths only. Move
`native_comparison_pair_observe_arm` and `native_comparison_pair_match` into a
checked operation that the shell functions delegate to. Cases: a complete
arm; an arm whose second turn has a truncated stream and no later turns; an
arm without a session record (workers and settings unknown); events that
differ between arms; a payload label instead of a frozen commit.

Proof: the observation cases feeding slice 1's judge give `incomplete` and
`not-comparable` for the two stopped arms, with the launched checks still
green.

Accepted proof: eight retained-evidence cases passed, including interrupted,
silent and stale reported stops, missing session/unknown worker settings,
differing events and label rejection. They feed the production observer,
matcher, serializer, judge and report. Median 8.095 ms, p95/max 9.784 ms,
none over 100 ms; includes private setup and cleanup. All 13 old/new
observer parity scenarios matched bytes in rows and five compare facts.
Unchanged launched pairs/incomplete, baseline acquisition and judgement,
verdict/report and scoped typecheck green. Delegated observer or matcher
failure retains nonzero/no appended report. Refactor shared numeric effort
parsing and repeated focused runner, static check, observer and report byte
parity (37.511 s). Builder produces a four-turn archive-ready attempt with
relative names and executed proof; shared factory partition preserves all
accessors. Evidence: slice3-return.md, slice3-refactor-return.md and retained
run records in checkout Git evidence. Commit hook exposed a Prettier-moved
const assertion (TS2345); moved the typed facts list outside interpolation,
formatted, and reran authored lint, direct observer cases and scoped typecheck
with exit 0. Registered CI at efd87758e (run 47533881992, attempt 1) failed only
native-stream-replay: retained builder omitted from exact shape writer map.
Exact guard reproduced locally; registered builder as writer only, no reader
restriction change. Authored lint, replay guard counterexamples, retained
observer test and scoped typecheck passed. Independent refactor no changes.
Complete failed-attempt inventory accounted for the sole failure. Evidence
repair3-return.md and CI diagnostics in checkout Git evidence. Slice 4 must map classified stop facts
separately from raw stream classification: retain no-resubmit launch and
prove unique runner behavior through surviving runner checks before removal.


### 4. Retire the launched pair journeys

Type: Behavior
Status: done

Remove `native-comparison-pairs.sh` and the three substitute pairs of
`native-comparison-incomplete.sh`. Keep its refusals before any start in one
check that needs no fixture copy, and move the missing-prerequisite refusal
to the smallest input that reaches it. Keep one launched arm with the
`interrupted` fault that proves the runner does not resubmit a stopped turn,
run without the pair fixture. The record's wiring from entry to retained
pair belongs to the baseline story's Distribution E2E and its fresh pair in
`native-comparison-baseline-misses.sh`.

Proof: the fault pairings for every removed scenario, the retained checks,
and the family timing figures for the two files.

Accepted proof: all five removed pair scenarios have named surviving owners
and representative scratch production faults: 10 direct faults failed the
named assertions, plus a real resubmission fault failed the exact 3-vs-2
turn count. Quiet effort and regression, both interrupted arms, stale
thread and unrecorded session facts are checked against retained evidence;
raw absent/wrong-thread streams go through real supervisor and final-state
retention. One full interrupted arm retains no-resubmit, refusal tripwire
and minimal prerequisite checks. The existing baseline-story E2E now
observes the unique frozen payload/tree/digest, case basis bytes, conditions,
actual distinct session records, declaration ordering and remote isolation;
one existing journey, zero added launches. Baseline-misses unchanged and
green; stream completeness/replay and both scoped typechecks pass.
Navigation updated. Refactor split E2E observation steps with no added
launch; authored lint, dashboard typecheck and E2E pass.

Comparable local timing (same runner/default 4 slots, load 3–5, AC):
original pairs 18.3 s + incomplete 21.5 s = 39.8 s file sum, 23.666 s wall
with lint. Replacement incomplete 2.6/2.8 s + five Node files 3.5/3.9 s =
6.1/6.7 s file sum, 5.446/5.193 s wall; 84.7%/83.2% reduction. High-load
original 76.8 s separately, not compared. Original 12 shell scenario groups
(5 full pairs = 10 arms); replacement 8 groups (1 full arm) + 39 Node
cases, no shared pair fixture. Original shared setup 3.195 s + cleanup
0.450 s per file; Node per-case private setup included; total startup
~0.47 s. Median 0.127 ms, p95 815.160 ms, max 972.254 ms; six >100 ms pay
actual shell bridge/supervisor retention, none >=1 s. Existing E2E 10.4 s,
one reused, none added. Full fault map, individual timing and outliers:
slice4-return.md, slice4-refactor-return.md and corresponding run records
in checkout Git evidence. Main timing remains slice 8 obligation. Formatter found SC2034 on the
sourced watchdog settings; narrow assignment-specific annotations explain
actual consumer native-run-owned. Authored lint, interrupted-arm + observer
proof and scoped typecheck pass after the repair.


### 5. Replay and export archives from retained evidence

Type: Behavior
Status: done

Give `exportBaseline` and `assessBaseline` checked inputs and results. From
slice 3's builder, one case each: a completed failing session exports as
`fail`, and reassessment after its raw evidence is deleted reports `fail`
with the archive's integrity while the archive stays byte-identical; missing
executed proof or an empty proof receipt refuses export and writes nothing;
an interrupted attempt refuses; account-bearing rows and absolute paths stay
out of the archive; an existing archive is not overwritten; a compact copy
keeps its integrity; owned-worker proof counts usage once. Then remove
`native-comparison-baselines.sh`. Its changed-reader case is arm selection
and stays with the baseline story.

Proof: the archive cases, the fault pairings, and the timing figures.

Accepted proof: 13 retained-archive cases and checked exporter/assessor
contracts passed. Valid archive schema/hash/bytes remain; failing session
replays after raw cleanup with exact source integrity and unchanged archive.
Missing executed proof/empty receipt/interrupted evidence refuse export;
privacy, tamper, immutable target, compact copy, actual pair arm, and owned
worker deduplicated usage/proof covered. All 16 predecessor scenario groups
map to surviving owners; 17 isolated faults failed the named assertions
before retirement, including unchanged changed-reader applicability owner.
Explicit public preflight/copy/export/assess proof starts no host. Prior
baseline misses, acquisition/applicability/judgement, archive usage, supplier
watch roundtrip, native stream replay guard, scoped typecheck and one reused
E2E 9.4 s (zero added launches) green. Four negative diagnostics reject
wrong archive input/result shapes. Independent refactor owns field-map
contracts at producers; six focused archive/baseline files, typecheck and
identical negative diagnostics passed.

Same runner/default workers comparable low-load original 22.3 s file /
22.860 s wall; replacement 1.5/1.9 s sum (three files) / 1.325/1.492 s wall,
93.3%/91.5% file reduction. High-load original exact pre-change 37.7 s
separate. Original 16 scenario groups and one fixture build (3.446 s setup,
0.374 s cleanup); 13 new cases, no model launch, no shared fixture; median
86.072 ms, p95/max 446.565 ms; six >100 ms pay assessor/CLI real work, none
>=1 s. Individual setup/startup and full fault map in slice5-return.md,
slice5-refactor-return.md and run records in checkout Git evidence.


### 6. Recover a record's basis from a tiny Git history

Type: Behavior
Status: done

Build the history of the third premise in a private directory: a few commits
of a small case directory with a byte-sensitive input, one refresh, one
rename of the case path and one move of the harness. Drive
`native-guidance-check.sh --recover` with a stub `codex` on `PATH`. Cases:
each record recovers its own basis and prints itself unchanged; the earlier
path is found by hashes after the rename; a repeated dependency recovers and
a conflicting one does not; an edited record fails as edited; a record whose
input no commit holds is not recovered. The Git observer stays in shell.

Proof: the recovery cases beside `native-comparison-refresh.sh`, still green.

Accepted proof: seven actual public recover calls in private small Git
histories, proving each original/refreshed basis, exact byte-preserved
printed and retained records, earlier path by hashes after rename/harness
move, repeat/conflict dependencies, edited record and absent hash. Stub
codex version/no-launch tripwire. Mixed binary input plus eight real tiny
commits through existing repository MakeMe; keeping the record separately
from the rename disambiguates Git history. The unchanged refresh shell,
authored lint and scoped typecheck all pass. Old shell 19.6 s and direct
file 3.9 s in same run, not a retirement saving yet; median 502.879 ms,
p95/max 561.443 ms (7 >100 ms, none >=1 s; actual private Git history and
recovery), startup 59.588 ms. Independent refactor already clean, no new
proof needed. Full report slice6-return.md and run record in checkout Git
evidence. Slice 7 owns matched comparison and fault map prior to retirement.


### 7. Judge recovery and rerun limits by a checked operation

Type: Behavior
Status: done

Move `native_comparison_recovery_judge` and `_rerun` behind a checked
operation with the same lines. Cases: the three rejected observations of the
current counterexample rows; a missing payload makes a rerun unavailable; a
moved label and a changed host make it not as recorded. Add one case that
`native_comparison_basis_commit` refuses an uncommitted case input and an
uncommitted imported builder on the tiny repository. Then remove
`native-comparison-refresh.sh`.

Proof: the judge cases, the fault pairings, and the timing figures.

Accepted proof: checked recovery judge/rerun, 19 direct and tiny-history
cases, including all three rejected rows, missing payload, moved/deleted
label and host drift, real dirty case and transitive imported builder
preflight, actual distinct allocation, refreshed hashes/reason and immutable
first record. All 15 original scenario groups plus builder refusal have
surviving owners; 20 distinct scratch faults caught named assertions before
retirement. Four deliberate input/result type failures, current baseline
misses, supplier-watch, retained baseline judgement, replay guard, scoped
typecheck and existing one E2E 10.5 s (zero added launches) green. Refactor
shares checked first-word/full-value parser with pair verdict and adds
runtime input to pair basis; nine focused files and typecheck green.

Same runner/default four slots comparable low-load original 21.3 s file /
21.747 s wall; final replacement 6.9/6.4 s file sum / 6.564/5.736 s wall,
67.6%/70.0% file sum reduction. Original shared fixture 3.653 s setup and
0.139 s cleanup, replacement none. Original 15 scenario groups, replacement
19 cases, median 504.985 ms, p95/max 774.750 ms, 12 >100 ms for real tiny Git
history, CLI or declaration/retention, none >=1 s. Separate startup
~0.177 s across three files. Detailed fault map, exact timings, outliers
and commands in slice7-return.md (FINAL timing appendix),
slice7-refactor-return.md and run records in checkout Git evidence.

CI run 47540962683 attempt 1 (aa1c7589c) failed clean-basis preconditions
on Ubuntu. Linux reproduction of exact test and diagnostic stderr showed
ENXIO reopening /dev/stdout on Node subprocess capture. Use private fixture
declaration file then cat, preserve all assertions and retained allocation.
All 12 basis/recovery Linux tests and macOS focused authored-lint + runner
+ Distribution typecheck pass. Only subject spec changes, no refactor
candidate after inspection. Evidence repair7-return.md and exact CI/red/green
logs in checkout Git evidence. Other jobs observed separately.



### 8. Check supplier publications from explicit events

Type: Behavior
Status: done

Keep one controlled supplier-watch journey: the nonqualifying event leaves
the consumer holding with its partial work, and the qualifying event wakes it
once, with one integration, one filing and no third turn. Replace each
`wait_for` poll with a read on the clock's notification file. Move the
assessor's rejected rows, the legacy schedule label, the events match and the
archive round trip to cases over that journey's retained evidence. Keep the
malformed-event and rejected-publication controller failures only as far as a
launched controller is needed to show that its model and clock retire. Drop
the fixture copy: slice 7 owns the uncommitted-builder refusal. Keep the
altered-substitute refusal, which starts nothing.

Proof: the retained journey and its cases, the fault pairings, and the timing
figures. Then compare the folder's summed file time on the first comparable
main runs against the 146.8 s baseline and record the result in the
execution-complete record.

Accepted local proof: one real full controlled watch journey (two turns)
with explicit notification FIFO reads, actual nonqualifying/qualifying
remote transitions, held partial work, one integration/filing/no third
turn. Controller optional completion notice after clock reaping, old
regular-file drivers unchanged and verified. Minimal real controller and
supervisor cases prove malformed/rejected and early completion ownership/
retirement; altered substitute refuses without start. Dirty imported builder
owned by slice 7 (unchanged after portability repair). Ten typed direct
cases consume actual retained journey: six rejected assessor rows, legacy
label, equal/changed events and archive roundtrip. All 16 original scenario
groups mapped; ten targeted scratch production faults caught named
assertions before retirement, plus prior imported-builder fault and actual
representative controller/refusal observations. Focused runner repeats,
seven affected owner files, static typecheck and direct ShellCheck green.
Independent refactor consolidated shell-only handshake and case setup,
watch/typecheck green, file time 8.7 s.

Same runner/default four slots AC/load 2–3 original 17.7 s file /
17.917 s wall; compatible predecessor repeat 18.3 / 18.747 s; replacement
8.9/8.1 s file / 9.335/8.515 s wall (49.7%/54.2% reduction vs exact original).
Original four full journeys/eight turns, 16 scenario groups; replacement
one full journey/two turns, minimized controller-only cases, ten direct
cases. Removed shared fixture 2.245 s setup / 0.221 s cleanup, no such
fixture for replacement. Real retained journey 1.1 s prep, 0.3/1.7 s turns,
3.9 s total including retention. Ten direct cases median 99.648 ms,
p95/max 114.102 ms, four >100 ms real assessor/replay, none >=1 s;
startup 38.693 ms. No added E2E. Full fault map, timings and observations
in slice8-return.md and slice8-refactor-focused run evidence.

CI run 47542889749 attempt 1 (37627db96) caught native assessor guard:
the actual early-ended workflow asserted a private assessor status. Exact
red reproduced; extracted the actual retained assessment recording
operation from runner, now called on the full real early evidence and
asserting exact persisted fail/reason. No guard weakening, artificial
later facts or extra launches. Guard/watch/incomplete/baseline misses,
scoped typecheck and direct ShellCheck pass; independent refactor clean.
Evidence repair8-return.md and CI/red/green logs. Separate E2E failure in
same run, e2e shard 1/6, reproduced deterministically from exact CI
trace: terminal retained answer settles before React presentation while a
newer omitted overview schedules a duplicate read. Fix transport lifecycle
pending/retryable/settled synchronously; mounted frontend regression red on
the same duplicate ID and green after fix. Eight focused frontend tests,
unchanged failed E2E, Dashboard typecheck and authored lint green. Independent
refactor clean. One diagnosis round 2.9 active minutes, fix 1.2 active minutes;
details in diagnosis-retained-attempt-duplicate.md and checkout Git evidence
repair-e2e-return.md. Complete failed-run inventory accounts for both failures;
prior basis portability run has only the one repaired failure.


Main-run proof: developer authorized retained landing. Exact merged
candidate fc0cf6fefc4ed45d33447e35d6b73cae3dd4f5a4 accepted on origin/main
with landing capture recorded (base f9b682550e268ab735e9f2f60542c7cedc2dfde5);
combined typechecks, authored lint and focused family checks pass. The
first comparable main push [run 47580438528](https://github.com/terryyin/open-dough/actions/runs/47580438528),
attempt 1, has all three Distribution shards successful and complete
test-times artifacts. Same three shard selection, same runner; only the lint
job added Distribution typecheck. The 13 replacement files total 31.3 s
versus the owned 146.8 s baseline (-78.7%, 115.5 s saved). Full folder
29 files sum 113.1 s versus the original 280.8 s (-59.7%; includes
baseline story savings). Breakdown: supplier watch 8.4, recovery 5.9,
retained report 4.8, incomplete 3.8, turn evidence 2.0, basis commit 1.9,
archive 1.7, archive entry 0.9, owned proof 0.6, observe 0.4, recovery judge
0.3, verdict report 0.3, verdict 0.3 seconds. Nested cases included in
supplier-watch file time. Branch evidence below is an independent comparable
sample, not main. Skill-required exact main measurement is satisfied;
no extra session or workflow launched for timing. Artifacts retained
in checkout Git evidence main-47580438528-times.

Preliminary hosted evidence (not main): successful exact push attempt 1,
[run 47544642687](https://github.com/terryyin/open-dough/actions/runs/47544642687)
at 476d13209923cf51852de15f5f0fcfd7e9507834. All three test-times artifacts
(sum elapsed seconds per scheduled file; same three Distribution shard
selection, no CI layout change) show 118.8 s across 29 folder files vs
280.8 s original (-57.7%, also includes baseline story). This story's 13
replacement files sum 29.2 s vs the owned 146.8 s (-80.1%). Excludes retained
baseline-misses and baseline acquisition/applicability/judgement/usage cases
and other unchanged folder files. The nested supplier-watch cases are included
in the one shell file's 10.6 s. Exact artifacts retained in checkout Git
evidence branch-47544642687-times. No claim of main timing or closure.


## Proof map

| Promise | Owning slice and observation |
| --- | --- |
| A completed failing session stays replayable after raw cleanup | Slice 5, export then reassess with the raw evidence deleted. |
| Unsupported or interrupted evidence gives no archive and no complete verdict | Slice 5 refuses export. Slices 1 and 3 give `incomplete` from the truncated arm. |
| Unknown settings are not comparable | Slices 1–3, the arm without a session record. |
| Preserved and regressed outcomes, effort never a gain on regression | Slices 1 and 2. |
| Recovery finds the earlier case after a rename and rejects a tampered record | Slice 6 through the maintainer entry; slice 7 judges. |
| A nonqualifying publication leaves the consumer waiting; the qualifying one wakes it once | Slice 8's controlled journey. |
| Session wiring | The baseline story's Distribution E2E and the existing launch-command E2E; slice 4 keeps the no-resubmit launch. |
| Feedback time | Each retiring slice's timing figures; slice 8's hosted comparison. |

## Current decisions

- Follow [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  tests call the production operations, and the only support added is the
  retained-attempt data builder. Apply
  [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md) before
  authoring it, as AGENTS.md requires.
- Port decisions, not Git reading. The pair judge, its report, arm
  observation and the recovery judge move behind checked operations. The Git
  basis observer and the supplier-watch controller stay in shell and run on
  tiny inputs.
- Shell entry points keep their names, globals and printed lines, so kept
  comparison records remain recoverable and the maintainer entry is unchanged.
- Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
  Run `npm run --silent format` before committing. Run long local macOS
  checks on AC power under `caffeinate -s -i`, as AGENTS.md requires. No
  slice changes a fixture that distributed consumers load, so hosted CI
  supplies the complete-suite proof.

## Concern evidence

Slice-plan refinement was not needed: each slice owns one decision family or
one retirement, and the plan holds eight slices. No slice-specific concern
remains. The last premise row is bounded by the recorded dependency and is
reviewed against trunk at Take.

## Execution context

Story Branch Mode; owned checkout
`/Users/terryyin/git/open-dough/.worktrees/verify-native-guidance-outcomes-from-retained-se`;
branch `codex/verify-native-guidance-outcomes-from-retained-se`, publisher
`dashboard-territory.local-open-dough`, agent Shunka-chan; origin/main.
Established starting revision `b118a9d8232ee3a53fdb410e58d9d9c081df64c9`;
published Take and starting candidate `8019fb0796d760e4d874bccccbb0e1681a06e8cc`.
Readiness changed since review; baseline dependency `319ea849b` is an ancestor.
Setup: checkout-local `npm ci` and `npm run --silent typecheck:distribution`
passed. Node 24.21.0; use Homebrew Bash 5 for focused proof. AC power, load
11–13 at dispatch. Claim CI on trunk unobserved by this observer.

CI: GitHub Actions terryyin/open-dough, workflow `ci.yml` (CI), execution
branch target. Coordinator `shunka-983`; observer
`/tmp/dough-ci-501/watch-UpLsW0`, PID 59419, host session 46821, yielded
cell g141:8.

Slice 1 accepted on execution branch: 8bd4bca20dcacdb6b123e097ee48e8d6a607a31a; observer reused.

Slice 2 accepted on execution branch: 02ee072646220d81f15e547690095fab77ff2b6a; observer reused. Slice 1 CI run 47531248592 cancelled by superseding run 47532377668 (cancel-in-progress configured; new queued at 14:46:05Z, old cancelled 14:46:22Z, 10 jobs success, 2 cancelled, no failed steps). Proven supersession, not a failure.

Slice 3 accepted on execution branch: efd87758e88bb0828f33543c5c3428935332f166; observer reused.

CI repair accepted on execution branch: a550544efa322a9bdf6243112215336c32932f50; observer reused, slice 4 changes restored verified.

Slice 4 accepted on execution branch: ae81d35fcc13a6111ae194b223f80f591ec9d8e7; observer reused.

Slice 5 accepted on execution branch: 48183c1ff4fbd48b92ae6b39ff4444d8ce0df31c; observer reused.

Slice 6 accepted on execution branch: d472b5f23123426c122f26ecb0057b488ae6cbcc; observer reused.

Slice 7 accepted on execution branch: aa1c7589c5011563bddbcdeddd9708e10f1a3564; observer reused.

CI portability repair accepted on execution branch: 8cdb0985c288ff4dc8fc294bc4e00d9fee94969a; observer reused, slice 8 changes restored verified.

Slice 8 local progress accepted on execution branch: 37627db963640c98e561e0b6da158809695f5bdd; observer reused.

Supplier-watch guard repair accepted on execution branch: b025b4edbf040b1beb08d2ff0f0ace39a81de2e9; observer reused.

E2E race repair accepted on execution branch: 476d13209923cf51852de15f5f0fcfd7e9507834; exact CI run 47544642687 attempt 1 successful. All implementation/focused proof and owned branch CI settled for this candidate; remaining main-only proof and review/wrap-up await checkpoint.

Retained landing accepted on main: fc0cf6fefc4ed45d33447e35d6b73cae3dd4f5a4; Dashboard landing capture recorded. Default checkout refreshed, worktree retained. Resumed branch observer /tmp/dough-ci-501/watch-PsQiMK, coordinator shunka-983, PID 58774, session 24483, cell g180:23.

## Execution complete

Main CI for the retained landing fc0cf6fefc4ed45d33447e35d6b73cae3dd4f5a4,
run 47580438528 attempt 1, passed all jobs. Main file sum 31.3 s for the
13 replacement checks, down 115.5 s (78.7%) from the 146.8 s owned baseline;
the full folder 113.1 s versus 280.8 s. These are summed file times, not CI
wall time.

Retrospective: the delivered comparison, archive, recovery and supplier
watch boundaries match the original eight-slice plan. The existing
saved-baseline E2E was extended for actual record/identity/basis wiring
without a new launch; independent operation checks and representative
faults preceded the retirements, with the unique stopped-turn and controlled
supplier journeys retained. The checked operation static proof rejects
malformed input/results. Review against ADR 0002 (fast feedback and
maintainable verification), ADR 0005 (native validation, assessment separated
from evidence and substitute limitations), ADR 0010 (measured improvement),
and the direct-production-code and test-boundary North Star topics found
no supported corrective work. The CI repairs in the manifest are separately
attributed, including the pre-existing Dashboard read race caught by this
execution's CI. Process review is selected and deferred into wrap-up to
include configured Intent Coverage.

Product advice: no change; the time reduction supports the existing
SEED-464 family direction. Preserve the remaining redundancy work and the
one-job story's five comparable-main-run readiness/reserve screen; these
results alone do not establish that gate.
