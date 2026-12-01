# See session status change live

**Identity:** SEED-336#stream-session-status
**Source:** [Story](../../seeds/SEED-336-live-dashboard-status.md#stream-session-status)

## Goal and scope

Deliver each changed machine-session observation to the Board, Sessions
sidebar and Feedback maintenance over the existing SSE connection. The page
reconciles through the same overview it uses for HTTP fallback and prompt
actions. Keep the latest confirmed view during a gap and preserve the separate,
on-demand retained session detail. Compare idle traffic, native sampling and
observation-to-cue latency with today's conditional polling.

Review cues, CI follow-up, host status and terminal transport have separate
stories or delivery paths. This story needs an admitted stream or the existing
HTTP fallback. The GitHub backoff and review-cue stories can change when the
stream is available or what other events it carries. The session behavior can
be built and proved with the existing stream and conditional overview.

## Architecture and reuse

Follow [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state),
[ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
and [ADR 0010 — Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md).
Machine-session evidence stays local and independent of Git publication. Reuse
the machine overview revision as an opaque equality token. Define the named
event and its validation alongside the existing shared revision contract.

| Responsibility | Existing owner and decision |
| --- | --- |
| Native observation and revision | `MachineSessionObservation`, `SharedObservation` and `SessionsAnswerFragments` already serve all projects, HTTP overview, history and `SessionAlerts`. Attach revision delivery to that observation. Use the existing recurring session demand and share an initial demand at open. Surface the settled observation before awaiting notification delivery. If notification processing delays the next sample, use one server-owned demand through the same observer for the waiting subscribers. |
| Admission and connection | Extend `RevisionStreamObservation`, `RevisionStreamSubscriber` and the EventSource adapter. Compose the launch-owned session observation and the admitted stream at `localBoundaries`, scoped to the serving instance. Publish a named event on that connection while preserving ordinary revision frames, same-origin admission and the existing stream slot budget. No machine-session payload is needed in the SSE event. |
| Browser reconciliation | Extract the overview read lifecycle within `useAgentLaunches` as needed for size and clarity. Reuse the conditional GET, action bookkeeping, attempt-settlement callbacks, project and visibility checks and retained history merge. Give Settings the same overview's maintenance fact and prompt reread through page composition. |
| Existing dependent readers | `AutomaticStartMessages` uses the count of settled overview reads as its refresh clock, although its inbox can change independently of the overview revision. Preserve inbox refresh on its own cadence. Keep launch attempt change waits, explicit rereads and retained detail on their existing triggers. |

Apply the North Star's [direct testability](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
[plain Vitest boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
and [prompt actions](../../NORTH-STAR.md#act-as-soon-as-the-page-allows). Mount
owning views with typed session and maintenance inputs. Use plain Node Vitest
for observation and lifecycle rules and reserve wire tests for framing.
Keep one or two representative streaming E2Es. Reuse published Git observation
through its existing stream without changing its [shared refresh](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).

At the preparation revision `agentLaunches.ts` is 239 lines,
`publishedObservation.ts` 245, `revisionStreamSchedule.ts` 238,
`authenticatedRead.ts` 240 and `machineSessionObservation.ts` 237. Keep
adapters thin. If an edit crosses the installed size check, keep session
delivery separate from Git revision handling and overview scheduling separate
from launch actions, proving the affected public boundary in that slice.

## Decisive premises

Observed on 2026-12-01 in the established preparation worktree at
`4514977dee7d` using Node 24.21.0 and dependencies from the checkout lock on
macOS with AC power. The runs below establish existing behavior in their named
profiles. The new SSE path and improvement are owned by the slices.

| Consuming operation | Observation | Result and remainder |
| --- | --- | --- |
| The authenticated local stream can carry a first result and keep a peer connected after departure (slice 1). | Command A against the development boundary. | Both cases passed. The first raw frame confirmed the shown Git revision with SSE and no-store headers. Closing one subscriber left the other receiving an answer. The named machine event and its lifecycle are new proof. |
| The shared machine answer can supply both fanout and HTTP reconciliation without a new session revision (slices 1–3). | Command B reached the typed reader with a held fake Codex session, 8 viewers and the alert observer, send-free alert baseline, reuse and fresh inputs. It exercised overview and history changes with the real fragment builder. | 16 passed. The held group made one native listing and one read. Changing a record produced a different overview revision and a full answer for the old token. Unchanged held tokens yielded their own small answer. With that fast path deliberately removed, both unchanged assertions failed with full answers in the same runner. The edit was reverted. |
| The browser has a single real stream subscription path and existing action/fallback consumers (slices 2–4). | Commands C and D, with controlled mounted Chromium reads and an isolated E2E dashboard, respectively. | 10 mounted and 5 E2E cases passed. The views kept listed sessions on failed reads, stopped waiting when hidden, closed/reopened revision delivery, refreshed after a followed attempt, used a fresh Host switch read, reconciled after a local action and fetched retained history only on demand. The unchanged maintenance GET was observed under 1 KiB in decoded response bytes. The matched 60-second comparison and streamed cues remain execution proof. |

```sh
# A — existing wire framing
caffeinate -s -i node_modules/.bin/playwright test --config dashboard/backend.playwright.config.ts dashboard/backend-tests/observation/authenticated-read-revision-stream.spec.ts --grep 'uncacheable|departure leaves' --workers=1 --reporter=line
# B — Node observation, freshness and revision
caffeinate -s -i npm run --silent test:dashboard:backend -- dashboard/backend-tests/sessions/agent-launch-{codex-observation-sharing,codex-observation-wait,sessions-fresh,sessions-unchanged,sessions-history}.spec.ts
# C — mounted browser delivery, projection and read lifecycle
caffeinate -s -i npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/observation/revision-stream-delivery.spec.ts dashboard/frontend-tests/sessions/{agent-launch-sessions-unanswered,session-state-pace-followed-attempt,sessions-sidebar-state-edge,agent-launch-story-card-delete}.spec.ts
# D — production browser entry points, with isolated project and native fixtures
caffeinate -s -i npm run --silent test:e2e -- e2e/configuration/system-settings-feedback-maintenance-unchanged.spec.ts e2e/sessions/agent-launch-held-revision-after-action.spec.ts e2e/sessions/agent-launch-retained-history.spec.ts e2e/launches/agent-launch-host-switch-fresh.spec.ts --workers=1 --reporter=line
```

## Outside-in proof and consumer trace

| Promise | Slice and proof |
| --- | --- |
| Example 1, one stream and one native observation for multiple consumers | 1: Node Vitest drives the real machine observation with a controlled reader, catalog inputs and subscriber sinks. Assert the initial token, a changed token shared across viewers and GET, quiet behavior and departure/shutdown isolation. Wire proof checks both named and ordinary frames on the admitted response. |
| Example 1, visible start, wait, report and Done | 2: mount the owning views from typed `MachineAnswer` records and deliveries. A two-page E2E with two configured projects advances fake session evidence independently of the browser. Assert matching card and sidebar transitions before the next browser poll and one stream per page. Observe the real report cue and Done projection. |
| Examples 2–3, catch-up, prompt actions and retained history | 3: extend the two-page journey with a delivery gap and recovery. Mounted Chromium covers slotless/hidden pages, held and failed reads, old responses after deletion, coalescing and prompt/fresh actions using typed revision callbacks and a controllable conditional read. Keep Command D's host, action and retained-history checks, aligning periodic expectations with fallback. |
| Example 4, maintenance cue and idle traffic | 4: repurpose the existing Settings polling E2E as the second streaming journey with an updated status and quiet interval. Mount the settings status from its typed fact and verify save/remove requests trigger the shared prompt path. Use the matched traffic observation below. |

Preparation traced `readSessionsSince`, `readMachineSessionsSince`,
`sessionsRevisionHeader`, `revisionStreamUrl`, `subscribeRevision`,
`rereadOffers`, `rereadSessions`, `agentLaunchEndpoint`, `sessionsSettled`
and `AutomaticStartMessages` across the checkout. Rerun the installed consumer
trace against each slice's actual diff and retain dispositions in the plan.
Beyond A–D, run the reached launch and terminal action readers, Recently done
and project catalog transitions, done-listing/encoding and the inbox refresh
and read-mark tests for the effects they consume. In particular, inspect
`e2e/stories/recently-done-progressive-*.spec.ts`,
`e2e/sessions/agent-launch-done-listing.spec.ts`, and
`dashboard/frontend-tests/navigation/automatic-start-message-reads.spec.ts`.
Endpoint-name matches for unchanged mutation wire contracts and historical
evaluation overlays do not exercise delivery. Keep the consumers that assert
their consequences in the overview or count its GETs.

## Execution context

- Story Branch Mode in `see-session-status-change-live` on
  `codex/see-session-status-change-live`, publisher
  `dashboard-territory.local-open-dough`, agent Maki-chan. The established
  start is `d95f1ae4b9692f711d3156c4dd8c82ab2454085f`; the accepted Take and
  initial candidate are `d1500fde5a75d81380651939bfd2046a17805e55` on
  `origin/codex/see-session-status-change-live`. Integration target is
  `origin/main`.
- Changed since readiness review. The selected plan is identical to its
  preparation commit. GitHub backoff changed the ordinary revision stream,
  and the selected behavior still uses its admitted connection and the
  existing conditional overview. The source and plan match trunk at
  `fa486172ab3dda052950c6209b9c8afbbb5aad55`.
- Checkout setup used Node 24.21.0, the committed npm lockfile and a passing
  Dashboard typecheck. Codex observes GitHub Actions `ci.yml` (CI, workflow
  351271804) for `terryyin/open-dough` on the published execution branch.
  Observer `codex-3bdcaefe` owns `/tmp/dough-ci-501/watch-4RwUhB`,
  PID 97932, command session 50085 and cell `g235:16`.

### Attempt wait repair

The branch CI frontend job in attempt 1 of run 46617498758 failed its
refused-admission retry case at `ccb406aeacf133502de18b9421bc2dacaecbd099`.
The same case failed locally on that revision. An active wait and a
scheduled retry now have distinct states, so a new attempt counter can
replace the failed wait's retry without overlapping an in-flight wait.
The unchanged retained assertion and both relative orderings passed.
Authored lint, Dashboard types, 30 mounted cases and eight one-worker E2E
cases passed. See [diagnosis](diagnosis-attempt-wait-retry.md) and
`ci-attempt-wait-repair-return.md` in checkout evidence.
Independent review separated the two timing cases. The four-case mounted
spec passed again. See `ci-attempt-wait-refactor-return.md`.
The repair was accepted on the story branch at
`73c4da7f14b8c7f07009aa18dfbb816beff09527` and registered with the same
observer. The installed stash receipt confirmed restoration of the paused
slice 4 files before work resumed.

### Matched traffic comparison

At `d1500fde5a75d81380651939bfd2046a17805e55` on the Mac on AC, run one
Chromium worker with two visible pages sharing a server and an admitted
stream each. Leave the second page in Settings. Use a fake Codex thread and
the real machine observation, with the alert cadence set to 4 seconds in
both runs. The first scheduled observation of the changed native status
timestamps server settlement. The visible cue assertion timestamps the
end, so the latency is an upper bound with browser assertion overhead.

The baseline passed. In 60 seconds it made 12 overview GETs, transferred
1,152 overview response-body bytes (9,112 HTTP bytes including GET headers)
and had no session SSE frames. The fake host recorded 27 native thread reads
and the observer settled 27 machine samples. The cue was observed 9,085 ms
after the first changed sample settled. Count added SSE bytes as the exact
UTF-8 session frames on the existing connection, excluding transfer framing.
Keep the same HTTP accounting on the candidate.

The checkout-bound execution evidence holds `session-traffic-baseline.log`,
`session-traffic-baseline-input.spec.ts`, and `session-traffic-preload.mjs`.
Reinstall that scratch fixture at
`e2e/sessions/machine-session-stream-traffic.spec.ts` for the candidate and
run `DOUGH_SESSION_TRAFFIC_PRELOAD=<evidence>/session-traffic-preload.mjs
caffeinate -s -i npm run --silent test:e2e --
e2e/sessions/machine-session-stream-traffic.spec.ts --workers=1
--reporter=line`. Keep the scratch inputs with the execution evidence.

The slice 4 candidate passed on the same Mac with the same fixture,
4-second alert cadence, one worker and two visible pages. The candidate
was based on `73c4da7f14b8c7f07009aa18dfbb816beff09527` plus the slice 4
source. Both pages kept their original SSE connection.

| Observation | Before | Candidate |
| --- | ---: | ---: |
| Overview GETs during the 60-second idle interval | 12 | 0 |
| HTTP overview bytes and added session SSE frame bytes | 9,112 | 720 |
| Overview body bytes and added session SSE frame bytes | 1,152 | 720 |
| Native thread reads / settled machine samples | 27 / 27 | 15 / 15 |
| Changed sample to first observed matching cue | 9,085 ms | 384 ms |

The 15 samples match the one 4-second cadence across the two viewers.
The bytes cover overview HTTP headers and encoded bodies plus exact
session SSE frames, with the body-only comparison also shown. Existing Git
frames, transport framing, and inbox traffic were outside this accounting.
Cue latency covers one isolated transition per run and includes assertion
overhead. The measured difference clears the planned idle and latency
criteria. Candidate wall-check load was 9.47 on the 16-CPU Mac at launch.
The logs and candidate terminal record are `session-traffic-baseline.log`,
`session-traffic-candidate.log` and `session-traffic-candidate.log.run.json`.


## Ordered slices

### 1. An admitted stream carries the machine's observed overview revision

Type: Behavior
Status: done
Proof: Example 1 server fanout, lifecycle and framing, plus A and B.

Two admitted viewers share a settled machine observation. A first observation
and a changed observation reach both as compact named events on their existing
responses. Git events keep their existing shape and semantics. Use the same
bounded demand for an initial sample and publish changed observations from the
existing session observer. A compact periodic confirmation can repeat the
token to distinguish a quiet machine from a silent observer. Base any
subscriber demand on the latest settled sample so it does not resample
when the alert observer is keeping pace. Prove one viewer leaving does not
interrupt a peer or another waiter and that departure of the last viewer
or server close releases owned subscription demand. The browser starts using
the event in slice 2.

Accepted proof at the slice 1 boundary: authored lint and Dashboard types
passed. Node Vitest passed 63 cases in 19 files. The new delivery cases
observe one shared machine read, initial and changed tokens, paced equal
confirmations and independent subscriber and HTTP cancellation. The new wire
case observes the named frame and ordinary Git frame on one admitted response
and no machine read from a refused origin. Both retained revision-stream
Playwright suites passed all 11 cases, including the original framing,
departure, shutdown and held-admission cases. Command B, shared-observation
and alert consumers ran. The full command, run record and per-consumer
dispositions are in checkout evidence `slice1-return.md`,
`slice1-final.log.run.json` and `slice1-consumer-trace-with-dispositions.md`.
Independent review simplified the ordinary wire test reader. All 11 wire
cases passed again, while production and the Node proof stayed applicable.
See `slice1-refactor-return.md` in checkout evidence.
Accepted on `origin/codex/see-session-status-change-live` at
`dba6ab1d108cb577319406dd60db4a06e8cc9118` and attached to the existing
branch observer. Publication receipt is in `slice1-delivery.log`.


### 2. The Board and sidebar update on observed session changes

Type: Behavior
Status: done
Proof: Example 1 UI and its two-page journey, plus reached mounted readers in C.

When a viewer receives a different overview token, the page's current owner
requests the existing overview and applies its projections. Use the current
view's project, ask ordering and action guards. Ignore notifications from an
ended stream and coalesce bursts by the latest observed token. The Board and
sidebar show the same facts via their existing projections. Interim delivery
keeps the existing timer as recovery until slice 3 distinguishes healthy
session delivery from opening, loss and slotless modes.

Accepted proof at the slice 2 boundary: authored lint and Dashboard types
passed. Mounted Chromium passed 16 cases in 7 specs, including conditional
reads, burst coalescing, a repeated digest after a real change, departed
stream delivery, failed reads, deletion and attempt timing. Playwright passed
41 cases with one worker. The new journey held browser time and proved one
real stream per project page, real start and report delivery, and Done. The
expanded run covered reached ordinary streams, project removal, Recently done
progressive reads, post-action revision, Host switch freshness and retained
detail. See `slice2-return.md`, `slice2-final.log.run.json` and
`slice2-consumer-trace-with-dispositions.md` in checkout evidence.
Independent review clarified the journey's steps and reran that E2E with
authored lint. See `slice2-refactor-return.md`.
Accepted on `origin/codex/see-session-status-change-live` at
`6976c3cddfcab4d69276070e116620e0d96a16d2` and attached to the existing
branch observer. Publication receipt is in `slice2-delivery.log`.

### 3. Quiet streams replace recurring overview reads

Type: Behavior
Status: done
Proof: Examples 2–3, with mounted races and existing action and history readers.

Once a usable session confirmation has reconciled the page, the timer yields
to changed-token reads. A missing slot, transport loss, bounded session silence
or failed reconciliation keeps or resumes conditional HTTP catch-up even when
Git events still arrive. Re-entry and project-list changes confirm the current
overview. Use one read schedule with the existing deletion and ask-order
bookkeeping, explicit post-action requests and fresh Host switch semantics.
An SSE trigger cannot downgrade a pending fresh ask or hide a change that
arrives during an in-flight read. Keep attempt and inbox refresh evidence
independent wherever their previous progress depended on the timer.

Accepted proof at the slice 3 boundary: authored lint and Dashboard types
passed. Mounted Chromium passed 32 cases in 12 files. A matched live notice
kept the overview quiet, Git confirmations did not hide session silence,
and failed reconciliation recovered by conditional GET with the held
revision. The delayed-response tests protected confirmed Done and deletion
and still accepted an unrelated session from the pre-deletion answer.
The fresh Host switch read settled before the next notice took its turn.
Inbox and followed-attempt reads progressed on their own timers. Playwright
passed 44 cases with one worker. The extended two-project journey observed
the peer's failed stream open, conditional catch-up and recovered SSE while
the other page held its original stream. The run also exercised Host switch,
post-action reads, terminal actions, Recently done and on-demand history.
See `slice3-return.md`, `slice3-verified.log.run.json` and
`slice3-consumer-trace-with-dispositions.md` in checkout evidence.
Independent review separated the browser recovery steps and reran the
focused E2E and authored lint. See `slice3-refactor-return.md`.
Accepted on `origin/codex/see-session-status-change-live` at
`ccb406aeacf133502de18b9421bc2dacaecbd099` and attached to the existing
branch observer. Publication receipt is in `slice3-delivery.log`.

### 4. Feedback maintenance uses the page's observed overview

Type: Behavior
Status: done
Proof: Example 4, settings save/remove and no-stream fallback, and the matched
comparison below.

Opening Settings reads the current maintenance fact from the page overview
and updates it after the setting changes. With no eligible project stream,
the page can still retrieve maintenance through the conditional overview.
On a streaming page, opening or leaving Settings does not start an additional
poller. Equal tokens update neither the rendered status nor the network demand.

Capture the baseline before the first production edit and repeat after this
slice with the same isolated fixture, one worker, two visible pages and one
Settings view. Start after initial settlement, observe a quiet 60 seconds at
the same cadence, and separately drive a recorded status change on each build.
Record overview GETs and attributable bytes with a consistent accounting rule
for conditional GET traffic and the added SSE frames. Record native host reads
and elapsed time from the settled machine observation to the first matching
cue. Keep the comparison if idle requests and bytes fall, two viewers share the
same native sampling, and the changed cue arrives without waiting for another
browser polling turn. Record the fixture and remaining limits with the result.

Accepted proof at the slice 4 boundary: authored lint and Dashboard types
passed. The owning Settings view showed its typed maintenance fact and
requested one reread after each confirmed Save or Remove. Seven mounted
cases and 27 retained E2Es passed on the same production source. The final
two new E2E cases separately passed after fixture corrections. They show
Settings receiving Done through the Board's existing stream with no
second poller, and one conditional HTTP overview when opened directly
with an empty production catalog. Settings-to-Board focus was preserved.
See `slice4-return.md`, `slice4-cases.log.run.json` and
`slice4-consumer-trace-with-dispositions.md`. The matched 60-second result
above independently verifies the planned traffic and latency improvement.
Independent review separated the Settings browser steps and reran both
cases with authored lint. See `slice4-refactor-return.md`.

## Story obligations

### G1. Browser overview cadence during server delivery rollout
Reported: slice 1 — "The browser still uses its existing overview schedule."
Story clause: "A connected page reconciles its overview on a changed observation and skips steady overview GETs."
Disposition: proved by slice 3: machine-session-stream-fallback.spec.ts and the two-project browser recovery journey

### G2. A pre-action overview can replace confirmed session state
Reported: slice 2 — "Inspection of setRecords and replaced found that a full overview already in flight can replace a newer confirmed record with an older state for the same session. The deletion timestamp only filters deleted records."
Story clause: "Delayed reads must respect a newer confirmed action, including deletion."
Disposition: proved by slice 3: mounted held Done and deletion replies with preserved independent rows

### G3. Settings has a separate overview reader during rollout
Reported: slice 2 — "Settings retains its separate reads until slice 4."
Story clause: "Keep one overview per page for the Board, sidebar and Feedback maintenance."
Disposition: proved by slice 4: typed maintenance view, live Settings and empty-catalog E2Es, and matched traffic comparison

## Verification and readiness review

Apply [AGENTS.md test automation](../../../AGENTS.md#test-automation), including
the installed MakeMe and page-object selection, and the
[shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Local gate: lint authored changes, check Dashboard types and run the focused
readers for each slice. Run long macOS checks fully awake on AC power under
`caffeinate -s -i`; confirm power with `pmset -g batt`. Delegated focused proof
commands start with `npm run --silent lint -- --authored &&` before the runner.
Run the affected suites identified by the consumer trace. Use the installed
post-change refactor and ordinary execution delivery and review gates.

No slice-plan refinement pass needed. The limits and recovery are explicit,
the slices share one observed overview, and each has its own observable
completion. No remaining slice-specific planning concern identified.

## Execution review

Reviewed the prepared story and plan at `63a3d5c05`, the established claim at
`d1500fde5a75d81380651939bfd2046a17805e55`, and the attributable branch
increments below. The post-readiness GitHub backoff change was inherited by
the claim. Later preparation and implementation from sibling branches were
outside this review.

| Revision | Attributable change |
| --- | --- |
| `dba6ab1d108cb577319406dd60db4a06e8cc9118` | Shared server sampling and admitted named event |
| `6976c3cddfcab4d69276070e116620e0d96a16d2` | Conditional browser reconciliation and live two-project cues |
| `ccb406aeacf133502de18b9421bc2dacaecbd099` | Session health, HTTP recovery, action guards and independent inbox/attempt cadence |
| `73c4da7f14b8c7f07009aa18dfbb816beff09527` | Observed retry repair with the original failing assertion and two timing variants |
| `a7ee19dc4edc96b35eaf9ffc27f2c7fa27afba97` | Shared Settings overview and matched traffic proof |

The representative E2Es fixed the required outside-in behaviors before
implementation and verified actual admission, delivery and projection. The
new journeys were run after the initial production changes. Mounted tests
own timing, held answers, freshness and individual action guards. Node
tests own machine sampling and same-response framing. The changed Settings
journey retains an explicit conditional fallback check on an empty catalog;
Intent Coverage will challenge that rewritten protection. The actual
before-and-after observer retained one stream per page and the candidate
used a single native sampling cadence. No supported code or proof correction
remains on the reviewed branch. The branch's applicable CI remained pending
at review.

Story-branch completion at `5f32ad4d1f38405881e4670489c1c5b72d190ff7`
reused the successful applicable CI at `a7ee19dc4edc96b35eaf9ffc27f2c7fa27afba97`
and confirmed observer shutdown. Intent Coverage caught a deliberately
unconditioned empty-catalog Settings fallback on the maintained held-header
assertion. The same case passed before and after restoration. No proof
follow-up is needed. Deferred process review recorded the verified startup
consumer omission under ODF-150 in `DearDough.md`.

### Reconcile integrated review-cue streaming

Trunk accepted the named review-cue sibling at
`c49ef4910e11701316d0ca6411083b945029cf5b` during wrap-up. Reconciled its
review-state event and release with the session notice and abort, preserving
its first review frame and ordinary Git confirmation on the same admitted
response. Preserved its fresh reread after terminal submission in the shared
overview, with machine notices still conditional. The combined wire test
observed all three frame kinds. Authored lint, Dashboard types, seven Node
cases, eight retained wire cases, 26 mounted cases and 13 one-worker E2Es
passed. See `sibling-merge-node.log` and `sibling-merge-browser.log`.

Repeated the 60-second comparison with both event types on the connection,
using the same fixture and counting machine frames by name. Both pages kept
one stream. There were zero overview GETs, seven machine frames (840 bytes),
15 native reads and a 248 ms observation-to-cue upper bound for the single
recorded transition. Evidence is `session-traffic-merged.log`.

## Execution complete

Product advice: Keep the existing priority order. The matched two-page
fixture proves the intended session traffic gain in isolation. Keep the
existing deployed dashboard traffic observation as the owner of whole-page
traffic validation after the other named suppliers integrate.
