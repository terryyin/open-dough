# Settle E2E waits before the retry back-off

**Identity:** SEED-478#settle-e2e-waits-before-the-retry-back-off

**Source:** [Settle E2E waits before the retry back-off](../../seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#settle-e2e-waits-before-the-retry-back-off)

## Goal and scope

Developers waiting for the E2E Test group receive the same verdicts sooner:
observe actual startup and runner settlement instead of waiting through
retry back-off, end deliberately held launches at their existing test seam,
and omit unused preview servers. Approximately 35 CI case-seconds is an
opportunity estimate, not an elapsed-time guarantee.

Preserve every journey, its assertions, held/intermediate states, real
browser, installed start, fake native-host and Git boundaries, isolation and
cleanup. Keep default test timeout and existing individual test overrides; no test retries
or sleeps as a remedy. Shorten only the deliberate warning/launch waits in
their own scenarios; keep the visible two-minute warning semantics. No changes
to production behavior, global poll defaults, runner configuration/shards,
page-request waits, first-navigation bundle cost, or the other SEED-478 stories.

All failures and flakes follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Direction and existing solutions

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  reuse `PushHold.whenHeld` (the marker the origin's actual hook writes),
  `nextAcceptedAttemptId` + `settledOutcome` (the owning attempt's change
  answers), and `startAndSettle` in the existing project-launch page object.
  Do not devise another completion helper, add wrapper fixtures or build a
  parallel clock. Existing polling seams can change their cadence without
  adding responsibility. The unused-server cases already own `serverOn` or
  their settings machine and navigate by absolute URL; overriding baseURL
  removes the implicit dependency on the unused dashboard, not another
  fixture around the intended server.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  do not wait for a whole page reload or a later retry once the relevant
  result is available. Keep the real retrying UI assertions of that result;
  never settle a start before asserting the intermediate state under proof.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  keep all tests at their current boundaries. The shared Cursor trust poll has
  a Dashboard Backend consumer too; prove that boundary with Vitest.
- [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  and [ADR 0010 — Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md):
  unchanged behavioral proof and measured feedback improvement, not merely
  shorter code or more frequent polling, decide the experiment.

## Evidence and measure

CI run [48288113013](https://github.com/terryyin/open-dough/actions/runs/48288113013)
attempt 1, successful push at `9976aad27` (2026-12-09). The installed lead
reader refused its summary (distribution-shell paths not relative to entry);
all six retained `e2e-failure-output-<n>` HTML reports were recovered and
their embedded report JSON aggregated, one result per passed case. 784 passed,
one skipped, six shards with the spec selection in
`.github/workflows/ci.yml` and `.github/workflows/browser-test-group.yml`
(`test:e2e`, OPEN_DOUGH_E2E splits, all available cores). No changes in
`e2e/`, `dashboard/` or those two workflows between that revision and
preparation base `2b2c4faec`. The extracted step sums are costs, not
all removable: 1,194 reported poll steps, 50 within 100 ms of 1.85/2.85/3.85 s
(the seed's 67 is a discovery estimate with a different counting boundary).
Use the same extraction after delivery, grouping steps by their source and
consumer, and compare matching cases, not overall suite wall time.

| Lead / owning slice | Retained CI step count and cost |
| --- | --- |
| Held push and exact settlement (1) | six named hold polls 6.63 s; two settlement polls 1.681 + 2.581 s |
| Claude hanging verification (2) | two uncertain-outcome polls 4.487 + 4.270 s, with a 3 s launch deadline each |
| Owner-side warning (3) | slowSince poll 3.375 s; current warning threshold 3 s |
| Unused server (4) | four launch cases plus the no-project settings case: 5 unused dashboard setups, 3.815 s setup + 0.328 s teardown |
| Scheduled checks (5) | launchedInput launch-call polls 4 / 11.442 s, record polls 4 / 1.080 s; afterFurtherListings 12 / 10.421 s |
| Cursor runner (6) | expectRunnerKeeps 9 / 16.540 s, second-launch record count 3 / 7.622 s, trust cue 2 / 4.840 s; heldCursorExecutions' poll 8 / 0.007 s |
| Quiet row (7, 8) | 59 / 65.956 s total, of which 42 / 49.901 s in the common Cursor session helper's six session specs; many are necessary startup, not overshoot |

Smallest gain worth keeping for each experiment: a demonstrably eliminated
unneeded server start or at least 0.5 s summed case/wait time across the
selected family beyond the repeat spread, with unchanged protection and no
new overhead that eats the saving. Do not claim the full old wait duration as
saved if it moves to settlement. Prefer lower retry-boundary counts and
shorter comparable case sums; report inconclusive gains as such. If after
a slice the remaining realistic savings no longer justify further changes,
record the checkpoint and stop/reassess the strategy under
[dough-test-optimization](../../../.agents/skills/dough-test-optimization/SKILL.md);
no silent broadening to another story.

## Decisive premises and preparation observations

The following result-bearing scratch observations ran in this worktree at
`2b2c4faec`, Node 24.21.0, locked `npm ci`, local macOS, AC power, two
Playwright workers, real project E2E configuration, 2026-12-10. Commands start
with `caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers=2`.
Baseline used `--reporter=json`, then suffix A below without its last spec:
18/18, 43.44 s runner elapsed, load ~5.7. Scratch used `--reporter=json,html`
with the HTML report outside the repository, no production edits. Different
load/reporter/selections make wall-time comparison inconclusive; outcomes
and actual wait/fixture observations settle the consuming seams, not the
eventual measured speedup.

**A:** `launches/responsive-session-recovery-verification.spec.ts launches/responsive-session-recovery.spec.ts launches/responsive-session-reconciliation-kept.spec.ts launches/feedback-maintenance-due-row.spec.ts sessions/session-alerts.spec.ts sessions/cursor-session-recovery.spec.ts launches/agent-launch-ad-hoc-cursor.spec.ts launches/feedback-maintenance-launch.spec.ts`

**B:** `sessions/agent-session-cursor.spec.ts sessions/agent-session-cursor-stop.spec.ts sessions/agent-session-cursor-done.spec.ts sessions/agent-session-cursor-unavailable.spec.ts sessions/cursor-session-recovery-stops.spec.ts sessions/cursor-session-recovery.spec.ts configuration/system-settings-feedback-maintenance-unchanged.spec.ts`

**C:** `launches/agent-launch-ad-hoc-attachments-cursor.spec.ts launches/agent-launch-ad-hoc-cursor-split-screen.spec.ts launches/agent-launch-start-session-isolated.spec.ts terminals/agent-terminal-cursor-launch-page.spec.ts launches/cursor-startup-trust.spec.ts terminals/agent-terminal-cursor-trust-page.spec.ts`

**D:** `launches/responsive-session-reconciliation.spec.ts launches/responsive-session-reconciliation-kept.spec.ts launches/responsive-session-recovery-restart.spec.ts launches/responsive-session-start.spec.ts launches/responsive-session-start-codex.spec.ts launches/responsive-session-recovery.spec.ts`

**E:** `sessions/cursor-session-recovery.spec.ts sessions/cursor-session-recovery-replacement.spec.ts sessions/cursor-session-recovery-restart.spec.ts sessions/cursor-session-scope-noninterference.spec.ts sessions/agent-session-cursor-stop-several.spec.ts sessions/session-alerts-navigation.spec.ts sessions/session-alerts-unavailable.spec.ts`

| Premise | Consuming operation and observation | Result / remainder |
| --- | --- | --- |
| The responsive start can wait for the actual held push, and identify its specific settled attempt even after closing the page. | A, kept reconciliation's second case: capture next acceptance before Start, await whenHeld, close page, release, await settledOutcome for that id; retain unreconciled record, published revision, one session and re-opened page assertions. | Passed at local base; D then applied all six whenHeld replacements and both exact settlement waits, including the held later-trunk transfer. D 12/12 (43.91 s runner); all original protection and reconciliation checks passed. |
| A held Claude launch can become uncertain on the existing controlled wait boundary after the session was actually listed. | A, both verification cases: launchWaitEnd true, await heldClaudePid at 100 ms cadence (fake Claude lists before writing the held pid), endLaunchWait, assert settledOutcome uncertain, then the original Recheck assertions. | Both passed (case durations 5.705/5.678 s unmodified, 2.719/2.115 s scratch). One-shot still has no Take, ordinary start still selects the workspace's session over the decoy. |
| A shorter server warning threshold leaves the real installed start held and progressing. | A, warning scenario with startTimeoutMs 500 (only this describe), unchanged 120 s display clock, slowSince/one announcement/reload, release and exactly one launch assertions. | Passed; 6.125 → 3.893 s case time, not controlled comparison. Keep owner reload; second-server proof uses a non-owner. |
| Explicit absolute navigation needs no fixture dashboard. | A, set baseURL to empty in the two launch specs; all four cases passed and report had zero dashboard fixture steps in them. B, override only no-project Settings describe; both Settings cases passed, dashboard fixture present only in the stream case. | Five redundant servers absent; intended fake GitHub, page network guard, server/report/restart assertions still passed. |
| Faster cadence observes the same real scheduled checks and runner state rather than supplying results in setup. | A, intervals [100] on launchedInput, afterFurtherListings and Cursor recovery polls. All A cases green; the four launch input waits 1.416–1.625 s, alert waits 0.201–0.406 s, real first runner keep 1.720 s. | Same input, twice-more listings and recovered session observations. E further exercised the two-record/last-held waits and notification navigation/unavailable cases: 17/17 (91.06 s runner; concurrent load ~20, no speed conclusion), all nine last-held and three two-record observations reached their predicates. Final comparable measurement required; fast sites need no change. |
| Awaiting the accepted start before the UI quiet assertion keeps actual Cursor reading, stop, done and recover behavior. | A, direct blank/instructed Cursor starts using startAndSettle, unchanged UI quiet and entry assertions, passed. B, pass DashboardServer through openTakenCursorSession/openStoppedCursorEntry to startAndSettle; run every consumer of those helpers. | B 24/24, 44.83 s runner elapsed, 42 quiet-row checks sum 1.670 s, max 92 ms, including held waiting, trust, confirmed/unconfirmed and stopped variants. No lost terminal/read assertions. |
| The other direct launches can follow acceptance without blocking a deliberately held page read; the trust cue remains an actual runner observation. | C, settled direct launches including delayed GET (release before waiting for the captured attempt); 100 ms trust poll in both E2E cases and `npm run --silent test:dashboard:backend -- backend-tests/terminals/agent-terminal-cursor-trust-join.spec.ts`. | C 8/8, 16.34 s runner elapsed, Backend 2/2 (5.72 s runner). Same terminal presentation, attachment/client, isolated workspace and trust prompt assertions; no forced state. |

Scratch A was 19/19 (49.61 s runner elapsed). All five scratch runs used
exact selections above and all disposable source changes were reverted. No scratch
run is accepted delivery proof. All timing retention decisions still need
before/after comparable execution measurements. No host/credential-owned
or paid work is needed.

## Method for every slice

Before editing, identify the case selection and present step/fixture count;
apply the selected [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md)
and [page objects](../../../.agents/skills/dough-page-objects/SKILL.md)
rules to consuming sources (E2E selects both, Backend selects MakeMe).
Reuse the existing page object and fixture ownership; do not add wrappers.
Run the slice's exact selection at two workers, before and after, with a
fresh external `PLAYWRIGHT_HTML_REPORT` directory and
`PLAYWRIGHT_HTML_OPEN=never`. Use `--reporter=html` for matching runs and
extract named steps, fixture start counts, case counts, and case durations
from embedded report data. Record revision, selection, load, runner/worker
mode, cache conditions and run timing; repeat/interleave if spread hides
the effect. Require three consecutive focused passes for changed
asynchronous synchronization, unchanged original assertions and case
count. For any proposed removal of an assertion, a deliberate fault must
make its surviving test fail first; no assertion removal is planned here.
A failed candidate is reverted, its finding retained, not a retry-until-green
or a timeout extension. Run focused importers for any changed signature.
Normal CI remains the broad proof after publication.

Local gate from AGENTS.md: run long macOS checks on fully awake AC power
under `caffeinate -s -i`. Before every delegated focused proof run
`npm run --silent lint -- --authored &&`; that check includes authored type
errors. Use the same cleaned runner environment as the preparation command.
If headroom prevents a comparable check, retain/defer the measurement with
its owner and condition under
[own executable proof](../../../.agents/skills/dough-story-refinement/references/executable-proof.md);
do not treat an overloaded pass as a timing win.

## Ordered slices

### 1. Responsive starts reach their actual hold and settlement

Type: Structure
Status: done

Execution (2026-12-10, `d3fbb41d8`, Node 24.21.0, locked install,
macOS AC, two workers): **tested and reverted; no measurable net gain**.
The exact recipe below passed all 12/12 cases in each of two baselines and
three consecutive candidate runs. The eight named generic poll steps
disappeared, with the same ordered held/intermediate and browser/record
assertions. Cold baseline affected-seven-case sum 46.359 s was confounded by
worker preparation and unchanged control cases; warm interleaved baseline
31.946 s compared with 31.926/31.448/37.109 s for the candidate (whole family
51.688 vs 50.611/50.957/59.959 s, load ~6.5–9.2). Time moved into the
necessary actual hold/settlement and, occasionally, the later transfer
poll. The best warm-case gain 0.498 s was within spread. No source edits
retained and no test failure; don't count any of this estimate as saved.
Evidence is retained in this checkout's Git evidence directory
(`s1-return.md`, five run records, HTML/metrics and reverted patch). The
other measured leads still justify independent experiments: deliberately
held deadlines, five redundant fixtures, and scheduled/runner/quiet-row
waits are distinct from this moved settlement cost. Reassess after each.
Refactor disposition: planning evidence only; no refactor scope.

Replace the six `push.isHeld()` polls in responsive-session-reconciliation,
-reconciliation-kept, -recovery-restart (two), -start, and -start-codex with
`push.whenHeld()` (50 ms marker observation; test's timeout still bounds it).
Scope does not change faster non-responsive phase/second-server waits.
In reconciliation-kept's closing-page case and recovery's failed-read case,
capture the attempt id before the Start action; await that exact
`settledOutcome` after releasing the push instead of polling the first
attempt's kind. Keep intermediate checks and later transfer hold/release
ordering; still assert launched and the kept record, no reconciliation before
the new page, one workspace/launch and recheck behavior. Neither settlement
nor faster observation can stand in for those browser assertions.
Expected gain: 6 hold polls and 2 settlement polls avoided.

Proof: `npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers=2 --reporter=html launches/responsive-session-reconciliation.spec.ts launches/responsive-session-reconciliation-kept.spec.ts launches/responsive-session-recovery-restart.spec.ts launches/responsive-session-start.spec.ts launches/responsive-session-start-codex.spec.ts launches/responsive-session-recovery.spec.ts`

### 2. Hung Claude verification ends at the known launch cue

Type: Structure
Status: done

Execution (2026-12-10, `6fdaa92fb`, same locked Node/macOS AC/two-worker
recipe): **retained**. Two matching baselines and three consecutive
candidate runs each passed 2/2 with authored lint. Both cases keep the
listed-then-hung cue, settle uncertain against the exact accepted attempt
and independently observe original Recheck, workspace/decoy and one-shot
policy/no-Take assertions. Post-dialog-hidden through uncertain elapsed
(including raw controlled-wait and settledOutcome overhead) was
8.040/9.156 s baseline vs 2.665/3.292/2.453 s candidate: conservative
4.748 s summed wait saving beyond observed repeat spread. Whole-case sums
12.728/14.430 vs 9.122/16.183/10.051 s; the second candidate's unrelated
worker and fixture preparation inflated its case cost. Same fixture and
case counts; no guaranteed wall-time gain. Evidence `s2-return.md`, five
run records/HTML/metrics/intervals in checkout Git evidence. No new
responsibility: the two explicit test sequences keep the relevant cue in
the scenario and reuse existing controls and settlement; confined subject
spec, no new helper/representation or refactor candidate. Next independent
warning/deadline and fixture opportunities remain justified.

`responsive-session-recovery-verification.spec.ts`: set `launchWaitEnd: true`
instead of `launchTimeoutMs: 3_000`; capture acceptance, wait for held
Claude pid at 100 ms, call `dashboard.endLaunchWait()`, assert that attempt
settled uncertain, then keep all Recheck and stored-policy/workspace/decoy
assertions. Reuse `claudeVerification.ts`'s pattern without moving
the scenario into that helper. Save both real 3 s deadlines and overshoot,
not the hang itself or its uncertainty semantics. Do not end wait before the
fake lists its launched session.

Proof: `npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers=2 --reporter=html launches/responsive-session-recovery-verification.spec.ts`

### 3. Owner-side slow-start warning uses a short fixture threshold

Type: Structure
Status: done

Execution (2026-12-10, `8a22262de`, locked Node/macOS AC/two workers):
**retained**. Two baselines and three consecutive candidate runs each
passed 2/2 with lint; only warning describe threshold changed 3000→500 ms,
as in the existing analogous case. Actual post-dialog-to-slowSince wait
3.072/3.015 s vs 0.958/0.079/0.451 s; whole subsequent warning journey
through release, real launch and final assertions 5.017/4.402 vs
2.900/3.112/3.150 s. Conservative 1.252 s saving including subsequent
operations, beyond combined repeat spread, no claim of comparable whole-
case savings under fluctuating setup and unchanged control times.
Displayed two minutes, warning once, no recovery/early launch, reload
and one launch with same expected revision/record all unchanged. Evidence
`s3-return.md`, five run records/HTML/metrics/intervals in checkout Git
evidence. One-line subject-spec fixture override using existing convention;
no refactor candidate. The five unused server setups remain direct gain.

In the warning-only describe of `responsive-session-recovery.spec.ts`
use 500 ms rather than 3,000 (as `agent-launch-start-session-recovery`
already does). Retain owner warning once, displayed two minutes, no early
recovery or native launch, owner reload and automatic launch after held
push release. The suggested reload trim is not justified: the second-server
journey observes an independent, non-owning server. Keep it. Expect ~2.5 s
less real deadline waiting before the same controlled warning proof.

Proof: `npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers=2 --reporter=html launches/responsive-session-recovery.spec.ts`

### 4. Feedback maintenance pages start only the server they use

Type: Structure
Status: done

Execution (2026-12-10, `eea419fe0`, locked Node/macOS AC/two workers):
**retained**. Baseline and three consecutive candidate runs each passed
6/6 with authored lint. Per-case HTML shows five unneeded dashboard
setups/teardowns reduced from 5/5 to 0/0 (1.120 s baseline fixture work);
the stream Settings case retains 1/1 on every run, all context/FakeGitHub/
page setup and guard counts unchanged. Absolute intended server navigation,
authorization sequence, restart ports, original due/launch/report/Settings
observations and cleanup unchanged. Whole-case sums 24.987 vs
24.111/30.259/26.965 s under shared-host variation, not a proven net elapsed
gain; deterministic removal meets the independent fixture criterion.
Evidence `s4-return.md`, four records/HTML/per-case fixture metrics in Git
evidence. Existing fixture option only in subject specs, no refactor
candidate; no change to fixture implementation. Continue to scheduled
native/record and listing waits with separate timing decisions.

Override baseURL to empty for the two feedback-maintenance launch specs and
only the no-project describe of
`configuration/system-settings-feedback-maintenance-unchanged.spec.ts`.
All five pages use absolute URLs from their own server; keep the existing
dashboardTest context, FakeGitHub, preview build, cleanup and explicit
restart on the same port. Do not alter setup ordering (one due case must
authorize before the first server check) or move fixture lifetimes.
No extra worker registration/fixture. The Settings stream case still
uses the normal dashboard. Count dashboard fixture steps: five unused
setups/teardowns removed, all intended server arrangements retained.

Proof: `npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers=2 --reporter=html launches/feedback-maintenance-due-row.spec.ts launches/feedback-maintenance-launch.spec.ts configuration/system-settings-feedback-maintenance-unchanged.spec.ts`

### 5. Scheduled machine checks are observed at their cadence

Type: Structure
Status: done

Execution (2026-12-10, `03661a24b`, locked Node/macOS AC/two workers):
**cadence experiments reverted; race repair retained**. Native-call and
listing cadence candidates did not establish a gain beyond spread (launch
4-poll sum 7.428–23.550 baseline/repaired baseline vs 7.003–15.179 s
candidate; listing 12-poll sum 3.740–9.380 vs 3.352–4.714 s).
Initial kept-record sum 0.486 s, too fast to justify the trial. Host load
5.35–19.33 and case/fixture variation prevented a net gain claim.
Eight runs passed 12/12, one candidate failed 11/12: the working notifier
case counted two logged probe invocations before the server consumed
probe completion, so its answer was still Checking. The repaired
subject spec keeps the exact two-probe predicate but polls the actual
available answer, then observes the original sidebar as before. The
fake logs before exit, while the server awaits probe completion; this
is a real independent race, not waived proof. Three final repair-only
runs passed 12/12; both cadence helper files restored, no timing gain
claimed. Evidence `s5-return.md`, nine records/HTML/metrics and failed
trace in checkout Git evidence. Confined subject-spec observation fix,
same existing actual-answer poll as other notifier cases; no separate
refactor candidate. Remaining runner/quiet-row experiments still target
distinct costs (especially 42 quiet-row observations); headroom must
be reconsidered before each run.

CI coordination: run 48575797119 attempt 1 at `03661a24b` hit the
Distribution Node group's 320 s absolute cutoff (unfinished running
and not-started files; no separate assertion failure in that job).
Nao-chan's SEED-464#keep-the-node-group-inside-its-run-deadline owns
this precise repair (hosted proof accepted at `d7a8be025`); trunk
`5588874b0` incorporates its closure and declares 400 s Node, 320 s
Shell. No duplicate deadline edit. At pinned trunk, the settled
SEED-478 review sibling changes only review and recently-done
published-session test files/support; no affected slice behavior.

The maintenance and notification harnesses both check every 100 ms:
`feedbackMaintenanceServer.ts` launchedInput's actual native-launch and
record-count predicates, and `sessionAlerts.ts` afterFurtherListings'
two-more-listings predicate. Use intervals [100] where it shortens the
observed wait, keeping predicates and deadlines. Keep check/notification
counts, no-duplicate-launch and no-extra-notification observations after
the same two listing epochs; real checks still run. Overlap in the feedback
launch spec makes one proof selection economical, but retain only individually
supported polling gains. Neither helper supplies business outcomes itself.

Proof: `npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers=2 --reporter=html launches/feedback-maintenance-due-row.spec.ts launches/feedback-maintenance-launch.spec.ts sessions/session-alerts`

### 6. Cursor runner cues avoid the one-second retry steps

Type: Structure
Status: done

Execution (2026-12-10, `5fcf7961f`, locked Node/macOS AC/two workers):
**all three cadence experiments reverted**. Two baselines and three
consecutive candidate runs each passed 24/24 E2E + 2/2 Backend with
authored lint, same case/85 poll/fixture counts. Target sums seconds:
runner 9 polls baseline 16.535–18.322 vs candidate 18.788–19.166;
records 3 polls 5.565–5.568 vs 5.805–9.701; trust 2 polls 3.734–3.756 vs
3.117–5.964. Controls and fixture timings varied materially with load
10.08–16.76, and the restored warm baseline remained faster than the
candidate family; no gain beyond repeat spread for any target.
No assertion, deadline or file change retained, no test failures.
Evidence `s6-return.md`, five run records/HTML/metrics and reverted
patch in Git evidence. Planning-only refactor disposition. The next
quiet-row family has a distinct actual-acceptance seam and 42 old
observations; still worth testing, without counting this slice's
estimate towards savings. Trunk Node deadline supplier was merged
cleanly at `5fcf7961f` from `5588874b0`; incoming review sibling and
CI changes do not invalidate earlier focused proof. The previous
branch run at `24a631cc3` was cancelled when this merge published.

In `support/cursorSessionRecovery.ts`, target expectRunnerKeeps and
launchSecondHeldSession's record count: same last-held session key and
two-record observation with 100 ms retries, same poll timeouts. In
`keptCursorTurn.ts` target heldOnWorkspaceTrust's actual runner listing.
No blanket increase: CI's attach pid, zero sessions, new attach count and
heldCursorExecutions' already-answered last-held poll are fast; leave them,
as well as backend terminal admit and non-occurrence windows. Keep pending
input/attach/kept-record ordering, actual runner end/replacement and scope
assertions. Shared trust helper also has Backend consumer. Compare poll and
case times under matched load; expensive runner query frequency must not
increase total cost or flakiness.

Proof: `npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers=2 --reporter=html sessions/cursor-session-recovery sessions/cursor-session-scope sessions/cursor-runner-replacement sessions/cursor-runner-helper-survival sessions/agent-session-cursor-stop-several sessions/agent-session-cursor-unavailable launches/cursor-startup-trust.spec.ts terminals/agent-terminal-cursor-trust-page.spec.ts && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- backend-tests/terminals/agent-terminal-cursor-trust-join.spec.ts`

### 7. A session-reading journey starts after the accepted start settles

Type: Structure
Status: done

Execution (2026-12-10/11, `261d986fc`, locked Node/macOS AC/two workers):
**candidate reverted**. Exact six-spec selection 22 cases (preparation
B's 24 included two Settings cases); both baselines and three consecutive
candidate runs passed 22/22 with lint, all 42 quiet checks and original
entry/terminal/held/stop/done observations. Quiet-check sum dropped
43.520–44.117 to 2.844–3.755 s, but measured Start click through first
quiet including raw settlement grew 45.409–46.287 to 50.271–74.856 s,
Start through terminal 56.160–58.162 to 67.735–98.826 s and affected
21-case sums 102.984–110.776 to 121.922–175.079 s. Load 10.92–14.83
and fixture/control spread prevent attributing slower times solely
to candidate, but no gain demonstrated; wait moved, not saved.
All eight candidate files restored; no failing checks. Evidence
`s7-return.md`, five records/HTML/metrics/patch in Git evidence.
Plan-only refactor disposition. Slice 8 remains one bounded, smaller
independent family of direct launch and delayed-read variants, where
the actual click→read path differs from the shared session reader.
Its 17 other quiet checks are a lead, not an expected saving; this
last experiment must compare full elapsed intervals/case sums and
revert without extra trials if this moved-cost finding repeats.

`support/cursorSessionReading.ts` openTakenCursorSession already opens and
reads the started session. Pass the fixture DashboardServer (not a new server)
into it, and thread it through openStoppedCursorEntry in cursorSessionRecovery
instead of passing only home. Use `startAndSettle` before `startedSession`
and the terminal join; keep the quiet-row, entry and terminal UI assertions.
Update each caller: agent-session-cursor, -stop, -done, -unavailable and
cursor-session-recovery, -recovery-stops. Keep the held waiting/trust/working
screen setups, no new forced outcome. This is one page-object action;
no global change to startedSession, no new helper or fixture.
42 existing quiet-row checks in these six files; compare whole case time,
including settlement. Verify all importers and typecheck for changed signature.

Proof: `npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers=2 --reporter=html sessions/agent-session-cursor.spec.ts sessions/agent-session-cursor-stop.spec.ts sessions/agent-session-cursor-done.spec.ts sessions/agent-session-cursor-unavailable.spec.ts sessions/cursor-session-recovery.spec.ts sessions/cursor-session-recovery-stops.spec.ts`

### 8. Direct Start session journeys read the actual completed start

Type: Structure
Status: done

Execution (2026-12-11, `780738d8b`, locked Node/macOS AC/two workers):
**candidate reverted**, last bounded experiment. Baseline and three
consecutive candidate runs passed 9/9 with lint, eight quiet observations
and all original cases/held-read release ordering/terminal/record
assertions. Quiet sums fell 19.677 to 0.924–1.349 s but raw gap after
click grew 0.173 to 14.768–26.836 s. Seven affected-case sums 37.889
vs 48.957/35.875/56.300 s; best 2.014 s within 20.425 s repeat spread.
Click through terminal (three cases) 7.088 vs 10.000/11.916/8.093 s.
No independent saving established; no extra trials after moved-wait
result. All source changes restored and original selection intact.
Evidence `s8-return.md`, four records/HTML/metrics/reverted patch in
Git evidence. Planning-only refactor disposition. No remaining trial
in this story; total local retained conservative wait reduction
4.748 + 1.252 s in the two deadline/fixture scenarios and deterministic
elimination of five redundant server lifecycles (not 35 s claimed
as elapsed). Notifier race repair is not a speedup.

Use startAndSettle before startedSession in the real completed starts of
agent-launch-ad-hoc-cursor, -attachments-cursor, -cursor-split-screen,
agent-launch-start-session-isolated, and the first instructed case of
terminals/agent-terminal-cursor-launch-page. In the terminal case delaying
initial GET, capture acceptance before Start, keep dialog hidden and
held-read assertion, release GET before awaiting that accepted attempt's
settledOutcome, then assert the same terminal. The image-terminal case,
held startup reopen/close and failure/uncertain/progress cases are not
converted; those actions intentionally observe intermediate state.
Keep all UI quiet assertions and exact host, instruction, attachment,
worktree and visible terminal semantics. Measure full case time, not just
the moved quiet-row wait.

Proof: `npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers=2 --reporter=html launches/agent-launch-ad-hoc-cursor.spec.ts launches/agent-launch-ad-hoc-attachments-cursor.spec.ts launches/agent-launch-ad-hoc-cursor-split-screen.spec.ts launches/agent-launch-start-session-isolated.spec.ts terminals/agent-terminal-cursor-launch-page.spec.ts`

## Planning review

One rule throughout: observe the actual prerequisite, at the smallest
existing seam that owns it, then independently observe the browser result.
Separate the hook/attempt, native hang, server warning, fixture startup,
scheduled check, runner, shared page action, and direct page action proof
loops. Each slice is bounded to one responsibility and 15 active minutes;
commands run through the slice clock do not count. No file expected to change
exceeds 250 lines at the planning base; retain that check during refactoring.
No new structural boundary or framework; shared support edits change only
existing observations/page actions, with narrower or removed waits.
Refinement was not needed: eight bounded independently measured slices with
one existing seam per responsibility and all story examples mapped. No
remaining slice-specific concern identified.

## Delivered outcome review

Original ready contract at `d3fbb41d8`; attributable branch increments
`6fdaa92fb` (1), `8a22262de` (2), `eea419fe0` (3),
`03661a24b` (4), `24a631cc3` (5), `261d986fc` (6),
`780738d8b` (7), `991933d16` (8). Merge `5fcf7961f` incorporates
the independently owned Node deadline/review sibling changes at
`5588874b0`; do not attribute its upstream product changes to this
story. Final reviewed story diff against that trunk parent is six
spec files, no production/support changes or case removals.

Hosted comparison: [baseline run 48288113013](https://github.com/terryyin/open-dough/actions/runs/48288113013)
at `9976aad27` vs [successful run 48580572059](https://github.com/terryyin/open-dough/actions/runs/48580572059)
at `5fcf7961f`, both attempt 1, retained HTML reports from six shards.
Matching names by file, describe path and title; 784→779 passed cases
suite-wide (independent review sibling reduction), one skipped each,
all 15 focused matched cases passed. Same selected operations:

| Retained family | Before (seconds / count) | After |
| --- | --- | --- |
| Both Claude cases, hidden→uncertain incl. control and settle | 8.758 | 1.845 |
| Both Claude whole-case sum | 19.351 | 13.144 |
| Warning, hidden→slowSince | 3.440 | 0.163 |
| Warning, hidden→body end incl. reload/launch | 7.496 | 5.271 |
| Warning whole case | 10.833 | 9.004 |
| Five unwanted dashboard fixtures | 5 starts + 5 closes / 4.143 | 0 / 0 |
| Same five whole-case sum | 62.203 | 51.551 |
| Unchanged Settings stream fixture | 1 start + 1 close | 1 start + 1 close |

Chosen case sum 18.688 s lower for the eight retained optimization
cases in these two CI snapshots; the targeted controlled-wait/whole
warning interval and omitted fixture work account for 13.281 s observed
difference. This is not a causal wall-clock claim: differing shard
workload and shared runner variation remain. Local repeat comparisons,
including raw moved waits, establish the retention decisions. All
remaining original assertions, exact held/accepted cue, warning display
and owner reload, fake native/Git boundaries, intended preview and
guard/cleanup, and notifier-probe+actual answer/sidebar assertions remain.
No timings counted for reverted experiments or notifier race repair.
Full hosted extraction and per-case results in checkout Git evidence
(`ci-matched-waits.py`, `ci-matched-waits.txt`, both downloaded reports),
recoverable by the linked hosted runs. No implementation finding requiring
a correction; no new wrappers, no production or test-boundary change.
These are real service/installed-start workflows, not isolated service
details added to E2E. Independent redundancy candidates already owned by
SEED-478 siblings are not duplicated. Alignment: Accepted ADR 0002 and
0010, the named North Star topics and no unproved savings or weakening
of protection. Process review selected and deferred to wrap-up pending
the opted-in protection-risk intent check.

## Execution complete

Product advice: no change to the remaining backlog priorities. Directly
eliminating unnecessary setup and deliberate deadlines yielded supported
savings; faster generic retry/settlement waits frequently moved cost
rather than reducing it. Keep the remaining independently motivated
redundancy and watcher stories separate; don't assume their potential
savings from this experiment.

## Closure inputs

Intent Coverage at `c6d2ac2f29e78459229bfd03d0f8593a396d386f`:
Caught, no follow-up. The selected normal-launch Recheck test independently
observed the maintained assertion reject a same-name execution-checkout
decoy when the workspace selection was deliberately faulted, then passed
after restoration. Full verbatim report is carried into the Done record.
Branch receipt: `c6d2ac2f` published; CI skipped its records-only changes,
validated at `5fcf7961f` (run 48580572059 attempt 1), confirmed shutdown.

Deferred process review completed from the actual run evidence and the
Intent Coverage disposition. The 42 local proof commands totalled 2965.31
seconds including authored checks and Backend where selected. The 17
candidate commands in the five reverted timing families totalled 1699.855
seconds; no assertion in a retained timing candidate was weakened. These
costs are observed, not a claim that the stability or comparison runs were
all avoidable: shared-host variation required bounded matched comparisons,
and one run exposed an independent race which was fixed. Future timing
leads should be screened on complete consuming intervals, not apparent
poll-step disappearance, before paying for retention proof. The plan
already required such comparisons and a trial stop, and no new distinct
instruction defect or unsupported process finding is established. No
DearDough edit or new correction; existing candidate records and still
needed North Star directions remain. Product advice unchanged.
