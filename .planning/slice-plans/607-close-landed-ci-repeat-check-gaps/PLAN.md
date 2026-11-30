# Close the landed CI repeat checks' coverage gaps and tidy their support

**Identity:** SEED-324#close-landed-ci-repeat-check-gaps
**Source:** [canonical story](../../seeds/SEED-324-landed-ci-repeat-checks-under-high-load.md#close-landed-ci-repeat-check-gaps)
**Disposition:** unfinished. Terry authorized the early return to the backlog on 2026-11-14.
**Next operation:** Story Branch wrap-up. Slices 3–8 were realigned on
2026-11-27 to typed handlers on plain Node Vitest, as the story's approved
scope extension of 2026-11-19 requires.

The 2026-11-29 execution uses Story Branch Mode on
`codex/close-the-landed-ci-repeat-checks-coverage-gaps-2` in the Dashboard
launch's matching worktree, with `origin/main` as integration target.
Its published Take is `d6dbb4b5744b126d0f0880c2c0450bc6f98c7c72`.
Codex observes the remote story branch through the verified `ci.yml` push
workflow (CI, 351271804). Coordinator `hitomi-seed324-851bd258` rearmed
observer `/tmp/dough-ci-501/watch-7ZKYGI`, PID 92478, session 73910,
cell `g122:4` after the previous observer stopped with zero unread events.

Terry approved continuing with a CI exception for only hosted frontend run
`46215278403`, attempt 1, on `37ff718eb`. The temporary capture was removed
in `fe892c18d`, which passed hosted run `46218890559`. Slice 6's eight draft
paths were restored from CI repair stash `0135eeae1919`. The remaining
acceptance and trunk CI gates still apply. Further [frontend startup
observation](../../seeds/SEED-452-observe-frontend-tester-startup-timeouts.md#observe-frontend-tester-startup-timeouts)
is separate from this execution. See the [diagnosis](diagnosis-frontend-orchestrator.md).

## Early-return handoff

The early return released darren-chan without completing the story. A
future execution starts from the queued item. Do not revive the old watchers
or repeat slices 1–2.

The full pre-return record is recoverable from
`1e7e6f98153870b4ce04fb347d882dc79ece1975:.planning/slice-plans/607-close-landed-ci-repeat-check-gaps/PLAN.md`,
including fault recipes F1–F28, P1–P5 and the partial slice-3 implementation.
It was reconciled with main7a100c396 in merge694219d0b. Historical observer
commands and elapsed-time logs are evidence, not instructions. Use this plan
and [handoff evidence](handoff-evidence.md).

## Goal and key proof

Restore discriminating checks for the lost repeat and comparison coverage and
give each shared test responsibility one owner. Preserve the original receipt
journey and stage facts, plus the delivered phone scroll and queued-progress
checks. The canonical story supplies the examples for the second writer, the
kept zero-duration scope proof and the declared start-origin parent.

The supplier dependency on SEED-332#answer-fake-gh-reads-in-process is
satisfied (accepted at `c5a700892`). The story's dependency block is
authoritative.

## Preserved work and qualified proof

- Delivered on trunk from the partial slice 3: stage-file split, shared
  waitingRequest/aWholePass, adapter prior-state readiness, pending
  server-start ownership and origin-owned standalone collector teardown. The
  realigned slices retire the HTTP and scenario parts of this support. They
  keep the product changes.
- Approved product repair: completion/claim-history reuse scoped to one
  reader. Mutable reads stay live, and abort/error and shallow-history
  semantics are kept. The real-Git
  [history semantics cases](../../../dashboard/backend-tests/intent/published-story-history-semantics.spec.ts)
  already run on Node Vitest and stay as they are.
- Isolated historical proof and the supplier's diagnostics are observations,
  not acceptance of this correction.

## Scope and execution limits

Prove each stage by [calling its typed handler](../../../Distribution/src/skills/dough-post-change-refactor/references/refactor-checks.md#design-production-code-for-testability)
with the state and services that stage uses, in a spec that imports `test`
from `vitest`, following [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md),
the North Star's [plain Vitest and Playwright boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
and the
[backend test README](../../../dashboard/backend-tests/README.md#which-entry-a-case-uses)
describes. Follow the [North Star](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
Add nothing to `dashboard/test-support/` except MakeMe builders. Delete
support that loses its last consumer. A case needs no started server, no
mounted boundary, no fake `gh` binary and no native collector process.
Use the typed `gh` read seam that `createGitHubActions` already accepts and
the shared `githubApi`/`scriptedGithub` fixtures in
`Distribution/tests/skills/dough-execute-plan/github-actions-api-test-fixtures.mjs`.
Hold or count submissions at the typed `repeatGitHubWorkflow` seam. The
project CI adapter cases use typed command operations, following the
`ciAdapterProofReader` example in
[`landed-ci-scope-adapter-identity.spec.ts`](../../../dashboard/backend-tests/intent/landed-ci-scope-adapter-identity.spec.ts).

Production code may be reshaped for testability without changing behavior
(story extension, 2026-11-19). That covers threading typed inputs and
exporting handlers from their adapters. It does not authorize new product
behavior, a cross-request cache, a transport redesign or a weakened bound.

Keep every scenario fact, expected answer and observation of the moved cases:
the request count, the saved intent before submission, accepted/refused/
uncertain kinds, card fields and the ledger evidence. Each fault in the
checkpoint's F1–F28 table moves with its case and must fail its new owner.
A fault whose code is in deleted support goes with that support, and the
slice that deletes the support records this. F1 now fails at the receipt
journey's request expectation instead of a case timeout.

Keep the runner's default timeouts. Use no sleeps, retries, skips,
`test.slow()` or timeout overrides. Apply the selected MakeMe and
page-object conventions. The phone E2E journeys from slices 1–2 and the
other E2E paths in [proof-selection.txt](proof-selection.txt) stay on
Playwright, unchanged except for imports of retired support.

The [repository failure policy](../../../AGENTS.md#failing-and-flaky-tests)
applies to every slice, delegation and repair handoff. Attribution to
earlier commits never exempts a failure. Each attempt is bounded. After a
failure, diagnose it before running again. When a required host window or
human decision is missing, return a precise handoff. Never leave an
open-ended watcher running.

Exclusions:

- `landed-ci-server-lifetime.spec.ts` proves the shared `dashboardServer`
  fixture, not product behavior. It stays on its current runner. Runner
  cutover (SEED-413#retire-legacy-dashboard-backend-runner) owns it along
  with the other test-infrastructure specs. Slice 5 still proves G4 with it.
- Process-held start origins stay in `startOriginPreparation.ts`. That module
  already owns them, and about 45 Node Vitest launch specs reach them only
  through `keepStartedOrigin`. A separate module would grow test support,
  which the North Star forbids. The earlier "process-held origins module"
  slice is dropped for this reason.
- SEED-319#hold-landed-ci-follow-up-observations-under-load stays separate.
  It may retire once these cases leave HTTP.

## Verification

Run local gates on a fully awake Mac on AC power under `caffeinate -s -i`. On
battery, keep the lid open, run under `caffeinate -i` and audit sleep. Put
Homebrew Bash first on PATH. For direct dashboard tests, unset NO_COLOR,
FORCE_COLOR and GIT_ALTERNATE_OBJECT_DIRECTORIES. Run focused backend specs
with `npm run test:dashboard:backend -- <specs>`, which runs Node Vitest files
in place, and E2E specs with `npm run test:e2e -- <specs>`. Before running,
list the current selection, because Playwright silently ignores absent paths.
Accepting a changed case or support change needs three consecutive passes.
E2E runs use two workers.

Before final acceptance, run the surviving family in
[proof-selection.txt](proof-selection.txt) three consecutive times, with
two workers per group. The slice 6 retirement accounts for the removed
collector-lifetime case. The lifetime case for the pending server remains
in the family. Record each group's selected count, result and start/end load.

For each support removal or contract change, run the
[consumer trace](../../../.claude/skills/dough-execute-plan/scripts/consumer-trace.mjs)
against the actual change base, with the retired exports and call forms as
terms. Give every caller a `run`, `reused` or `excluded` disposition.

Run each fault singly as a scratch edit and observe its named failure.
Restore the edit before committing. Ledger serialization stays with
`bash scripts/test.sh Distribution/tests/support/ci-follow-up-ledger.test.mjs`. Lint and
typecheck remain the commit-hook gates.
F13 and F18 went with the settings path retired by SEED-330 at `598738702`,
as recorded in the predecessor plan's C1, C13 and C16 rows.

### Natural-load proof

The story's [load profile](../../seeds/SEED-324-landed-ci-repeat-checks-under-high-load.md#close-landed-ci-repeat-check-gaps)
sets the one-minute start range to 30–50. On 2026-11-30 Terry authorized
the coordinator to generate temporary CPU load for the final acceptance.
Earlier natural-load observations remain recorded as such. Sample the load
immediately before each run and use `dashboard-repeat.sh`'s before/after
report. Start each group only within range. Record the end load and clean up
the owned CPU processes after the run.

The G3 (`intent-ci-follow-up-custom.spec.ts`) and G6
(`intent-project-scope-timing-refresh.spec.ts`) journeys already have a
qualifying observation (see the premise row). Slice 3 rechecks both through
the changed production wiring. If a case fails or exceeds 25 seconds, keep
its evidence and diagnose that journey under the failure policy. Use one
focused `--trace=on` run if needed to isolate the slow operation, and size
any repair from that diagnosis. Slice 8 owns ancestry.

After slice 8, run the first nine entries of
[proof-selection.txt](proof-selection.txt) plus
`e2e/intent/intent-ci-follow-up-custom.spec.ts` on the final candidate.
Run each group once through
`bash scripts/dashboard-repeat.sh 1 <group command> <specs> --workers=2`
using `test:dashboard:backend` and `test:e2e` in sequence. Keep the default
reporter and give each invocation a fresh absolute path outside the runner's
output directory for its proof record
(`OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD` or `OPEN_DOUGH_E2E_PROOF_RECORD`).
Use a separate path for any listing. The final proof requires each group to start at
a one-minute load of 30–50, with its end load recorded. Every selected
case must pass within 25 seconds. Then finish through ordinary
Story Branch wrap-up, confirm the accepted landing receipt, and require
successful hosted CI for the final trunk revision and confirmed observer
shutdown.

All eight slices are published at `1613adeddf817ad53dc2d8629cc449b5fde1a3a0`.
Hosted story-branch run `46267944288` succeeded in all 15 jobs. The exact
final backend listing selected seven cases. The bounded watch from 21:32:12
to 21:42:15 +0800 recorded 99 samples from 2.53 to 8.07. Both natural-load
groups still need to run, backend first, on the same final candidate. Renew
only proof affected by intervening work. Finish story-branch completion and
trunk wrap-up after the natural-load gate.

The requested follow-up watch lasted from 21:52:40 to 22:07:45 +0800.
It listed the same seven backend cases and recorded 176 samples from 1.71 to
3.65. The natural-load proof remains pending. A controlled-load run was
offered for explicit developer decision, keeping the start range and case
budget. No decision was received during the watch.

On 2026-11-30, source freshness at `1170e1e18` found the selected story and
plan unchanged. Trunk reserves SEED-451 for Feedback maintenance through
`SEED-451#ad-hoc-work` and the earlier seed at `9b68ff6f8`. The separately
queued Vitest observation was already published on this story branch with
that seed number. The backlog identity rules require a developer decision
to renumber a published item. The trunk identity check reported SEED-452
available. The 25-minute watch from 06:57:23 to 07:22:24 +0800 recorded
293 samples from 2.53 to 14.11. The backend gate did not start. Terry
approved moving the follow-up to the next available seed. The read from
trunk `84057b981` verified SEED-452 was unallocated. The queued observation
now uses SEED-452 in the same backlog position. The load gate remains pending.

The next 20-minute watch from 07:40:35 to 08:00:36 +0800 sampled 235 loads
from 3.77 to 23.03, with the same seven backend cases listed. The SEED-452
records commit carries the previously published runtime from `1613adedd`.
Run the pending groups on the current published candidate before closure.

The first qualifying backend attempt on `f4d5564f7` started at 30.14
and ended at 32.80. Five of seven cases passed. The real receipt and accepted
request cases reached Vitest's 5-second default before completing. The kept
result is `dashboard/backend-tests/test-results/vitest-2026-11-30T00-05-41.429Z-56125/vitest.json`.
Hypothesis: these two cases accumulate enough serialized real Git commands
in fixture setup and published-history reads to use up the case budget.
Run the two failed cases once with native Git Trace2 and their default
timeouts. Inspect the elapsed commands and stop after the first result.
This diagnostic cannot qualify as final acceptance.

The isolated Trace2 diagnostic passed 2/2 at 28.36 → 29.05 in 2.074 s and
1.744 s. Native Git recorded 168 command invocations including children and
runner setup. Its slowest single command took 0.200 s. That run did not
reproduce the deadline. The next experiment uses the original seven-case
group and two workers, with stage markers in only the two timed-out cases.
Compare template setup, durable receipt, collection and retained-history
reads once in the natural 30–50 window. Restore both specs after the attempt.
The 08:09:56–08:19:57 +0800 wait saw 118 samples from 4.02 to 11.23.
Run the marked seven-case group once in the current quiet window to measure
each phase without extra contention. This can rank repair candidates. The
failed qualifying run remains the acceptance baseline.

The marked seven-case group passed at 9.22 → 9.45, with both specs restored
afterward. The cold repository setup took 0.917 s of the receipt case's
2.039 s and 0.664 s of the accepted request case's 1.197 s. The receipt
recorded at 1.191 s and the accepted case reached its first collection at
0.736 s. This supports a narrow repair experiment on the already delivered
slice 5 boundary. The existing `prepareRepository` builds the same immutable
template before test cases, and `materializeRepository` still gives each case
its private origin, working tree, home and cleanup. Reuse that split for
the two failed cases and the first eligible-receipt case that shared the
kept-completion template and passed the qualifying run in 4.942 s.

Measure the exact seven-case group in three consecutive ordinary runs and
capture one instrumented cold-versus-warm case timing comparison. Keep all
receipt, ledger, card and history assertions, the default hook and case
timeouts, and the existing acceptance selection and load bounds. Deliver
this as a repair to slice 5, then prove the final natural-load gate on the
published result. The observed quiet timings rank the repair candidate;
success at natural load remains required.

The repair prepares the same immutable Git descriptions before cases in the
three affected spec files. Their setup still takes private mutable copies.
All seven selected cases passed three consecutive two-worker runs at
8.19 → 8.25, 8.25 → 8.25 and 8.25 → 8.55. The slowest cases took 0.504,
0.513 and 0.625 s. The marked comparison at 9.00 → 9.24 saw prepared
fixture milestones at 96 ms and 176 ms, versus cold 917 ms and 664 ms.
The seven cases passed, and the temporary marks were restored. The final
natural-load groups still need to run on the published repair.

The repair was published at `97753977250e16406652b48d47a5dbbf13e10213`.
The full 48-case backend family passed three consecutive two-worker runs
at 6.18 → 10.44, 10.44 → 23.44 and 23.44 → 26.33, with per-run case maxima
of 3.074, 3.730 and 3.748 s. The repair changes backend-only test setup, so
the three browser-family passes from slice 6 still apply. Run the final
seven backend and eight browser cases separately at the specified load.

All 15 jobs in hosted run `46328897395` passed for `977539772`. The 20-minute
watch at 08:29:38–08:49:41 +0800 saw 235 loads from 1.84 to 25.95. The
eight-minute extension at 08:50:00–08:58:03 saw 95 from 4.38 to 16.15.
Neither final group started on the repaired candidate. Resume the backend
group first on `977539772`, then the browser group at its own qualifying
start. The previously approved SEED-452 rekey is published at `f4d5564f7`.

Final acceptance passed on `97753977250e16406652b48d47a5dbbf13e10213`
after Terry approved generating load. The Mac was awake on AC under
`caffeinate -s -i`. The baseline was 3.65. A single bounded batch of 36
`nice -n 5 /usr/bin/yes` workers supplied load across the sequential groups.
Separate listings selected seven backend and eight browser cases. Both used
two test workers and the default reporter and timeouts. Backend passed 7/7
at 30.03 → 34.58 with a 1.566 s slowest case. Browser passed 8/8 at
34.58 → 43.36 with a 16.654 s slowest case. All 36 owned CPU workers were
stopped and verified absent. The two strict proof records are retained in
the owned workflow evidence with prefix `controlled-acceptance-977539772`.

## Outcome review before final acceptance

The outcome review covers `53acc1ced`, `bc4c87a06`,
`37ff718eb`, `2a1b77b50`, `a03e8f4e4` and `1613adedd` against the canonical
correction and ADR 0002. The two capture commits cancel out in runtime and
test files. The earlier phone journeys still own visible scroll and queued
warning behavior. Typed backend checks own the intermediate provider, receipt
and second-writer decisions. The scope comparison uses independently built
expected proof, and the ancestry case reads the bare Git ref. The reviewed
protection and ordinary repeat evidence support retaining the current scope
and queue priorities, including the separate SEED-452 investigation. Only
the final natural-load observations and subsequent closure remain.

The later acceptance repair at `977539772` changes only when test fixture
preparation starts. The cold and warm cases exercise the same real Git
actions and inspect the same receipt, ledger, history and card outputs.
The measured setup improvement and renewed backend proof leave the product
review and queue disposition applicable.

Process review matches the existing ODF-527 finding. This execution waited
five minutes and then ten minutes outside the chosen diagnostic band. A quiet
diagnostic answered the contention hypothesis in eight seconds, while the
developer's separate natural-load acceptance still depends on other work.
The 1,000-line DearDough log is at its ceiling. This occurrence has no evidenced
higher priority that justifies displacing an existing entry. Retain the facts
here for review continuity.

## Decisive premises

| Premise | Consuming operation | Observation | Result |
| --- | --- | --- | --- |
| A real-Git completed-story follow-up runs in Node Vitest through a typed handler | Slices 3–6 call follow-up handlers over real Git | `npm run test:dashboard:backend -- dashboard/backend-tests/intent/landed-ci-follow-up-reading.spec.ts` at `f2405f76b`, 2026-11-27, load about 10 | 2/2 passed, 1.2 s and 0.9 s |
| A typed adapter reader substitutes the CI adapter in Node Vitest | Slice 6 | `npm run test:dashboard:backend -- dashboard/backend-tests/intent/landed-ci-scope-adapter-identity.spec.ts` at `f2405f76b`, 2026-11-27 | 1/1 passed, 270 ms |
| Follow-up collection cannot be called with typed state today | Slice 3's contract change | Read at `f2405f76b`: `collectCiFollowUps` reads `projectEnvironment()`, `readFollowUps()`, the checkout's `ciConfiguration` and `configuredRepeatProvider`. `githubRepeatProvider` reaches GitHub through `readGitHubActions`, `exactRepeatRun` and the shared `repeatGitHubWorkflow` request owner, with no seam. The card answer `followUpAnswer` is private behind `answerCiFollowUp`. | Confirmed. Slice 3 narrows these contracts |
| The receipt stage is reachable without HTTP | Slice 5 | Read at `f2405f76b`: `deliverLanding` → `pinNewLanding` → `registerFollowUpReceipt`. `landed-ci-scope-proof-completion.spec.ts` already calls `deliverLanding` on Node Vitest | Confirmed |
| A later start-origin revision naming the first revision as parent fails with "Unknown parent" | Slice 8 | Scratch Vitest in the job directory at `f2405f76b`: `prepareStartOrigin` with first revision `first`, `OPEN_DOUGH_START_ORIGIN_PREPARATION` set to it, then `initializeStartOrigin(..., "claude", first → second → third{parents:[first]})` | **False.** The origin's `main` has `third`'s parent equal to `first`'s commit. Slice 8 adds the missing regression check only; no fixture repair |
| The G3 and G6 browser journeys fit the 25-second budget under the accepted profile | Natural-load proof | `7cad0c971`, 2026-11-29, AC, two workers, default reporter and `dashboard-repeat.sh` with no burners. The first run passed from 45.15 to 53.57 and only a selection record was available. A second run with a fresh proof path passed from 47.37 to 63.20. The three case times were 11.346, 16.231 and 21.649 seconds | **Qualifies under the revised profile.** Both started in range. The run's own load raised the end load |
| G3 and G6 under the revised profile (start 30–50) | Natural-load proof; slice 3 wiring recheck | `daff2da99`, 2026-11-29 08:56 +0800, AC under `caffeinate -s -i`, `bash scripts/dashboard-repeat.sh 1 test:e2e e2e/intent/intent-ci-follow-up-custom.spec.ts e2e/intent/intent-project-scope-timing-refresh.spec.ts --workers=2` with a fresh `OPEN_DOUGH_E2E_PROOF_RECORD`, no burners | **Confirmed.** 3/3 passed in 3.527, 5.358 and 5.041 s. Load was 30.90 at the start and 26.41 at the end |
| Natural one-minute load of 30–50 occurs when a group run starts | Final acceptance | `uptime` on 2026-11-29 read 45.15 and 47.37 at two run starts and 30.90–32.99 from 08:56 +0800. Earlier executions recorded 30.89–38.90 and 8.6–10.7 | **Confirmed recurring.** Final acceptance waits for such a start, as the profile describes |

## Cumulative design

One rule applies to every stage: collection's follow-up pass is a typed
handler over the ledger file, kept history, a completion check and a repeat
provider, and each provider reaches its CI service through a typed seam.
Slice 3 establishes this. Slices 4–6 add cases on the same contract without
new recognizers. The receipt stage enters through the existing typed
`deliverLanding`. Cards are read through one exported typed card handler.
The kept proof (slice 7) and ancestry (slice 8) cases use contracts that
already exist.

## Ordered slices

### 1. The Intent phone reading checks its whole comparison for sideways scroll
Type: Behavior
Status: done
Proof: Keep `expectNoSidewaysScrollIn(page, comparison)` beyond the three part
checks. Renew proof if affected shared UI changes.
Accepted: [Phone comparison](../../../e2e/intent/intent-ci-follow-up.spec.ts)
passed three times at two workers, published as
`1c04004870edef23d1628a70a06e79e83fee2db7`. F26/P3 made the published-landing
line scroll inside itself. The three part checks passed and the whole-comparison
assertion caught the overflow.

### 2. A queued repeat reads "CI rerun in progress" on a phone
Type: Behavior
Status: done
Proof: Keep the finished-warning observation in the same phone journey. The
accepted-request case retains `in_progress` and its F16 owner.
Accepted: [Queued-repeat phone journey](../../../e2e/intent/recently-done-ci-automatic-repeat.spec.ts)
passed three times at two workers, published as
`7348487b92dd963babcf946e3dc163ae0f3e2d0a`. It read queued progress and then
the warning for the 106-second finished repeat. F27/P4 failed at "progress saved".

### 3. Kept-receipt and saved-request stages are checked by calling typed collection
Type: Structure
Status: done
Proof: The converted cases pass three times. F2, F8, F9, F4 and F16 each fail
their case. The consumer trace covers `collectCiFollowUps`,
`githubRepeatProvider`, `configuredRepeatProvider`, `answerCiFollowUp` and the
retired support exports. The E2E journeys in proof-selection.txt that read
cards pass three times at two workers, because they observe the production
adapter wiring. This includes the custom comparison (G3) and timing refresh
(G6), with the qualifying observation from [natural-load proof](#natural-load-proof).
Final acceptance rechecks both on the completed candidate.

Weakness removed: the stage cases start a boundary server, a fake `gh`
binary and HTTP card reads to reach logic one process can call. Under load
30–50 this caused the G1–G6 failures.

Change:

- `collectCiFollowUps` takes typed input: source, kept history, ledger home,
  the configured and retained provider resolvers, a completion check and the
  signal. Its caller in `landedCiCollection.ts` resolves the environment,
  checkout configuration, `landingCompletesStory` and the providers.
- `githubRepeatProvider` takes typed GitHub reads and repeat submission.
  Thread the read seam through the existing exact-run and attempt reads in
  preparation and observation. Production passes `readGitHubActions` and
  `repeatGitHubWorkflow`.
- Export the card answer as a typed handler over source and ledger.
  `answerCiFollowUp` keeps request admission.
- Convert `landed-ci-repeat-eligible-receipt` (refused, uncertain),
  `landed-ci-repeat-accepted-request` and `landed-ci-repeat-verdict` in place
  to Node Vitest. Arrange kept state with a private ledger home and MakeMe
  ledger and history entries, script reads through `githubApi`, observe
  submissions at the typed repeat function and read cards through the typed
  handler.
- Delete the support these specs alone used.

Observed at the published Take `d6dbb4b57` with the slice 3 edits applied:

- Node Vitest listed all five original stage cases and passed them three
  consecutive times after reusing the configured-project fixture. Loads were
  19.40 to 19.05, 19.05 to 19.05, and 19.05 to 18.09. The slowest case took
  1.363 seconds. The durable ledger suite also passed all eight cases,
  including the two independent spenders and unreadable-ledger preservation.
  After applying lint fixes to the matchers and the proof substitute, all five
  passed three more times at start loads of 43.90, 42.47, and 42.26. The
  slowest case took 1.925 seconds.
- F2, F4, F8, F9 and F16 failed their named owners. F3, F5, F6b, F7, F10,
  F11 and F17 also failed their migrated owners. Each fault ran alone and
  was restored. The independent refactor retained equivalent Git, ledger,
  provider and assertion inputs for the affected cases.
- The eight card-reading browser cases passed three consecutive times at
  two workers. Loads were 27.49 to 24.99, 24.99 to 23.27, and 23.27 to 23.52.
  The slowest case took 9.361 seconds. The separately traced wall-time
  provenance browser case passed at load 21.49 to 22.73.
- The qualifying custom comparison and timing-refresh run selected all
  three cases with two workers, the default reporter and no load generators.
  It started at 36.82 and ended at 61.27. The case times were 15.636, 18.042
  and 18.770 seconds. See `slice3-natural-list.json`, `slice3-natural.json`
  and `slice3-natural.log.run.json` in the checkout's Git evidence directory.
- The direct consumer selection listed 43 cases across the follow-up reading,
  receipt, admission, reconciliation, adapter and retained lifetime specs.
  It passed three times at two workers, at loads 17.11 to 18.24, 18.24 to
  19.66, and 19.66 to 24.10. The slowest case took 6.181 seconds.
- The checkout's Git evidence directory holds the consumer trace against
  `d6dbb4b57`, the implementation and independent refactor returns, and the
  listing, run, result and scratch-fault records with the `slice3-` prefix.

Next Behavior enabled: slice 4's race case.

### 4. A dashboard sends no rerun request for a landing another dashboard spent during its preparation
Type: Behavior
Status: done
Proof: The new eligible-receipt case passes three times. F12 and F25 each fail
it on rerun requests. The ledger test "two independent processes serialize
spend" stays green.

Behavior: run 71's kept eligible receipt has passed the ledger pre-check, and
its first GitHub preparation read is held at the `gh` seam. Another writer
then saves an accepted request through the real ledger lock. When the read
is released and collection finishes, no rerun is sent, and the other
writer's accepted reference and submission are preserved.

Observed on `53acc1ced` with the race case and final MakeMe continuation
applied. All three Node cases passed three consecutive times, at start loads
49.56, 48.31 and 46.05. The race took 0.180, 0.284 and 0.251 seconds. F12 and
F25 each sent run 71 when the expectation required zero requests. Both scratch
edits were restored. The first F12 probe hit the default timeout during a
load spike to 105.49 and had no assertion result. The bounded probe at 38.92
observed the intended assertion. All eight ledger checks passed, including
the two independent spenders. The checkout's Git evidence directory retains
the `slice4-` listings, run records, scratch failures and consumer trace.

### 5. Receipt, admission and reconciliation stages are checked by calling typed handlers
Type: Structure
Status: done
Proof: The converted cases pass three times. F1, F14 and F15 fail the receipt
journey, and the admission and reconciliation faults fail their cases. The
consumer trace covers the retired GitHub scenario support. G2 and G4 are
proved as their entries require. `landed-ci-server-lifetime` passes three
times.

Change:

- Convert `landed-ci-automatic-repeat` to deliver the 105-second Done
  receipt through `deliverLanding` with real Git and five kept measured
  priors, then call typed collection. Observe the intent saved before the
  held submission, one run-71 request, accepted after release, and the card.
- Convert `landed-ci-repeat-admission` (three cases) and
  `landed-ci-repeat-reconciliation` in place on the same contract.
- Delete the provider re-layering and pass polling, including the repeat
  journey's `serve()` call, `saveRepeatRequests`, `waitingRequest` and
  `aWholePass`. The converted cases count submissions at the typed seam.
  Narrow `OtherAnswers` and the run and stage helpers to the inputs still
  used by the phone and settled comparison journeys. Run their affected
  browser cases if the shared support changes.
- The slice 4 consumer inspection found that `ciFollowUpAdapterScenario`
  still calls `prepareRepeatScenario` for published story and prior data,
  and its adapter cases still read HTTP cards. Slice 6 removes their last
  callers. The browser bundles still import `ciFollowUpRepeatRun` and
  `ciFollowUpRepeatStage` from their kept-landing fixture. Preserve the
  run and stage data those E2E journeys need and retire the unused paths.

Observed on `bc4c87a06` with the receipt and compatibility changes applied:

- All 14 Node cases passed three times at start loads 36.26, 35.76 and 34.16
  (slowest 3.129 seconds), and three times after the shared GitHub test data
  was consolidated (slowest 0.781 seconds, starts 4.61, 4.80 and 4.57).
  Cases cover the real Git prepare/push/record and receipt retry, the held
  provider reply, every admission and reconciliation outcome, plus earlier
  stage callers of the shared evidence. Dashboard typecheck passed.
- F1, F14, F15 and F8b and eight admission/reconciliation faults failed the
  intended observations. F1 failed at zero requests. Retained intent after
  abort, missing proof and multiple attempts, the frozen average and the
  original after eviction each discriminated their own fault. F1 and the
  eviction fault were renewed after the independent refactor.
- The 33 retained legacy cases passed three times at loads 6.15 to 9.56,
  9.56 to 16.93, and 16.93 to 10.78. The six retained browser cases passed
  three times at loads 10.78 to 12.76, 12.76 to 12.49, and 12.49 to 12.23.
  Both groups used two workers and default settings.
- The `slice5-` run, trace and fault records are in the checkout's Git
  evidence directory. The independent refactor renewed only the typed
  cases and two faults reached by the shared fixture change.

### 6. Adapter repeat stages are checked by calling typed collection
Type: Structure
Status: done
Proof: The converted cases pass three times. The interruption case observes
retained intent with no resend after abort. The consumer trace covers
`ciFollowUpAdapterScenario`, `ciFollowUpCollectionCommands`,
`ciFollowUpAdapterAssertions` and the collector-lifetime spec. G1 and G5 are
proved as their entries require.

Change:

- `adapterRepeatProvider` takes typed adapter operations (discovery, rebuild
  request and proof read). The configured adapter command supplies them in
  production.
- Convert `landed-ci-adapter-repeat`, `-rejections` and `-comparability` in
  place on the slice-3 contract. Each card is read once through the typed
  handler.
- Delete the native standalone collector support and
  `landed-ci-collector-lifetime.spec.ts` once nothing starts that collector.
  G9's process-lifetime purpose goes with it, and this slice records that.
- Remove `prepareRepeatScenario`, its remaining provider setup and the HTTP
  card reader when the converted adapter cases drop their last calls. Keep
  `keepFollowUpEntries`, `savedRepeatRequest` and the run and stage data
  used by the surviving E2E journeys.

Slice 6 proof:

- Node Vitest listed 31 converted cases and eight GitHub cases that use the
  shared receipt setup. All 39 passed three consecutive two-worker runs at
  start/end loads 3.99 → 8.33, 8.33 → 10.48 and 9.96 → 8.81. The slowest
  case took 3.218 seconds. The five raw rejection cases still invoke the
  bounded native rebuild command. Typecheck and selective ESLint passed.
- Four isolated scratch faults were restored after failing their named
  assertions. Wrong accepted check and omitted original proof entry read a
  recovered card. Saving on interruption read `uncertain` for `intent`.
  F14 read no saved intent before the held rebuild.
- Whole-checkout consumer tracing against `fe892c18d` found no caller of the
  retired scenario, HTTP reader, standalone collector or its lifetime
  fixture. The kept state utilities still serve the browser journeys. The
  independent refactor narrowed unused case-local fixture surface and
  preserved the setup, inputs and observing assertions of the accepted proof.
- The pending server-lifetime case passed three times at 89.40 → 93.83,
  93.83 → 96.51 and 96.51 → 100.59. The retained custom and phone browser
  pair passed twice at 102.30 and 104.20. The third run at 104.51 → 104.33
  reached the default case deadline at the custom comparison's second reload
  (`e2e/test-results/2026-11-29T11-56-30.682Z-18761`). The phone case passed.
  The trace shows 12.926 s in before hooks, 9.233 s of that in worker
  preparation, and both outcomes' cards and first comparison reads returned.
  The final reload left 0.911 s of the case budget for the comparison.
  Hypothesis: extreme host contention consumed the case budget before the
  final read. Run the pair once in a natural 30–50 start window with a trace,
  checking both retained outcomes and their reloads. Stop on a failure or
  an absent window. These runs are slice diagnostics, not final acceptance.
- The bounded wait from 19:58:52 to 20:03:53 +0800 recorded 49 natural
  samples from 81.14 to 94.79. The diagnostic command never started. Slice 6
  stays unpublished at base `fe892c18d`, with its implementation, accepted
  focused proof, and backlog follow-up draft in this worktree. Resume with
  the single traced browser pair above, then settle its diagnosis and the
  retained consumer gate before slice 6 delivery. Slices 7–8 and both final
  proof gates remain pending.
- The developer-requested retry watched from 20:35:54 to 20:45:57 +0800.
  Its 98 natural samples ranged from 68.60 to 90.43, so the traced browser
  pair never started. The saved implementation and published base are
  unchanged.
- On resume the Mac measured 3.04. Use the quiet window to run the same
  two-worker traced browser pair once. The lower load deliberately separates
  extreme contention from a persistent retained-read failure. Stop at the
  first terminal result. This diagnostic does not count toward the final
  30–50 natural-load gate.
- The traced pair passed 2/2 at 2.27 → 2.72. The custom case completed both
  outcome comparisons and both reloads in 3.836 s. The phone case took
  3.375 s. The browser reads the kept ledger through the unchanged
  `answerCiFollowUp` and `completedFollowUps` path. That path does not call
  the adapter operations changed in this slice. The earlier trace and
  quiet comparison isolate the deadline to elapsed host contention before
  the final read. Use the ordinary family runs for consumer proof and the
  separate final gate for the accepted load profile. Test behavior and
  timeout settings stay intact.
- The complete surviving selection passed three consecutive two-worker
  runs per group under AC and `caffeinate -s -i`. Backend 48/48 at
  3.05 → 3.30, 3.30 → 3.60 and 3.60 → 3.33. Browser 8/8 at 3.33 → 3.30,
  3.30 → 3.73 and 3.73 → 3.74. Per-case maxima were 1.654 s backend and
  6.177 s browser. Separate listings confirmed the selected counts. This
  settles the retained consumers and the ordinary family proof for these
  paths, subject to renewal if later changes affect the family. Final
  natural-load acceptance remains pending.
- Hosted run `46267072097` was superseded by slice 7's `46267434148`
  under the workflow's same-branch cancellation rule. The cancelled run
  reported no failed jobs. The final candidate still needs hosted CI.

### 7. The kept scope proof is what collection keeps
Type: Structure
Status: done
Proof: The completion spec passes three times. F28 fails it.
Change: in `landed-ci-scope-proof-completion.spec.ts` on Node Vitest, compare
the complete proof collected for run 63 directly with `keptScopeFileProof` for
the same revision and files, including zero-duration file evidence. Do not
rewrap it.

Slice 7 listed one Node case. It passed three two-worker runs at
8.32 → 8.32, 8.32 → 8.32 and 8.32 → 8.13 (0.646, 0.648 and 0.721 s).
The native summary supplies three files. The stored run 63 proof equals the
independent expectation in both units, including the zero-duration file.
The scoped 300/30 ms read, retry receipt, stable ledger and single archive
request remain asserted. F28 dropped the file unit in the expectation and
failed the direct equality, then the helper was restored byte-for-byte.
The subject spec reuses existing producer and expectation owners, and the
consumer trace found no affected shared behavior or refactor candidate.
Hosted run `46267434148` was superseded by `46267944288` on slice 8 under
the same-branch cancellation rule, with zero failed jobs on the cancelled run.

### 8. A later start-origin revision keeps the first revision as its declared parent
Type: Structure
Status: done
Proof: The new Node Vitest case passes three times. It fails when
`declaredParents` is dropped from `initializeStartOrigin`'s later-revision
commit, as a scratch edit.
Change: call `prepareStartOrigin` and `initializeStartOrigin` with real Git
on the shared-preparation path. Use a description whose later revision names
the first revision as a parent, and assert the origin `main` ancestry. The
fixture already preserves this ancestry (see premise row), so this slice adds
the regression check only. Run the final acceptance after this slice.

Slice 8 listed one Node case. It passed three two-worker runs at
5.07 → 5.14, 5.14 → 5.45 and 5.45 → 5.45 (1.500, 1.056 and 1.385 s).
It prepares only `first`, then applies the full description through the
shared preparation path. Real Git confirms that `second` has `first` as
its parent and bare `main` has exactly `third first`. Dropping
`declaredParents(revision, commits)` failed the bare-origin assertion with
`second` as the actual parent. The fixture source was restored byte-for-byte.
The commit hook required narrowing the two named revisions before passing
them to Git. Both still exist in the scratch fault, which changes only
parentage. The narrowed test passed three runs in 1.032, 1.019 and 1.141 s.
The new test uses existing owners and has no refactor candidate. Slices
7–8 changed only their own tests, so the three ordinary family runs in
slice 6 still apply.

## Story obligations

### G1. Adapter-comparability failures during slice 3 proof
Reported: slice 3 — "The first focused family run, launched at natural load 67.80, has observed adapter-comparability polls timing out with stale accepted/intent explanations instead of the expected mismatch or incomplete-proof verdict. Terminal inventory and causal diagnosis remain outstanding."
Story clause: "The selected checks still pass at natural one-minute load 30–50 within the default timeouts."
Disposition: proved by slice 6: the [typed comparability cases](../../../dashboard/backend-tests/intent/landed-ci-adapter-repeat-comparability.spec.ts) await collection before reading the card and ledger. Ignoring the accepted check or dropping original-entry validation made the corresponding case read a recovered card instead of an unverified card. The three ordinary passes cover the repair. Final natural-load acceptance remains separate.

### G2. Reconciliation submission observation can precede its prerequisites
Reported: slice 3 — "The second renewed family run failed multiple-attempt reconciliation: after receipt ingestion the five-second initial rerun-count poll still read zero, at observed natural load 34.94. That is within the promised range; diagnosis and repair remain owed."
Story clause: "Moving the support owners preserves the existing receipt journey and stage checks."
Disposition: proved by slice 5: [typed reconciliation cases](../../../dashboard/backend-tests/intent/landed-ci-repeat-reconciliation.spec.ts) await the actual pass, observe one submitted run before reading later attempts and discriminate the incorrect exact-attempt verdict. The 14-case runs at start loads 36.26, 35.76 and 34.16 passed.

### G3. Custom comparison reading exceeds its case budget
Reported: slice 3 — "The second renewed family run timed out at 30 seconds while the recovered custom comparison still read Reading retained CI follow-up, after the same case’s slow-outcome navigation. Existing bounds remain unchanged; diagnosis and repair remain owed."
Story clause: "The selected checks still pass at natural one-minute load 30–50 within the default timeouts."
Disposition: proved by slice 3: [qualifying browser run](#3-kept-receipt-and-saved-request-stages-are-checked-by-calling-typed-collection) after the production wiring change, start load 36.82, custom comparison 15.636 seconds. Final acceptance repeats it.

### G4. Teardown can lose a server whose startup is pending
Reported: slice 3 — "The real pending-start regression failed on the old fixture with the late server still running after teardown. The original refusal timeout also reached origin cleanup while a restarted server was still starting, producing ENOTEMPTY."
Story clause: "Each remaining support responsibility has one owner."
Disposition: proved by slice 5: [pending server lifetime case](../../../dashboard/backend-tests/intent/landed-ci-server-lifetime.spec.ts) confirmed the late server exited before fixture teardown finished in all three retained legacy runs. The fixture stays with the runner-cutover story.

### G5. A second fresh card read assumes continued history availability
Reported: slice 3 — "Malformed-JSON rejection first observed its matching card, but a second fresh endpoint read supplied no card. Each read independently resolves published completion history; the first successful read does not establish the second read’s availability."
Story clause: "The selected checks still pass at natural one-minute load 30–50 within the default timeouts."
Disposition: proved by slice 6: the [malformed-JSON rejection case](../../../dashboard/backend-tests/intent/landed-ci-adapter-repeat-rejections.spec.ts) runs the real rebuild command and asserts the card kind, rejection detail and no-resend text from one typed read after collection. All three ordinary passes observed those fields together, including after reader restart. Final natural-load acceptance remains separate.

### G6. Refresh proof exhausts its case budget on unrelated comparison reads
Reported: slice 3 — "The third renewed family run had 54 passes and one refresh-case timeout at 30 seconds, with natural load 30.89 to 38.90. Trace shows an initial CI comparison read taking 9.249 seconds, later revision checking taking 5.83 seconds, and another read drain at the deadline; kept worker preparation is outside that case budget."
Story clause: "The selected checks still pass at natural one-minute load 30–50 within the default timeouts."
Disposition: proved by slice 3: [qualifying browser run](#3-kept-receipt-and-saved-request-stages-are-checked-by-calling-typed-collection) after the production wiring change, start load 36.82, refresh cases 18.042 and 18.770 seconds. Final acceptance repeats them.

### G7. A shallow negative ancestry result can change after deepening
Reported: slice 3 — "A real Git shallow boundary makes ancestry return false/exit 1 before deepening and true after removal. The prototype retained the rejected exit-1 query and incorrectly kept returning false in the same reader; the new regression reproduced this mismatch."
Story clause: "This correction preserves existing product behavior."
Disposition: proved by slice 3: [negative ancestry deepening case](../../../dashboard/backend-tests/intent/published-story-history-semantics.spec.ts) matches real Git before and after deepening on the same reader. The preceding prototype failed and the corrected reader passed the isolated [history proof](history-read-prototype-coordination.md#existing-discriminating-proof-and-limits).

### G8. Successful walks can still describe incomplete shallow history
Reported: slice 3 — "Real Git differentials showed ordered commits, authored commits, merges and profile-path walks change after a shallow boundary is removed, while the prototype reused their incomplete lists for the same full commit IDs. Full object names alone do not establish complete graph knowledge."
Story clause: "This correction preserves existing product behavior."
Disposition: proved by slice 3: [successful graph walks case](../../../dashboard/backend-tests/intent/published-story-history-semantics.spec.ts) matches all four independent Git walks before and after deepening. The isolated [history proof](history-read-prototype-coordination.md#existing-discriminating-proof-and-limits) passed twelve cases plus a final graph-only check.

### G9. A standalone follow-up collector can outlive its test
Reported: slice 3 — "Supplier full proof52807 reached the correct queued-rejection card and ledger after restart, then its final native collectFollowUps call continued past the case deadline. The native collector is started by ciFollowUpAdapterScenario through promisified execFile without fixture ownership; later continuation read adapter-requests.jsonl after origin cleanup. The pending-server-start registry does not own this separate collector child."
Story clause: "Each remaining support responsibility has one owner."
Disposition: proved by slice 6: removal of the standalone test collector, its start and teardown paths, and its lifetime spec. The consumer trace found no remaining caller. The earlier [native lifetime proof](adapter-recovery-coordination.md#g9-native-collector-lifetime-delta-offered) is recoverable with the spec at `37ff718eb`. The separate pending-server-start case still proves G4.

## Execution complete

Product advice: keep existing priorities and the independent SEED-452
Vitest investigation. Finish the supplier visit so the remaining runner
renovation stories can recover the accepted repeat-proof dispositions.
