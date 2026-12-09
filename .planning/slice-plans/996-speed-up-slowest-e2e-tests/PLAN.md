# Speed up the slowest end-to-end tests

**Identity:** SEED-477#ad-hoc-work

**Source:** [Speed up the slowest end-to-end tests](../../seeds/SEED-477-ad-hoc-work.md#ad-hoc-work)

## Goal and scope

Developers waiting on the E2E Test group get the same protection sooner and
from fewer journeys. This is a `dough-test-optimization` pass over `e2e/`
and the Dashboard Test Support it runs on, aimed at the slowest 30% of cases
by count, the tests already marked slow, redundant coverage, and code that
protects nothing.

Preserved promises: every removed or narrowed journey keeps a named survivor
that fails under a deliberate fault in its rule; every feature keeps at least
one real end-to-end journey for its critical wiring; the default test
timeout, the shard layout and product behavior stay.

Excluded: the CI shard count and split, deadlines, retries, product code
changes, paid native host runs, and the work listed under "Left as
candidates".

Failures and flakes in any slice follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Evidence

- **Attempt and selection.** CI run 48241987106 attempt 1 (success) at
  `7e6b45ace`, three record-only commits before the plan's base `c05622808`,
  with no in-scope path changed since. `.github/workflows/ci.yml` job `e2e`,
  six shards by spec pattern, `npm run test:e2e` with every core as a worker:
  443 files, 802 cases, 5,329.0 s summed. Read with
  `node Distribution/src/skills/dough-test-optimization/scripts/ci-proof-leads.mjs --scope e2e`.
  The installed reader under `.claude/skills/` rejects this summary over a
  `distribution-shell` path; the source reader reads it.
- **Gaps.** The summary times files, not cases or steps. Per-case and
  per-step time comes from the same attempt's six `e2e-failure-output-<n>`
  HTML reports, read by throwaway extractors that print aggregates only.
- **Shape.** No file holds more than 2.8% of the group's time. The slowest
  30% are 240 cases of 7.3 s or more holding 2,756 s (52%); the median case
  is 5.6 s.
- **Step self-time over all 802 cases** (CI, same attempt):

  | Step | Self-time | Calls | Note |
  | --- | --- | --- | --- |
  | `dashboard` fixture setup | 1,160 s | 1,678 | one server start per case; 0.7 s each |
  | page-request waits (`pageRequestNotes.ts` `untilNotedAnswered`) | 361 s | 8,184 | awaits the server's answers; real latency |
  | first navigation (`openUntilRead`) | 184 s | 331 | cold load of the 1.5 MB app bundle |
  | `launch-command-evaluation.spec.ts` observer steps | 151 s | 2 | npm install and two historical suites per case |
  | revision-check wait (`autoRefreshJourney.ts:135`) | 95 s | 127 | with 7,831 `Run clock` and 8,030 asked-at evaluations beneath it |
  | `origin` fixtures | 86 s | 570 | real Git repositories |
  | browser launches | 61 s | 41 | |

- **Server start, local** (2026-12-09, `c05622808`, Node 24.21.0, load
  11–16). A bare `vite preview` of the run's server bundle reports its
  address after a median 392 ms. A child-process trace of that boot shows
  the bundle and Vite loaded by 100 ms, `git rev-parse HEAD` done at 133 ms,
  and the Cursor runner (`runnerMain`, a second Node process) spawned at
  138 ms; the address is reported at 387 ms, once the runner answers.
  `NODE_COMPILE_CACHE` changes nothing (twelve alternated boots each way,
  medians 434 and 458 ms).
- **Stand-in against real runner, inside one run** (`stories/` and
  `observation/`, 177 server starts alternated per case, load 16): start
  median 381 ms with the real runner and 242 ms with the stand-in
  (`cursorRunnerStandIn.ts`); means 508 and 342 ms; no case failed.
- **Whole-folder timing is not usable here.** Five runs of `stories/` under
  other sessions' load summed 320.6, 321.1, 341.3 s (real runner) and 202.1,
  323.1 s (stand-in): the same configuration ranges further than any
  expected gain.
- **Unreferenced exports.** A word-level reference scan of every tracked
  source finds 83 exported names under `dashboard/` and `e2e/` that no file
  references, their own included, 66 of them in `dashboard/test-support/`.
- **Working tools** (throwaway, in the execution job's temp directory):
  `cases.py`, `steps2.py` and `loc.py` read case, hook and step self-time
  from downloaded shard reports; `boot.mjs` and `trace.mjs` time and trace a
  preview boot; `unused.py` is the reference scan. A slice that needs one
  receives its path in the brief.

## Measure and saving worth keeping

- **Counts** are load-independent and decide the shared-support slices:
  Cursor runner processes started, `page.clock.runFor` calls, installs, and
  servers started over the slice's proof files, before and after.
- **Inside one run.** Where a change can alternate per case in one run, its
  per-case figures under the same load decide it.
- **Cases and survivors** decide the family slices: each removed or merged
  journey, its survivor, the fault, and the survivor's failure.
- **CI** records every result: per-case and per-step time of the published
  revision's `e2e` shard reports against run 48241987106, normalized by the
  ratio of cases the slice left untouched.
- **Smallest saving worth keeping.** Shared-support slice: the stated count
  falls as its slice says and the proof stays green. Family slice: at least
  one journey removed or merged with a survivor that failed under its fault;
  a family whose journeys each hold unique protection is recorded as such
  and left alone. A change that passes its tests without its gain is undone
  and recorded.

## Family analysis

CI seconds are from run 48241987106; "top" counts cases in the slowest 30%.
Six read-only discovery passes (2026-12-09) read each family's specs beside
their Dashboard Backend and Frontend siblings and named, per journey, the
rule, the survivor and a fault. Their estimates are unmeasured and each
fault is still to be run.

| Family | Files / cases | CI time | Top cases / time | Removable cause | Slice |
| --- | --- | --- | --- | --- | --- |
| every case that starts a dashboard | 443 / 802 | 1,160 s of setup | all | a real Cursor runner process started and awaited per server, used by few | 1 |
| revision-check waits | 127 waits | 95 s | — | 61 round-trip pairs per 15-second check; live candidate `revision-check-page-time-steps` | 2 |
| `distribution/launch-command-evaluation` | 1 / 2 | 151 s | 2 / 151 s | each case clones and installs the pinned workspace again | 3 |
| agent launch: `launches/agent-launch-*` | 60 / 98 | about 600 s | 26 | dialog variants that Backend boundary and Frontend dialog cases prove (about 85 s named) | 4, 5 |
| start recovery: `launches/responsive-session-*`, `feedback-maintenance-*`, `automatic-start-*`, `start-eligibility` | 17 / 31 | 404 s | 28 / 386 s | a rule proved again through a slower route (about 80 s named) | 5 |
| Cursor sessions and runner | 33 / 73 | 593 s | 34 / 376 s | journeys contained in a sibling (about 90 s named) | 6 |
| marked `Accepted cost`: `runtime/production-watcher*`, `agent-launch-second-server*`, `agent-launch-ad-hoc-terminal` | 7 / 28 | 192 s | 12 / 143 s | a replacement proved five times, a real install for a commit never built, three quiet checks at 500 ms | 7 |
| unreferenced exports | 83 names | none | — | support nothing reads | 8 |

### Left as candidates

Named by discovery and not reached by this plan's eight slices. Wrap-up
writes each to the candidate record and queues them as one follow-up story:

- **Settle waits on Playwright's retry back-off.** `expect.poll` and web
  assertions retry at 100, 250, 500 ms and then every second; 74 polls on
  CI ended on the 1.85, 2.85 or 3.85 s boundary (about 54 s of overshoot),
  and 437 poll sites set intervals in 3. Named sites:
  `cursorSessionRecovery.ts:135,176`, `feedbackMaintenanceServer.ts:112`,
  `keptCursorTurn.ts:76`, six `push.isHeld()` polls where
  `push.whenHeld()` exists, and `startSessionPage.ts:49-64`.
- **Waited-out timeouts.** `responsive-session-recovery-verification`
  (`launchTimeoutMs: 3_000`), `responsive-session-recovery`
  (`startTimeoutMs: 3_000`), and Cursor stop confirmation (3 s in product
  code).
- **Feedback maintenance** cases start an unused fixture server beside
  their own (about 8 s over 5 cases).
- **Review** (about 58–70 s named), **agent launch in `sessions/`** (about
  26–42 s), the Cursor merges and the remaining launch-dialog variants
  (Codex model and effort, ad hoc problems, about 35 s).
- **Running Cursor sidebar sizing** (about 55 s) needs Dashboard Frontend
  cases on that divider first.
- Not read: `stories/recently-done-*`, Sessions sidebar, `intent/`,
  terminals, `observation/`, and the first navigation's cold bundle load
  (184 s).

## Decisive premises

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| A server that owns its machine listens sooner beside the stand-in runner. | 2026-12-09, `c05622808`: per-case alternation over `stories/` and `observation/` in one run, timing `startDashboardServer`. | 381 ms against 242 ms median over 177 starts; settled. |
| With the stand-in as the default for owned machines, only journeys that use Cursor need the real runner, and each one fails naming its request. | 2026-12-09, `c05622808` with the default changed in `startDashboardServer` and the fixture: `npm run test:e2e -- --workers=4` over the whole group. | See Learnings, "Premise run for slice 1". |
| Coarser page-time steps report a check at the page time it was asked. | `whileNotingChecks` returns the page's own `Date.now()` at the ask (`pageRequestNoting.ts`), not the step count; read 2026-12-09. | Settled by reading; every consumer is bounded by slice 2's group runs. |
| The two launch-command cases spend a material share in the clone and `npm ci` they each repeat. | Slice 3's first step times the phases of one ordinary case. | Bounded by slice 3's probe: below 15 s per case, the slice records the figure and changes nothing. |
| Each journey slices 4–7 remove repeats a rule its named survivor proves. | The slice's fault run, per journey. | Bounded per journey: a survivor that passes under its fault keeps the journey. |

## Method for every slice

1. Measure before any edit, as the slice's measure says, and record `uptime`
   with each local timing.
2. For each journey the slice removes, merges or narrows, apply one scratch
   fault to the rule it names, run the survivor, and proceed only when the
   survivor fails. Revert the fault and confirm `git status` shows only
   intended edits. A journey whose survivor passes under the fault stays,
   and the return says so.
3. Make the smallest change that removes the cause. Apply
   [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) and
   [`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
   before changing a test, and the
   [behavioral test guidance](../../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#tests-as-behavioral-documentation).
   Delete fixtures, helpers, imports and exports left without callers.
4. Measure again. Keep the change only when it meets the saving worth
   keeping; otherwise undo it and report the measurement.
5. Changed asynchronous synchronization needs three consecutive focused
   passes. Run the slice's proof command and return uncommitted changes with
   the figures, the removal list (journey, survivor, fault, result) and
   anything left unverified.

Proof commands run as written from the workspace root, with
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES` before
each `npm run` and `OPEN_DOUGH_E2E_PROOF_RECORD=<file>` for a countable
result. Survivor line numbers are from `c05622808`. `BT` is
`dashboard/backend-tests`, `FT` is `dashboard/frontend-tests`.

## Ordered slices

### 1. Dashboards that own their machine start beside a stand-in Cursor runner

Type: Structure
Status: done

Expected saving: one Node process fewer per dashboard start in every case
that does not use Cursor; about 140 ms of a 381 ms local start, and on CI an
estimated 250–300 s of the 1,160 s of `dashboard` fixture setup.

Smallest change: `startDashboardServer`
(`dashboard/test-support/support/dashboardServer.ts`) uses the stand-in
(`cursorRunnerStandIn.ts`) when the caller names no `cursorRunner` and the
harness owns the machine; a caller-owned machine keeps the real runner. The
`dashboard` fixture option (`dashboardTest.ts`) defaults to unset. Journeys
that reach the Cursor protocol name `cursorRunner: "real"`; the stand-in
already fails a fixture that reached it, naming the request. The specs that
name the stand-in today drop the option. This enables the later Behavior of
every journey starting sooner.

Surviving proof: the Cursor journeys keep the real runner and their
assertions; `e2e/runtime/production-watcher.spec.ts` keeps proving the
production command starts one runner.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e && npm run --silent test:dashboard:backend`
(whole groups, because every server start changes).

### 2. Page time passes to the next revision check in coarse steps

Type: Structure
Status: done

Expected saving: about two thirds of the 7,831 `Run clock` calls and of the
8,030 asked-at evaluations beneath the 95 s of revision-check waits on CI,
and the same share in the ten Dashboard Frontend specs the live candidate
`revision-check-page-time-steps` measured.

Smallest change: `passTimeUntilAsked` (`dashboard/test-support/autoRefreshJourney.ts`)
lets one fine step pass, then steps of one second, and still returns the
page time at which the page asked. `expectSteadyPace` keeps its bound. The
fixed-length helpers keep their fine steps. This enables the later Behavior
of every revision-check journey waiting less.

Surviving proof: every consumer of `passTimeUntilAsked` and
`passTimeUntilChecked` keeps its assertions; the pace bound still fails when
a check is asked a step late.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- observation/ stories/ && npm run --silent test:dashboard:frontend && npm run --silent test:dashboard:backend`,
then the consumers outside those folders by path, three consecutive passes
of the `observation/` consumers.

### 3. The launch-command evaluation prepares its pinned workspace once

Type: Structure
Status: done

Expected saving: one clone and `npm ci` of the pinned revision per run, if
the probe shows at least 15 s of each 75 s case there.

Smallest change: time the phases of one ordinary case first. When the
install is material, the run prepares the pinned workspace once and each
case observes its turn in a copy of it, keeping the two cases independent
and inside their 120 s bound; otherwise record the phase times and change
nothing. The macOS sandbox case keeps its own preparation. This enables the
later Behavior of the evaluation finishing sooner.

Surviving proof: both cases keep their assertions on the backend and
browser reports of each turn.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- distribution/launch-command-evaluation.spec.ts`

### 4. The launch dialog keeps one real journey per model and options outcome

Type: Structure
Status: done

Expected saving: seven cases, 29.5 s on CI.

Smallest change, under `e2e/launches/`, each after its fault run:

| Remove | CI s | Survivor | Fault and failing command |
| --- | --- | --- | --- |
| `agent-launch-model.spec.ts`: the refinement-dialog, execution-dialog, session-dialog-on-Default and refused-launch cases; "Opus launched from a dialog, the same dialog opens again on Default" stays | 17.0 | `BT/launches/agent-launch-model-boundary.spec.ts` (120–129, 191–241); `FT/launches/launch-model-effort.spec.ts:29`, to which the slice adds the effort list read again after choosing Opus | `dashboard/server/hosts/claude/launch.ts`: drop `model: request.model` from the launch arguments; `npm run --silent test:dashboard:backend -- backend-tests/launches/agent-launch-model-boundary.spec.ts` |
| `agent-launch-options-exclusive.spec.ts`: the "no options file" and "another command's options file" entries of `unavailable` | 8.2 | same spec's "an invalid options file" and "a skill that is not installed"; `BT/launches/agent-launch-options-boundary.spec.ts` (141–173) | `readDefinition` in `dashboard/server/launchOptions.ts`: answer `invalid` where it answers `otherCommand`; `npm run --silent test:dashboard:backend -- backend-tests/launches/agent-launch-options-boundary.spec.ts` |
| `agent-launch-options.spec.ts`: "a dialog with nothing selected starts as before, and opens again with nothing selected" | 4.3 | `FT/launches/launch-refinement-options.spec.ts` (110, 113–143); `BT/launches/agent-launch-options-boundary.spec.ts` (86–107) | the dialog's request composition under `dashboard/src/`: send `options: []` when nothing is selected; `npm run --silent test:dashboard:frontend -- frontend-tests/launches/launch-refinement-options.spec.ts` |

This removes repeated proof and enables the later Behavior of the launches
shards finishing sooner.

Surviving proof: the table's survivors, each failed under its fault, and
the real launch journeys kept in each spec.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- launches/agent-launch-model.spec.ts launches/agent-launch-options && npm run --silent test:dashboard:frontend -- frontend-tests/launches/ && npm run --silent test:dashboard:backend -- backend-tests/launches/`

### 5. A launch's verification and held-start rules keep their quickest real journey

Type: Structure
Status: done

Expected saving: four cases, 40.4 s on CI.

Smallest change, under `e2e/launches/`, each after its fault run:

| Remove | CI s | Survivor | Fault and failing command |
| --- | --- | --- | --- |
| `responsive-session-recovery-verification.spec.ts`: "Recheck trusts the start's own record after its kept start was removed…" | 13.5 | `agent-launch-claude-own-record-verification.spec.ts`, the two-record case (95–102) | `verifyLaunch` in `dashboard/server/launchVerification.ts` (79–84): delete the own-record early return; `npm run --silent test:e2e -- launches/agent-launch-claude-own-record-verification.spec.ts` |
| `agent-launch-claude-own-record-verification.spec.ts`: the one-record case (the loop becomes the two-record journey) | 6.3 | the two-record case, which also needs the latest record chosen | the same fault and command |
| `feedback-maintenance-launch-held.spec.ts` | 13.3 | `BT/launches/feedback-maintenance-admission.spec.ts` (99–107), to which the slice adds the row's reason `execution checkout has existing changes (1 changed path)`; `BT/launches/feedback-maintenance-due-admission.spec.ts` (122–131); `Distribution/tests/support/feedback-maintenance-row.test.mjs` (64–84) | `check` in `dashboard/server/feedbackMaintenanceCheck.ts` (216–219): stop keeping `held` for a refused acceptance; `npm run --silent test:dashboard:backend -- backend-tests/launches/feedback-maintenance-admission.spec.ts` |
| `responsive-session-reconciliation-refusals.spec.ts`: "a Take whose session is refused reconciles with that Take…" | 7.3 | `responsive-session-start-codex.spec.ts` (69–78); `agent-launch-start-taken.spec.ts` | `useStartupReconciliation` in `dashboard/src/startupReconciliation.ts` (163–166): treat a failed settled attempt as never reconciled; `npm run --silent test:e2e -- launches/responsive-session-start-codex.spec.ts launches/agent-launch-start-taken.spec.ts` |

This removes repeated proof and enables the later Behavior of the launches
shards finishing sooner.

Surviving proof: the table's survivors, each failed under its fault.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- launches/responsive-session-recovery-verification.spec.ts launches/agent-launch-claude-own-record-verification.spec.ts launches/responsive-session-reconciliation-refusals.spec.ts launches/feedback-maintenance && npm run --silent test:dashboard:backend -- backend-tests/launches/feedback-maintenance-admission.spec.ts`

### 6. Cursor session journeys contained in a sibling are removed

Type: Structure
Status: done

Expected saving: five cases, 36.7 s on CI.

Smallest change, under `e2e/sessions/`, each after its fault run:

| Remove | CI s | Survivor | Fault and failing command |
| --- | --- | --- | --- |
| `cursor-session-scope-noninterference.spec.ts:180` "deleting a scoped session's launch record removes exactly its scope" | 9.7 | `BT/sessions/launch-history-removed.spec.ts:130` (141–146) | `removeCursorSessionScope` (`dashboard/server/hosts/cursor/sessionScope.ts:50`) does nothing; `npm run --silent test:dashboard:backend -- backend-tests/sessions/launch-history-removed.spec.ts` |
| `cursor-session-recovery.spec.ts:47` "an unfinished not-held Cursor session says the agent is not running, offers Recover" | 8.8 | `agent-session-cursor-unavailable.spec.ts:82`, the same body | the not-held branch of `dashboard/server/hosts/cursor/sessions.ts` answers without the agent-not-running label; `npm run --silent test:e2e -- sessions/agent-session-cursor-unavailable.spec.ts` |
| `cursor-runner-sessions.spec.ts:92` "the follow-up prompt is listed on the client the runner still holds" | 7.4 | `cursor-runner-sessions-quiet-rate.spec.ts:42` (55, 74–93) | the Running Cursor list (`dashboard/src/cursorRunnerSessions.ts`) stops asking after its first answer; `npm run --silent test:e2e -- sessions/cursor-runner-sessions-quiet-rate.spec.ts` |
| `agent-session-cursor-unavailable.spec.ts:33` "a stopped runner says so, shows no screen label, and starts no agent" | 5.8 | `cursor-session-recovery.spec.ts:201` (213–219) | the projected state drops the not-running label for a stopped runner; `npm run --silent test:e2e -- sessions/cursor-session-recovery.spec.ts` |
| `cursor-sessions-sidebar-resize-lasting.spec.ts:139` "with two projects: the chosen split survives…" | 5.0 | `cursor-sessions-sidebar-size-kept.spec.ts:86` (123–146) | `dashboard/src/sessionsSidebarHeights.ts` clears the preferred height when the section collapses; `npm run --silent test:e2e -- sessions/cursor-sessions-sidebar-size-kept.spec.ts` |

This removes repeated proof and enables the later Behavior of the sessions
shards finishing sooner.

Surviving proof: the table's survivors, each failed under its fault.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- sessions/cursor-session-scope-noninterference.spec.ts sessions/cursor-session-recovery.spec.ts sessions/cursor-runner-sessions sessions/agent-session-cursor-unavailable.spec.ts sessions/cursor-sessions-sidebar-resize-lasting.spec.ts sessions/cursor-sessions-sidebar-size-kept.spec.ts`

### 7. The production watcher chain pays only for the deployments it proves

Type: Structure
Status: done

Expected saving: about 22 s of the 148 s the marked
`e2e/runtime/production-watcher*.spec.ts` chains take on CI. A full
deployment there is 12–13 s, about half of it `npm ci`.

Smallest change, each measured by the deployments, installs and quiet
checks the chain performs:

- Remove `production-watcher.spec.ts` "the next published main replaces
  production at the same URL and leaves the runner and its client in place"
  (13.0 s), after a fault in `replace()`
  (`dashboard/server/productionPreviewLifecycle.mjs`: start the candidate
  on another port) fails
  `npm run --silent test:e2e -- runtime/production-watcher-updates.spec.ts`.
  Survivors: that spec's "a commit held in its build is served exactly at
  the same URL…" (`productionHeldUpdate.ts:100,125-126`,
  `productionWatcher.ts:137-141`) for the replacement, and the lifecycle
  chain's SIGHUP and restart cases for the runner and its client. The two
  readings only this case holds, the replaced preview's clean incident
  record and the unchanged runner address, move to the updates chain after
  its first replacement.
- In `production-watcher-updates.spec.ts` "SIGTERM while a commit is in its
  real build…", the commit held at the gate is never built: publish it with
  a `package.json` without dependencies and a root-only lock, so its real
  `npm ci` installs nothing (5–6 s).
- The test watcher (`productionWatcher.ts:41`) checks every 100 ms where it
  checks every 500 ms, and the quiet-period wait at
  `production-watcher-updates.spec.ts:89` asks for the two checks it
  asserts where it waits for three (about 4 s).

The `Accepted cost` comments are rewritten to the cost that remains. This
enables the later Behavior of the runtime chain finishing sooner.

Surviving proof: the chain's remaining replacement cases; the real build,
install and activation of every deployment the chain still asserts.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- runtime/`,
three consecutive passes.

### 8. Test support holds only what something reads

Type: Structure
Status: done

Expected saving: the 83 unreferenced exports and whatever only they used;
no timing claim.

Smallest change: delete each export under `dashboard/` and `e2e/` that no
tracked file references, then repeat the scan until it finds none, removing
files left empty. A name the scan reports that a dynamic use reaches stays,
with that use named in the return. This removes code no Behavior reads and
is the directly owned correction of this pass.

Surviving proof: type-check and lint over the whole repository, and every
group still passing.

Proof: `npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && npm run --silent test:dashboard:frontend && npm run --silent test:dashboard:backend && npm run --silent test:e2e`

## Execution complete

Product advice: queue one follow-up story for the work "Left as candidates"
names with survivors (settle waits on Playwright's retry back-off, the
waited-out launch and start timeouts, the unused feedback-maintenance
fixture server, and the remaining review, agent-launch and Cursor
removals and merges: about 250 s of CI case time by discovery's unmeasured
estimates). This pass removed 17 of 803 E2E cases and one process per
dashboard start, but the median case is still about 5.6 s; the two largest
remaining costs, the page's request waits (361 s) and the first
navigation's cold bundle load (184 s), need a design decision and stay in
the candidate record.

## Current decisions

- The story executes in Trunk Mode from its admitted workspace; each slice
  publishes to `main` through guarded fresh delivery.
- A shared-support slice runs the whole groups it reaches locally before
  publication, under `caffeinate -s -i` with Homebrew bash first on `PATH`.
- Whole-folder wall time is not compared across runs on this machine; see
  Evidence.

## Learnings

- **Premise run for slice 1** (2026-12-09, `c05622808` with the stand-in
  default in `startDashboardServer` and the `dashboard` fixture option
  unset; `npm run test:e2e -- --workers=4`, 803 cases, load 24–29 from
  other sessions). 799 passed. Four failed, each at fixture close with
  "Unexpected Cursor protocol work on the runner stand-in: GET /sessions":
  the three cases of `e2e/sessions/session-workspace-retirement-cursor.spec.ts`
  and `e2e/terminals/agent-terminal-avatar.spec.ts:53`. Those two files
  name the real runner in slice 1. Every other Cursor journey already runs
  on a caller-owned machine and keeps the real runner unasked.
- **Slice 1 result.** Dashboard Backend reaches Cursor through an owned
  machine in one more place, `savedCursorTerminal.ts` (the two
  `backend-tests/terminals/agent-terminal-cursor*.spec.ts` files), which
  now names the real runner. Measure: of 803 E2E cases, the three files
  above start a real runner through the fixture and every other
  fixture-started dashboard starts none (it started one per server before);
  per start, 242 ms against 381 ms median inside one run. Local proof ran
  the whole E2E group before the two spec edits (799 of 803, the four named
  failures), then those files and the two attention specs (6 of 6), and the
  whole Dashboard Backend group. In the first backend run, at load 20–29,
  18 other files failed on 5 s case timeouts and passed when rerun at load
  10; CI decides them.
- **Copied system binary refused locally.** On 2026-12-09 this machine
  (macOS 26.6.2) began ending a copy of `/bin/sleep` or `/bin/echo` with
  SIGKILL at launch, which failed
  `backend-tests/runtime/production-deployment-cleanup.spec.ts:119`
  repeatably and independently of this plan. The case now runs a clone of
  the Node runtime inside the deployment; three consecutive passes.
- **Slice 2 result.** `page.clock.runFor` calls inside `passTimeUntilAsked`
  over `observation/` and `stories/`: 6,628 before (1,020 counted over
  three specs, the rest derived as asked time over 250 ms) to 1,774
  counted, 73% fewer; every asked time unchanged. With the page's interval
  lengthened by 500 ms, `expectSteadyPace` failed in
  `observation/auto-refresh.spec.ts:43` and `auto-refresh-branches.spec.ts:55`
  (`Expected: <= 15250 Received: 15500`). Dashboard Frontend and Backend
  hold no consumer of the helper, so the candidate record's ten Frontend
  specs gain nothing from this and those groups were not rerun. Proof:
  `observation/` and `stories/` (196 cases), every consumer outside them
  (16 cases), and three consecutive passes of the 33 `observation/`
  consumer files (81 cases each), load 12–13.
- **Slice 3 result: nothing changed.** Probe of one ordinary case, turn 1
  (load 8–11): 28.8 s, of which clone 1.8 s, `npm ci` 1.7 s (2.7 s with an
  empty npm cache) and the rest of materializing 1.5 s; the historical
  backend suite 11.2 s and the historical E2E suite 11.7 s. Clone and
  install are 17% of the case, below the 15 s threshold, and an APFS clone
  copy of the prepared workspace costs 2.9 s, about what it would replace.
  Left as a candidate: turn 2 reruns the 28-test historical backend suite
  on inputs its protective diff does not touch (about 11 s locally per
  case), but the shared observer `case_observe_proof`
  (`Distribution/evaluation/cases/guidance-checks/launch-command-tests/case.bash`)
  and the spec's `backend-turn-2.json` assertion make that a change to the
  observer's contract.
- **CI on slice 2's revision.** Run 48274537378 attempt 1 failed in
  Distribution Node Tests on the run deadline with seven files unfinished.
  All 589 files that finished ran a median 1.56 times their duration in
  run 48270240202 (1,224 s against 798 s summed), no file stood out, and
  the revision changed one Playwright support file that job never loads: a
  slow runner. The job was rerun as attempt 2.
- **Slice 4 result.** Seven E2E cases removed: `agent-launch-model` 5 to 1,
  `agent-launch-options-exclusive` 5 to 3, `agent-launch-options` 3 to 2
  (15 to 8 cases over the proof files; 29.5 s on CI). Each survivor failed
  under its fault: the backend model boundary without `model`, without
  `effort`, and with the refusal's model withheld; the backend options
  boundary with `missing` answered as `unreadable` and `otherCommand` as
  `invalid`; the Frontend refinement-options case with `options` always
  sent; and the Frontend effort case, which now reads the effort list
  again after choosing Opus, with the list made to depend on the model.
  Left with E2E proof only at lower layers: the dialog's wording for
  another command's options file, and `--effort high` from a real dialog.
- **Slice 5 result.** Four E2E cases removed (14 to 10 over the proof
  files; 40.4 s on CI). Survivors under fault: the two-record own-record
  journey timed out at Recheck with the own-record early return deleted;
  the backend admission case, which now pins the held reason on `row` and
  `lastLaunch`, read `lastLaunch.kind` "none" with `held` dropped;
  `responsive-session-start-codex` and `agent-launch-start-taken` both
  stayed at "Waiting for published story state…" with a failed attempt
  never reconciled. Protection now below the page: the held reason's text
  on the row and in settings is proved by the row unit test and the
  backend answer, no longer in a browser; the refused Take's attempt
  `publication` equal to origin `main` is no longer asserted for Claude
  Code.
- **Slice 5's superseded rerun.** Attempt 2 of run 48274537378 was
  cancelled when the next trunk revision's run started; that run covers it.
- **Slice 6 result.** Five E2E cases removed (25 to 20 over the proof
  files; 36.7 s on CI). Survivors under fault: the backend removal case
  found the scope still present with `removeCursorSessionScope` emptied;
  `agent-session-cursor-unavailable.spec.ts:82` read the wrong label from
  the not-held branch; the quiet-rate journey counted no asks with the
  list's re-ask stopped (the loop is in `RunningCursorSessions.tsx`), and
  gained the removed case's `create-chat`-only call check;
  `cursor-session-recovery.spec.ts:201` lost the not-running label; the
  size-kept journey read 369 for 465 with the preferred height dropped at
  collapse. No longer asserted anywhere: the shared `cli-config.json`
  byte-identical after a scoped record's deletion.
- **CI through slice 5.** Run on `9eebb0eb2` passed; the run on
  `80e5a7058` was cancelled as superseded by it.
- **Slice 7 result.** Lifecycle chain: 3 real deployments and installs to
  2, 6 cases to 5. Updates chain: installs that fetch packages 4 to 3 (the
  commit held at its gate publishes a manifest without dependencies), the
  quiet period 3 checks at 500 ms to 2 at 100 ms. `runtime/` 27 cases to
  26, three consecutive passes. With `replace()` starting its candidate on
  another port, `production-watcher-updates.spec.ts:101` failed on the
  URL. The replaced preview's clean incident record and the unchanged
  runner address moved into the updates chain's plain replacement. Weaker
  than before: a live terminal client is shown surviving SIGHUP and a
  restart, and across a replacement only through the unchanged runner
  address, with no client attached.
- **CI through slice 7.** Runs on `9eebb0eb2`, `e0c757155` and `005409a36`
  passed. On `9eebb0eb2` (slices 1–5) the `dashboard` fixture's setup
  summed 719 s over 660 starts against 811 s over 671 in run 48241987106,
  1.09 s against 1.21 s a start, while the 790 cases both runs share ran a
  median 1.08 times their baseline duration (folders between 0.72 and
  1.46): hosted run-to-run spread is larger than any one slice's gain, so
  CI results are read per step and per removed case.
- **Slice 8 result.** Unreferenced exports under `dashboard/` and `e2e/`:
  83 to 0, with 14 more that lost their only caller; 64 files changed,
  1,441 lines and 7 files deleted; three of the names were product exports
  (`LaunchHistoryReason`, `SessionsHistoryRead`, `comparisonName`). Lint,
  type-check, Dashboard Frontend (1,139 cases) and Backend (2,351) pass,
  and the whole E2E group passes locally at four workers: 786 cases (803
  before this plan), load 6–13.
