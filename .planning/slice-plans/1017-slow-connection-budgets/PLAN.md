# Measure and guard Dashboard performance on slow connections

**Identity:** SEED-491#measure-and-guard-dashboard-performance-on-slow-connections

**Source:** [Slow-connection goal, evidence, scope and examples](../../seeds/SEED-491-measure-and-guard-dashboard-performance-on-slow-connections.md#measure-and-guard-dashboard-performance-on-slow-connections)

## Goal and scope

Give a roaming developer a comparison of time to useful work and data
consumption on the deployed Dashboard. Catch excess transfer while the
same work still succeeds. Deliver a reproducible, aggregate live comparison
in this plan and the execution handoff, with repeatable byte checks in CI.
Exclude upstream GitHub traffic, carrier estimates, tuning, persistent
telemetry and new UI. Server wait still contributes to elapsed time.

## Current decisions

- Count bytes crossing the browser connection once, by direction, using
  deltas across all Dashboard sockets including closed and still-open ones.
  A client-side loopback TCP counter on the existing authorized route can
  count chunk lengths without parsing content. Preserve origin, certificate
  checks, compression and access controls. Keep the server loopback-only.
  Include requests, headers, retries, framing and any TLS at that point.
  State where counting occurs and what is outside it (including IP, tunnel
  overhead and retransmits below TCP). Never extrapolate a carrier bill.
- Rank contributors per activity. Use in-memory browser metadata for asset
  classes, Board reads, Sessions, notes and other background traffic. For
  dedicated streams use socket deltas where attributable. Report unknown
  remainder and label decoded event or frame sizes separately. Never add
  those sizes to wire totals or attribute a multiplexed socket to one feed.
  Disable traces and captures. Retain no request URLs, identifiers, headers,
  credentials, screenshots, messages or bodies. Inspect saved output.
- PFE found partial counters. [boardTransfers](../../../dashboard/test-support/unchangedRecordsRefresh.ts)
  counts successful authenticated JSON payloads only. Keep its conditional
  update check. The [earlier browser study](https://github.com/terryyin/open-dough/blob/289c9636a/docs/maintainer/dashboard-traffic-baseline.md)
  missed uploads and some open streams. Reuse its categories. The terminal
  boundary already counts actual compressed frames. Extend that counter.
  Use one bidirectional window calculation for browser workloads. Keep
  measurement outside the shipped Dashboard.
- Follow [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  for published Board facts, local Session signals, SSE and WebSocket.
  [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  favors extending these owners. Under [ADR 0010 — Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md),
  success means comparable live costs and demonstrated regression detection.
  This measurement alone establishes no speedup.
- Follow [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  and [Plain Vitest for unit tests, Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Keep the independent byte observation beside the E2E journeys. Use the
  existing builders, Dashboard page objects and real preview. No new test
  support wrapper. Act on visible cues. Use backend Vitest for wire behavior.

## Decisive premises

Observed at `8253939f2` on 2026-12-20 in the owned macOS worktree, Node
24.21.0 after `npm ci --no-audit --no-fund`. On AC with 16 CPUs and ample
free memory, ran serially under `caffeinate -s -i`. Scratch edits removed.

| Consumer | Operation and result | Remaining boundary |
| --- | --- | --- |
| Live transport, slices 1–2 | `node --input-type=module` with Playwright Chromium, a loopback Node TCP pipe to a synthetic HTTP server and a cacheable script. Two visits requested the script once. An SSE message added 19 B before close. A 4,096 B echo with negotiated deflate added 27 B up and 23 B down after upgrade. With Playwright routing and reload, the script was requested twice. | `tailscale status --json` reported Running and online here. Only the developer's remote client can establish actual route, slowness, admission, counter coverage, cache behavior and safe interaction. Probe before calibration. |
| Browser workload, slices 3–5 | Disposable `e2e/observation/board-traffic.spec.ts`, `npm run --silent lint -- --authored && npm run --silent test:e2e -- --workers=1 board-traffic.spec.ts` passed. Routed the unread-report fixture's built preview through a loopback counting port, with stream slots free and streamServerEnv. Selected Story A, reloaded and saw the card again. Measured up/down B of 14,589/370,662 and 13,984/370,332. After at least four more SSE events (six observed) saw 662/53,306. Launched and saw Working, then blocked the synthetic host and saw Needs input with 702/3,062 more. | Proves feasibility. Outstanding opening reads and accelerated stream pace can distort idle. Separate phases and fix event counts before setting limits. This routed repeat cannot stand for a warm browser cache. |
| Existing routes, slices 3–6 | `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- agent-terminal-boundary && npm run --silent test:e2e -- --workers=1 board-opening-resources.spec.ts unchanged-records-refresh.spec.ts machine-session-stream.spec.ts` passed 7 backend and 6 E2E. Phone opened and deferred resources loaded on interaction. One added publication reached Recently done under 10,000 encoded Board JSON bytes. Sessions changed on existing streams. Two rounds of 50 redraws returned ordered output and echoes, 185,076 B ordinary and 17,428 B negotiated inbound. | These are baselines for the new guards. No existing case gets credit for detecting a new budget violation. |

## Outside-in proof

Slices 1–2 own the live observations. Arrange one opportunity on the
developer's slow remote client. Ask together for only the steps the executor
cannot perform, including local sign-in, the paired visits, idle interval,
observed state change and safe terminal round below. Use an existing approved
deployment and a disposable session. Do not issue work to a running agent.
Record date, build, browser/version, viewport, connection type, observed RTT
and effective throughput, direct or relayed path, cache and workload counts.
Keep comparable rounds on one build. Label any simulated comparison separately.
If the endpoint, access, safe session or slow link is unavailable, defer the
affected observations to that host's owner. If traffic bypasses the counter
or attribution is inadequate, stop dependent calibration and revise the
method. Never substitute a local pass. Reuse matching observations.

Slices 3–6 own the automated guards. For each, map the live contributor to
the fixture, record the workload size and measurement boundary, run the
unchanged workload repeatedly and explain differences from live. Derive
a fixed byte ceiling from the observed range with justified headroom
small enough to catch a representative excess. Keep the calibration beside
the assertion. Split browser cases by activity if the file grows past
250 lines. Keep shared counter mechanics separate from scenario steps. No CI timing, throughput or live connection criterion.
For each window, demonstrate a pass with delivery, then a failing run with
extra actual bytes and the same delivered result. Require activity, measured
bytes and limit in failure output. Also withhold the expected update to
show that cheaper broken delivery fails. Restore and rerun. Record exact
commands, setup, observed effects and results here. Avoid shipping faults.

### Run the live comparison

[live-cost.mjs](live-cost.mjs) is the probe for slices 1–2. Run it on a
remote client on the slow link, awake and on this branch after `npm ci` and
`npx playwright install chromium`. It opens its own browser window:

`node .planning/slice-plans/1017-slow-connection-budgets/live-cost.mjs --url https://<dashboard tailnet name>/ --connection "<kind of link>"`

It takes three cold and warm pairs, an idle minute, a Sessions window that
waits for a real state change, then asks for the disposable session's terminal
to be opened and typed into for a minute. It saves aggregate figures in
`dashboard-live-cost.json`, also when a later step fails. That file holds no
URL, identifier or text. Its `path` says direct, relayed or `LOCAL`.

It counts TCP payload in both directions across all sockets at a loopback
pipe on the client, TLS and HTTP/2 framing included. IP and TCP headers,
retransmits and tunnel overhead are outside it. The browser's own encoded
response sizes rank the contributors and are kept apart.

Checked on the deployment host against the deployed Dashboard on 2026-12-20.
This is no slow-link result. One HTTP/2 socket carried everything. Of four
pairs, cold visits took 1.5–1.7 MB down and warm ones 0.75–0.84 MB, with
scripts about 340 kB cold and under 100 B warm. Sessions reads were about
450 kB in both. Browser figures left 1–6% of received bytes unattributed
(TLS and framing). A quiet minute took 78 kB in total, mostly CI status and
settings, Board reads and images. The state-change and terminal windows have
not been observed there.

Slices 3–6 proceed before that run. Their calibration uses repeated fixture
runs and the contributors above. Slice 2 then compares them with the live
figures and revises a workload that misses a major live contributor.

Slice 1 used 33.6 active minutes. Its estimate left out building the probe.
Only the owner-operated observation remains.

## Story obligations

### G1. Live slow-connection comparison awaits a remote client
Reported: slice 1 — "The deployment host can only check the method; no remote client on a slow link was available to the executor."
Story clause: "Measure the deployed Dashboard from one visible browser tab on a real slow Tailscale connection."
Disposition: return

## Ordered slices

### 1. Compare a cold Board with a warm refresh on the real link

Type: Behavior
Status: planned

Behavior: On the remote client, open a project with queued work from a
fresh browser cache, then reload normally with the cache enabled and intact.
Show how long and how many bytes each visit costs.

Proof: First probe the authorized path and isolate one visible tab. Verify
a known response advances the counters, including upload, and check cache
hits or revalidation. From navigation start measure through the first
readable, actionable Backlog card. Immediately select it and confirm the
Highlight. Record time to usability separately from transfer through the
opening reads settling. Account for late assets without waiting for SSE
closure. Compare the same cutoffs on reload, with up, down, total and
ranked categories for each. Repeat a pair if the build or workload changed.

### 2. Compare the cost of staying connected

Type: Behavior
Status: planned

Behavior: On the same connection, separate the ongoing cost of an idle
Board from watching a changing Session and interacting with a terminal.

Proof: Probe a live event and an authorized terminal exchange for counter
coverage. Take non-overlapping visible windows of at least a minute each.
Start idle after initial reads. Open Sessions and observe a real state
transition. With the terminal attached, send harmless input to the agreed
disposable target and see its output. Record setup costs separately, include
concurrent Board traffic in each total, and note event, transition and
interaction counts. For each window report elapsed seconds, up/down bytes,
total and rates (bytes × 60 / elapsed seconds) and the largest contributors.
Check that stream deltas accrue before disconnect and the categories
reconcile within their stated boundaries. Repeat only a contaminated or
missing interval. Give the developer the paired visit and rate tables.

### 3. Catch expensive Board visits

Type: Behavior
Status: done

Behavior: Opening and revisiting a fixed published Board gives a selectable
card within separate transfer limits.

Proof: In `e2e/observation/board-traffic.spec.ts` use publishOrigin,
openUntilRead, selectStory and reloadUntilRead with the observed counter.
Count assets and dynamic reads through settled responses. Label the routed
reload as a repeat with interception. Budget repeat dynamic reads separately
using the response-size observations for completed requests alongside the
whole-connection cap so re-fetched scripts cannot hide growth. Keep the existing one-publication
delta check distinct. Exercise excess asset and repeat data independently.
Close sockets on success and failure. Run the browser command below.

Delivered: [board-traffic.spec.ts](../../../e2e/observation/board-traffic.spec.ts)
caps each visit at 470,000 B (15 runs, 438,593 to 438,961) and the reload's
data reads at 9,200 B (8,276 to 8,280). The browser command passed 7 tests.
Scratch faults, since removed: an extra script on either visit (about
572,700 B), all data reads repeated (16,554 B) and only the largest repeated
(9,476 B) each failed their own limit. A withheld card failed the card check.
Fixture data reads are about 8 kB against about 450 kB of Sessions reads
locally on the deployment, so this guard does not cover growth with a long
session history. The existing one-publication delta check does, for updates.

Learning: start an idle window after `ConnectionMark.shows("connected")`. The
first stream message fetches a 52.5 kB animation.

### 4. Catch excessive idle transfers

Type: Behavior
Status: done

Behavior: A settled, unchanged Board continues to receive confirmations
without repeatedly paying for full state.

Proof: In the same E2E family start after opening reads and initial stream
messages. Advance controlled page checks and count a fixed number of
unchanged revision responses, separating named events. Snapshot at the
last required response before assertion polling can add traffic. Verify the original
card remains and fresh confirmations actually arrive. Include background
HTTP and ongoing SSE traffic in the byte check. Use event boundaries and
controlled ticks, never a timed minute in CI. Demonstrate excess repeated
data on the open connection. Run the browser command below.

Delivered: a quiet minute of four checks, each with one unchanged
confirmation, stays under 5,400 B. Seven runs each took exactly 4,844 B. The
test releases the server's origin checks one at a time, so no uncounted
confirmation reaches the window. Scratch faults, since removed: 1,200 B more
per message (9,684 B) and one repeated settings read (5,685 B) failed the cap
with the same delivery. Withheld confirmations failed delivery. Repeating the
opening Board reads failed by the 30 s timeout, with no byte figure.
The local quiet minute on the deployment took 78 kB, mostly CI status, Board
reads and images, which this unchanged fixture does not send.

### 5. Catch expensive session changes

Type: Behavior
Status: done

Behavior: Monitoring an existing working Session through Needs input and
back to Working updates the Board and Sessions sidebar within budget.

Proof: Reuse machine-session-stream's launchedStory and synthetic host
transitions in the measured single-tab journey. Start after Working has
settled. Verify each card and sidebar state, live event and resulting
read before advancing. Count the whole exchange, including repeat requests.
Distinguish excess update bytes from a lost transition with the two faults
above. Run the browser command below.

Delivered: [session-traffic.spec.ts](../../../e2e/observation/session-traffic.spec.ts)
caps Working to Needs input and back at 7,200 B. Six runs each took exactly
6,622 B. Origin checks are held so Board confirmations stay outside the
window. Scratch faults, since removed: an extra Sessions read (9,113 B), a
replayed read (9,807 B), a read answered unchanged (7,614 B) and padded events
(9,042 B) failed the cap with both states shown. A lost first or second
transition failed delivery. Excesses under 578 B pass. The fixture has one
Session, so cost that grows with a long Sessions history is not covered.

### 6. Catch expensive terminal exchanges

Type: Behavior
Status: done

Behavior: A fixed sequence of terminal redraws and keystrokes stays within
budget while preserving ordered output, controls and input echoes.

Proof: Extend `dashboard/backend-tests/terminals/agent-terminal-boundary.spec.ts`
at the real WebSocket upgrade. Use typed TerminalMessage input, the existing
synthetic PTY for fixed output chunks and socket bytesWritten and bytesRead
deltas from attached readiness through the last echo. Bound negotiated
traffic and preserve the ordinary comparison. Report setup and background
Board costs only in the live comparison. Show a larger transmitted exchange
fails the cap and a missing echo fails delivery. Run the terminal command.

Delivered: two rounds of 50 redraws and one key took exactly 38 B up and
17,428 B down in five runs. Caps are 50 B up and 18,300 B down, the latter
with 5% for another platform's zlib. The terminal command passed 7 tests.
Scratch faults, since removed: an extra 40 B frame per server message
(21,712 B), one uncompressed redraw (19,088 B) and an extra frame per key
(130 B up) failed the caps with delivery intact. A missing echo failed
delivery. Excesses under 872 B down or 12 B up pass. No live terminal figure
exists yet to compare with.

## Local gates and review

Follow [AGENTS.md](../../../AGENTS.md) and the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Check load and `pmset -g batt` before long macOS checks. Run fully awake
on AC under `caffeinate -s -i`. Recheck test-entry selection before editing.
Keep default timeouts. Use the focused commands for affected owners.

- Browser — `npm run --silent lint -- --authored && npm run --silent test:e2e -- --workers=1 board-traffic.spec.ts board-opening-resources.spec.ts unchanged-records-refresh.spec.ts machine-session-stream.spec.ts`
- Terminal — `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- agent-terminal-boundary`

Check affected importers, types and runner discovery for new files.
Use independent refactor review, selective formatting, guarded commit
and delivery, then observe required CI. Keep each slice within 15 active
minutes. Live observations share one client setup. Browser cases share
one counter and differ by trigger and stopping cue. Terminal framing has
its own existing socket boundary.

Slice-plan refinement was unnecessary. Each slice has one comparison or
workload and its own observable proof. The first two slices bound the
owner-operated probes. Review found no remaining slice-specific concern.
