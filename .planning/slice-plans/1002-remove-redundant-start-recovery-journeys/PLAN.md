# Remove redundant start recovery journeys

**Identity:** SEED-478#remove-redundant-start-recovery-journeys

**Source:** [Remove redundant start recovery journeys](../../seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#remove-redundant-start-recovery-journeys)

## Goal and scope

Shorten launches-shard feedback without weakening startup recovery or
feedback-maintenance proof. The seed's original ~30 CI case-second estimate
was exploratory; the supported candidates were estimated at 12.3 s for
one tracked Recheck case and ~7 s for the maintenance launch/read steps
(CI run 48241987106, discovery at `c05622808`). Neither is measured savings.
Keep all unique observations and representative real browser/server/installed
start wiring; no product changes, new support wrappers, shard changes, or
timeout increases. Keep the one-shot policy Recheck, production restart
while an automatic session is open, and the reconciled Take's closing
reload. The latter two lower-confidence hypotheses have independent
lifecycle proof (same reporting port after restart; persisted reconciliation
with no new ancestry request after reload). Other SEED-478 families and
shared waits remain outside this story.

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
throughout. Local gate (AGENTS.md): long macOS checks from a fully awake
machine on AC power under `caffeinate -s -i`; check `pmset -g ps` and
`uptime` first. The focused tests and selectors below cover the changed
test arrangements; no shared product code or fixture is edited, so no
all-groups local gate. Hosted CI still runs the complete groups.

## Architecture and PFE

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  reuse `uncertainLaunch`, `recheckStartup`, the installed Board card
  (its locator follows column moves), `openProjectLaunch`,
  `feedbackMaintenanceDuePage.row`, `expectBorrowedLaunch`, and the
  real typed `startStore("execution", dashboard.home).kept` observer.
  The latter avoids duplicating JSON-store reading for the new receiving
  case. Use existing typed rules `maintenanceDue`, `observedSessions`,
  `dueDecision`, `feedbackMaintenanceState` and
  `FeedbackMaintenanceCheck` for variants already proved there.
  No additional backend or frontend wrapper or responsibility.
- [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads):
  preserve real origin/held-read reconciliation, the confirmed revision
  and the watch-list no-REST-read checks, not a fixture answer substituting
  for the actual refreshed observation.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  keep observable retrying assertions and their action ordering; no
  additional sleeps, widened deadlines, or redundant navigation.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md):
  use the existing Vitest backend and Node domain checks for their typed
  contracts, with real Playwright launch, row, settings and Done wiring.
  No framework migration or mock of the behavior under test.
  [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md):
  evaluate actual equivalent proof and removed cost, not fewer lines alone.

## Evidence and decisive premises

Preparation at `70454239a80dc497d9a413aaa2907ae13df9f91e` on
2026-12-11, local macOS on AC, Node v24.21.0, 16 logical cores/48 GiB,
load ~4.9–7.9 during the observations, locked checkout-local
`npm ci --offline --silent`. All temporary test and product edits were
restored. The original workspace-vs-checkout Recheck fault also has
[prior observed proof](../../done/SEED-478_settle-e2e-waits-before-the-retry-back-off.json)
at `c6d2ac2f29e78459229bfd03d0f8593a396d386f`: actual wrong listed
session selected by Recheck, not merely a fixture assertion. The current
receiving test was observed separately below.

In the table, E2E paths are relative to `e2e/`, BT paths to
`dashboard/`, Node paths to repo root. Commands ran with
`caffeinate -s -i`, FORCE_COLOR and GIT_ALTERNATE_OBJECT_DIRECTORIES
unset, NO_COLOR unset or 1; Node suite commands used Bash 5 on PATH
(`/opt/homebrew/bin` first, after the initial Bash 3 runner refusal).
Authored lint/typechecks passed on both scratch test arrangements before
the faults. These are isolated private homes, real bare origins, synthetic
native host and GitHub responses, not real session launches.

| Premise | Consuming operation and observed result |
| --- | --- |
| Both source and receiving browser routes reach their existing outcomes. | `npm run --silent test:e2e -- --workers=2 --reporter=line launches/agent-launch-claude-verification.spec.ts launches/responsive-session-recovery-verification.spec.ts launches/feedback-maintenance-due-row.spec.ts launches/agent-launch-ad-hoc.spec.ts`: 10 passed (33.8 s runner wall time). |
| Receiving normal Recheck can distinguish the real workspace session and the spent start. | Scratch success case in `agent-launch-claude-verification.spec.ts`: retain `uncertainLaunch`'s real installed Take, read the kept start via typed `startStore`, compare real launch cwd to story-b workspace, add the recent same-name checkout decoy before Recheck, compare full kept start on the one launch, assert no preparation and spent start absent. `npm run --silent test:e2e -- --workers=1 --reporter=line launches/agent-launch-claude-verification.spec.ts --grep 'Recheck records the one session'`: 1 green (6.5 s); accepting either workspace or execution checkout in `dashboard/server/hosts/claude/verification.ts` failed the Recheck recovery-disappearance assertion, with page snapshot explicitly saying it lists **2 sessions** in story-b; independently omit `machine.removeLaunchedStart` in `launchVerification.ts` and the same case failed the spent-start assertion with actual kept record. Restore product: 1 green (6.0 s). The receiving case kept its held-read and published-reconciliation checks. |
| Existing ad hoc real browser route can own the exact manual invocation while keeping ordinary placement and native call proof. | Scratch installed-catalog case of `agent-launch-ad-hoc.spec.ts` uses `/maintain-feedback-cycle` instead of arbitrary Open Dough text, still enters padded text through the real dialog and checks admitted story, native input, terminal and sidebar. Read its real record: ad hoc, exact normalized instruction, no maintenance marker; the real project's row says running. `npm run --silent test:e2e -- --workers=1 --reporter=line launches/agent-launch-ad-hoc.spec.ts --grep 'starting with text'` with `maintenanceDue` no longer recognizing unmarked invocation failed at the row expectation (status absent), after the record and native call checks. Restored product: 1 passed (6.8 s). The other project's generic text variant is unchanged. |
| Server admission and lower-layer classification discriminate manual-vs-automatic and Done release. | `npm run --silent test:dashboard:backend -- --workers=1 backend-tests/launches/feedback-maintenance-due-admission.spec.ts backend-tests/launches/ad-hoc-start-labels.spec.ts`: 11 passed. Remove recognition of manual invocation in `maintenanceDue`: the due-admission spec alone ran four, with two failing at the unexpected review read (201/235), two green; restored all four passed. `npm run test -- Distribution/tests/support/feedback-maintenance-state.test.mjs Distribution/tests/support/feedback-maintenance-sessions.test.mjs Distribution/tests/support/feedback-maintenance-row.test.mjs` exited 0 with restored rules. Same classification fault failed the sessions spec at 143: actual missing manual running entry, expected one with no due. The row spec's manual-running scenario retains the served automatic date's incomplete outcome. |
| Quiet report with unchanged date and the repeated UI text have independent proof, not an assumption about Done. | Same three-file Node command, with `countsAsDone` treating a marked-Done session at the unchanged date as done regardless of check time: the state spec failed at 37 and 91, expected incomplete row but got undefined. Restored command exited 0. Scratch due-row case kept the real report, persisted done, matching published revision and `answeredRow` incomplete response, then advanced the date without manual admission/Done or repeated dashboard/settings reads. The unavailable-after-restart case still renders the exact incomplete row and settings line, and the report-before-next-check case still shows done when the check has not yet reread. |
| Both maintenance candidate trims fit the surviving browser arrangements. | Scratch receiving manual ad hoc plus the due-row trim just described, removing the now-unneeded individual timeout for due-row case 1: `npm run --silent test:e2e -- --workers=2 --reporter=line launches/agent-launch-ad-hoc.spec.ts launches/feedback-maintenance-due-row.spec.ts`: 5 passed in 19.2 s, and again 5 passed in 23.0 s after restoring both domain faults. Original unchanged tests using same command: 5 passed in 21.2 s. These wall times overlap; no measured wall-time gain yet. Removed expensive launch and reads are the cost hypothesis, not a claim of speedup. |

The surviving rule checks have typed inputs rather than expected answers
in setup: `observedSessions` reads actual recorded requests, host
observations and attempts; `feedbackMaintenanceState` reads a dated
review observation and sessions; BT's real `FeedbackMaintenanceCheck`
owns the repeat and state computation with a private persisted store,
recording typed launch admission and supplied review read/native host
observation as external service seams. The actual page's row/Settings
consume the machine sessions answer; the same row/status text functions
serve the incomplete variants, not separate render logic for how the
session ended. BT `admittedLaunchRequest` validates no page automatic
marker. Normal manual Done wiring remains in
`e2e/sessions/agent-launch-ad-hoc-sessions.spec.ts` (terminal Done).
No new test boundary is needed.

## Method and current decisions

- Before changing tests run the installed selection for the exact paths,
  as [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) and
  [page objects](../../../.agents/skills/dough-page-objects/SKILL.md)
  require. Preparation resolved all four E2E specs as MakeMe + page objects,
  the two BT and the three Node specs as MakeMe only. Use existing
  [dashboardPage.ts](../../../dashboard/test-support/dashboardPage.ts)
  entries; no additional inline locator vocabulary. Changed specs remain
  below 250 lines. Remove only orphaned imports or helpers.
- Same selections before/after each slice: `--list --reporter=list` for
  E2E counts (baseline whole selection 10); check stems and changed test
  titles in all callers, scripts, runner groups and CI configs; maintain
  affected selectors and explicit comment links. Candidate count after
  slice 1 is 9; slices 2/3 retain that count and reduce expensive steps.
- Reuse the above discriminating observations only while the actual
  observed arrangement, assertions and production route remain the same.
  Otherwise reapply the relevant scratch fault to the receiving proof
  **before** removing its predecessor, observe the specific wrong result,
  restore product and verify a green control. All faults are temporary,
  only in the execution-owned checkout. If a receiving case cannot
  preserve its source observations at ordinary timeout, or fails to
  distinguish its promise, retain the predecessor; independent slices
  may proceed. Source test evidence does not vanish to meet a count.
- Run focused commands below in workspace root with
  `caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES sh -c '<composed command>'`
  on AC; for Node commands ensure Bash 5 precedes system Bash on PATH.
  For changed arrangements/navigation run three consecutive focused
  control passes, preserving the default timeout (remove the present
  individual due-row timeout only if the shortened case then fits;
  preparation observed it fitting). Keep lint and typecheck prefix for
  any delegated proof exactly as written.
- Smallest worthwhile change is one full redundant real launch/setup
  or objectively repeated expensive page read eliminated without a lost
  promise or new equivalent cost. Compare before/after family timings
  under matching filters, workers, power, load and cache conditions
  (include replacement tests); retain case and launch/read counts and
  recorded runner durations. Reject regressions or nonbeneficial
  reshuffles, not just failing tests. During wrap-up compare available
  landed CI case sums with the seed's run 48241987106; distinguish
  estimates, counts, measured case time and wall time.

## Execution context

Established Dashboard Take: story-branch mode, publisher
`dashboard-territory.local-open-dough`, agent Eimi-chan, checkout
`/Users/terryyin/git/open-dough/.worktrees/remove-redundant-start-recovery-journeys`,
branch `codex/remove-redundant-start-recovery-journeys`, remote `origin`,
trunk `main`, starting revision `7acb3a807657fa3a60804ff008a8253be24e4a1f`.
Accepted Take and branch base `f2cd20674ac5b2a7ee9faa05b0a1defd893bb022`.
Checkout-local `npm ci --offline --silent` and authored lint passed.
No change to the relevant preparation routes between the preparation
revision and Take. Existing replanning authority retained.

CI: GitHub Actions `ci.yml` (CI, ID 351271804), branch
`codex/remove-redundant-start-recovery-journeys`, coordinator
`start-recovery-journeys-24e8e823`, yielded cell `g11:6`, session
`81316`, directory `/tmp/dough-ci-501/watch-BZfZMp`, PID 8334.
The initial trunk Take is unobserved by this branch observer.
Slice 1 accepted branch revision: `c95406f4be7ecf617d0e0f77f7fbeb47e0416680`.
Slice 2 accepted branch revision: `ddd27811ac178469c19d9067be3d5c580d4bc38c`.
Slice 3 accepted branch revision: `eb4106d6b2e5394a768c7ca56f2aeff054f2bf28`.

## Ordered slices

### 1. One tracked Recheck preserves workspace identity and consumes its start

Type: Structure
Status: done

Consolidate the first case of `responsive-session-recovery-verification.spec.ts`
into `agent-launch-claude-verification.spec.ts` case 1. Take the already
returned name/cwd from `uncertainLaunch`; assert actual cwd resolves to
story-b's workspace; read the actual Story B kept start with typed
`startStore("execution", dashboard.home).kept("open-dough", identityB)`.
Require established start before recapturing the listing; add the same-name
recent checkout decoy using `realpathSync(origin.project)`. Recheck once.
Keep one listed session, recovery disappears, the attempt settles with the
original listed session, exactly one kept launch with the full prior
start and no preparation, no kept start left, one native call.
Retain `holdReadsSinceLaunchUntilVerified`, refusal of another accept,
start absence and the published revision/action check; confirm one
session on the Taken card after `showPublished` as well (use existing
Board/card objects). Recheck/Continue protection has its owner in
`uncertainLaunch` and the ambiguous/unreadable case of the same receiving
spec. Keep that case and the no-candidates/one-shot cases unchanged.
Faults: widen the workspace-only predicate in Claude verification to also
recognize execution checkout; separately omit `removeLaunchedStart`.
Observed wrong recovery and actual retained record above. Carry the exact
full-start observation rather than only matching the workspace/published
SHA. Drop just the first source case and now-unused imports/helper
(`keptStart`/one-shot's `onlyKeptLaunch` still have consumers).
One E2E case removed (~12.3 estimated CI case seconds).

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- --workers=2 --reporter=line launches/agent-launch-claude-verification.spec.ts launches/responsive-session-recovery-verification.spec.ts`

Accepted slice 1: both subject specs only. Actual Story B cwd, one
native call, held read, refused accept, recovery disappearance, one card
session before and after published reconciliation, Inspect, settled attempt,
one launch with actual published revision, full kept start equality, no
preparation and no remaining start are explicit receiving observations.
Preparation fault observations match the same receiver/route and assertions;
no relevant product/fixture change since preparation, so reused. The
source's one-shot and the other receiving cases remain. Same four-spec
list selection 10 → 9 (two-spec Recheck family 5 → 4); one entire native
launch and fixture arrangement removed. Searched titles/stems: no external
executable selector changes, updated source comment. Same literal focused
command above under the wrapper: baseline 5 passed (38.6s), candidates
4 passed (18.1s, 11.0s, 11.3s), all exit 0 with authored lint/typechecks.
Host AC/awake, same lock, filters and workers; competing worktrees, load
16.6/13.0/10.2 baseline and 17.2/14.7/11.4, 19.3/16.3/12.3,
16.1/16.4/12.7 candidate starts, changing cache/load prevent causal
wall-time attribution. Savings supported by one full launch removed;
12.3 CI case-seconds remains an estimate. Proof records
`slice1-{baseline,baseline-list,candidate-list,candidate-1,candidate-2,candidate-3}.log.run.json`
and `slice1-report.md` in checkout Git evidence. Refactor disposition:
subject specs only, no new duplication, responsibilities, support seams,
unused imports or size candidate (223/94 lines); no independent pass.
No named supplier/sibling dependency affects this proof.

### 2. The real manual maintenance launch shares the existing ad hoc journey

Type: Structure
Status: done

In the installed-catalog case of `agent-launch-ad-hoc.spec.ts` replace its
Open Dough text with the real maintenance invocation
`/maintain-feedback-cycle` (including the existing whitespace padding in
the draft). Preserve native input/cwd/name, its admitted story identity,
card/terminal access, all membership, Starts, sidebar assertions, and the
Pygardon plain-text different-project case. Read the actual
`expectBorrowedLaunch` result once: request workflow ad hoc and
instruction as typed, no maintenance property. Observe
`feedbackMaintenanceDuePage.row(page)` says running. This receiving real
journey discriminates the removed manual classification (observed above).
Keep the exact typed no-due variant and previous-automatic-outcome rule
via the Node sessions/row checks, and developer Done releasing the due
check via BT due-admission cases 188/217 using real private store and
typed attempts. General Done wire/UI remains in real ad hoc sessions.
Fault `maintenanceDue` ignoring manual invocation; observe the receiver,
BT and Node failures, then restore. Before trimming, ensure the receiving
record observation would fail if the request were given a maintenance
marker (the page's typed admission explicitly refuses such a mark).
Remove only the manual Start/second launch/second admission/mark-Done
segment from due-row case 1 (92–124); the quiet report and confirmed
incomplete response and advancement still run on the actual automatic
record. Its launch count becomes 1 rather than 2. Preserve no REST watch-list
reads and no notifications, and the remaining row/settings checks until
slice 3. Adjust the case title to the observations that remain. This
eliminates one real manual admission/start/Done arrangement rather than
eliminating manual proof. No new E2E case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- --workers=1 backend-tests/launches/feedback-maintenance-due-admission.spec.ts backend-tests/launches/ad-hoc-start-labels.spec.ts && npm run --silent test -- Distribution/tests/support/feedback-maintenance-sessions.test.mjs Distribution/tests/support/feedback-maintenance-row.test.mjs Distribution/tests/support/feedback-maintenance-state.test.mjs && npm run --silent test:e2e -- --workers=2 --reporter=line launches/feedback-maintenance-due-row.spec.ts launches/agent-launch-ad-hoc.spec.ts`

Accepted slice 2: the installed-catalog existing ad hoc journey now
enters padded maintenance text, proves exact native input/name/cwd,
admitted identity, unmarked normalized record and current running row
while preserving placement/terminal/Starts/sidebar; Pygardon unchanged.
Preparation classification fault remains applicable to identical route and
lower rule checks. Before deleting the manual segment, the receiving
case passed (12.3s), temporary valid marker fault in production
`launchRecord` failed exactly at absent maintenance property with
actual `{due:"2026-12-10"}`; original bytes restored and green (14.7s).
The typed backend page admission rejects a marker; real due-check
holds/release on Done and typed sessions/row/state checks preserve
manual no-due, earlier incomplete automatic date and Done distinction.
Existing terminal Done wire proof unchanged. Automatic case preserves
running row/settings, actual quiet report and persisted Done, admitted
revision, incomplete sessions answer and its page reads, new date,
cleared row and Settings next date/last automatic Done, no REST or
notifier calls. One full extra launch/second admission/Done and two
dashboard opens removed; receiver needs no extra launch. All four-spec
count 9 → 9; two revised titles still selected, no external live selectors
affected. Full composed proof above: backend 11 passed, three named
Node files exit 0, E2E 5 passed (24.1s); repeat same E2E family twice
5 passed (31.3s, 30.3s) with lint/typechecks. Before slice family 5
passed (31.5s), same local filters/2 workers/AC/lock, changing load
13.4/13.8/12.4 baseline, 15.3/14.7/13.5, 14.6/14.8/13.7,
16.2/14.9/13.8 candidate starts; timings overlap, no causal speedup claim.
The removed complete expensive operation supports the change.
Retain original individual timeout until slice 3. Proof records
`slice2-{baseline,baseline-list,candidate-list,candidate-1,candidate-2,candidate-3,receiver-before,marker-fault,receiver-restored}.log.run.json`,
`slice2-marker-fault-{trace.zip,error-context.md}`, and `slice2-report.md`
in checkout Git evidence. Refactor disposition: both subject specs only,
no new duplication or support responsibilities, no orphan imports, file
sizes 147/201; no separate pass. No sibling dependency affects proof.

### 3. An unchanged date retains incomplete proof without repeated page reads

Type: Structure
Status: done

In `feedback-maintenance-due-row.spec.ts` case 1 keep the automatic
running row/settings, real quiet report, persisted done receipt,
confirmation of admitted revision, and real sessions answer
`answeredRow` with `{ kind: "incomplete", due }` after the check reads
the date again. Remove repeated `openDashboard` / incomplete row /
`openSettings` / incomplete settings after that actual answer (original
83–90); retain the exact same incomplete wording rendered in case 3
(unavailable after restart) and the direct state spec's done-after-read
vs changed date/unchanged-after-start distinction. Fault `countsAsDone`
by counting a marked-done session at unchanged date before checking
readAt; the state spec failed at 37 and 91; the kept real answer is a
second observer. Neither case 2's report before next check nor case 3's
restart is replaced. Keep case 1's advanced published date, absence of
row, settings next date + last automatic Done, no extra automatic
launch/notification or REST watch-list reads. The trimmed first case
fit the default timeout in scratch checks; remove timeout only if three
focused controls sustain that. Slices 2 and 3 together were estimated
~7 CI case seconds, not measured savings.

Proof: `npm run --silent lint -- --authored && npm run --silent test -- Distribution/tests/support/feedback-maintenance-state.test.mjs Distribution/tests/support/feedback-maintenance-row.test.mjs && npm run --silent test:e2e -- --workers=2 --reporter=line launches/feedback-maintenance-due-row.spec.ts launches/agent-launch-ad-hoc.spec.ts`

Accepted slice 3: actual sessions response after quiet report, persisted
Done and matching admitted revision still distinguish incomplete at the
unchanged date; exact same page words retained in unchanged restart/
unavailable case, settings and Board use the shared status functions.
Direct state/row rule proof and preparation `countsAsDone` fault remain
applicable; no changed rule or fixture. Preserve advanced published
revision, absent row, next date/last automatic Done, one launch, no REST
watch-list reads or notification. Repeated Board/Settings opens each
3 → 2 in first case, no equivalent work added on that path. Removed
individual timeout; all three due-row cases passed at default.
Four-spec list 9 → 9, title updated and still selected, no live external
selectors. Slice 2 E2E family controls 24.1/31.3/30.3s are the nearby
baseline. First slice 3 candidate Node/lint green, all 3 due-row cases
green, but existing receiving ad hoc entry count failed: trace shows
locator assertion started before accept response and real launch
settlement arrived only ~179ms before 5s count deadline; snapshot
already running but still reading published work. Repaired causal
synchronization in slice 2 subject with existing `startAndSettle`
(actual launched outcome, dialog hidden) and move the existing
membership observation before entry, not a sleep or timeout increase.
Native, actual record/marker/identity, running row, placement and
sidebar observations unchanged. After repair composed proof passed both
Node files, 5 E2E (35.0s); two consecutive same family controls 5
passed (29.5s, 42.7s). Load 14.3/15.5/14.4, 19.2/16.5/14.9,
17.2/17.1/15.4; AC awake, same locks/filters/workers, other owners'
proof and changing load/cache prevent a causal wall time claim.
Changed effect is meaningful removal of duplicated reads plus correct
order, not a measured gain; one prior race diagnosed and repaired.
All authored lint/typechecks passed. Proof records
`slice3-{baseline-list,candidate-list,final-list,candidate-1,repaired-1,repaired-2,repaired-3}.log.run.json`
and `slice3-report.md`, original failure context/trace
`slice3-candidate-1-ad-hoc-{error-context.md,failure-trace.zip}` in Git
evidence. Refactor disposition: subject specs only (191/152 lines),
existing helpers reused, no new duplicate, wrapper or responsibilities,
no orphan imports; no separate pass. Fresh trunk `7e412bb9`: no
affected named sibling. Incoming unrelated Cursor runner retirement/
diagnostics change only fixture cleanup/runner sweep, not Claude start
or maintenance arranging/observing routes; full integration CI covers it.

## Planning review

Slice-plan refinement not needed: three independent bounded proof loops
fit the 15 active-minute slice budget with no new production responsibility.
Slice 3 can run on either the retained or shortened first case; cumulative
changes preserve the one rule for manual/automatic state, using one real
launch arrangement per behavior. All decisive routes and key discriminating
faults were exercised in this checkout. Timing is inconclusive and must be
compared during execution as above; no assured timing or deletion assumed.
No remaining blocking slice-specific concern: candidate retirement
conditions preserve all independent promises if a proposed reduction does
not pan out.

## Execution complete

Product advice: no change. The three attributable subject-spec increments
above preserve the intentional real browser/service boundaries and the
two-layer proof; no production changes, test-support expansion or new
correction warranted. This is E2E-proof-led test optimization, not new
product behavior. Review against ADRs 0002, 0008 and 0010 and the cited
North Star: nine rather than ten selected cases; two redundant real
launches/admissions and repeated Board/Settings reads removed, default
timeout restored, observed timing race fixed at real launch settlement
and published membership rather than a wider deadline. No remaining
unsettled local proof or refactoring residue. The measured local wall
times do not isolate a speed improvement; 12.3 + ~7 estimated CI case
seconds are not measured savings. Baseline CI run 48241987106
`e2e-times-*` artifacts: four-spec case sums 16.4 (Claude verification),
36.3 (responsive recovery verification), 14.3 (ad hoc) and 52.4
(due-row), total 119.4s. Compare available landed result at wrap-up;
do not attribute a whole-shard delta to this story. Branch CI pending
at review. Product queue priorities unchanged; process review selected
and deferred until automatic protection-risk Intent Coverage in wrap-up.

## Wrap-up evidence

Branch completion receipt: accepted `7994d98c053d0dab5bb41068bc0eea061a6509a3`;
record-only push excluded by `ci.yml`; inherited successful revision
`eb4106d6b2e5394a768c7ca56f2aeff054f2bf28`, CI run 48687041566
attempt 1, confirmed observer shutdown. Four-spec case sums from that
run's `e2e-times-*` artifacts: Claude verification 20.4s, responsive
recovery verification 6.5s, ad hoc 11.9s, due-row 35.2s, total 74.0s
versus 119.4s in discovery run 48241987106. Observed difference 45.4s,
not attributable wall-time savings (different CI snapshots and conditions).

Intent Coverage: Caught, checked completed revision 7994d98c0. Actual
unmodified receiving browser assertion at
`feedback-maintenance-due-row.spec.ts:77` fails with received
undefined rather than incomplete for the unchanged served date when
`countsAsDone` mistakenly accepts equality of scheduled and due dates.
Baseline 10.6s, fault detected at exact assertion with real launch and
report, restored 7.0s; scratch retired. Full verbatim report and
no-follow-up disposition will be in the Done record. No new or stronger
test needed. Independent coverage is bounded to that promise.

Deferred process review completed using this invocation's actual run
history. Preparation fault observations reused where the paths remained
unchanged; a fresh wrong-marker check and the independent coverage check
caught the intended faults. Three control runs exposed a real
asynchronous assertion race and repaired its cause, not by retrying to
green. Slice-clock reports stayed within the active-minute cap. The
external AC-power hold and daemon restart preserved the completed branch
and clean scratch; elapsed coverage cost includes that hold, not agent
effort. No unresolved process finding or follow-up. No product queue
change or North Star retirement: all cited topics still constrain
other active work. No new unresolved test-optimization candidate.
