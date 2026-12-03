# Shrink the Sessions overview response

**Identity:** SEED-457#shrink-the-sessions-overview-response

**Source:** [Shrink the Sessions overview response](../../seeds/SEED-457-dashboard-traffic-follow-ups.md#shrink-the-sessions-overview-response)

## Goal and scope

Development shows current session status and Recently done sessions while
transferring at least 50% fewer encoded overview bytes per distinct newly
announced revision, with no increase in overview requests per revision and
each change reaching the page within the existing refresh cadence. Keep the
small unchanged answer and give a viewer without a usable base its complete
current overview. The sibling owns stream recovery after redeploy, the
`ci-follow-up` disposition and shared evidence cleanup.

## Outside-in proof

| Promise | Slice | Observation |
| --- | --- | --- |
| A usable deployed before window with session changes | 1 | 300 seconds of the settled Development view with Recently done sessions expanded, one held stream, stable deployment and trunk, and a timeline from revision notice to rendered cue |
| A current session change costs less to transfer with a usable base. A current or unusable revision gets the appropriate unchanged or full answer | 2 | Backend request through the admitted Sessions HTTP boundary, with gzip bytes and the complete reconstructed answer checked against a simultaneous full read |
| A warm page follows sessions into and out of its visible listings, and a cold or out-of-date page recovers | 3 | Browser-mode checks send a revision notice, exercise the real HTTP reader and observe rendered open and Recently done rows. Retain action/fresh-read and stream scope checks |
| The deployed candidate meets the agreed byte, request and freshness criteria | 4 | Matched candidate window and calculation from both captures |
| A recurring `ci-follow-up` 503 is available to the sibling | 1, 4 | Record status and redacted diagnostic body if observed, or record its absence in each window |

## Slices

### 1. Capture a comparable Development baseline

Type: Behavior
Status: done
Estimate: 10–15 active minutes

Behavior: With the current deployed Development page settled and Recently done
sessions expanded, capture a 300-second window with the stream continuously
held, no deployment or trunk change, and observable session changes.

Use the [previous observer's method](../../../docs/maintainer/dashboard-traffic-baseline.md#how-it-was-measured).
Run a scratch Playwright Chromium/CDP observer from the owned worktree and
record page visibility, viewport, session population, change class, origin
trunk and active deployment SHA at both boundaries. Identify the active
deployment via the listening process's cwd and correlate the in-page trunk
events. Follow the same warm, visible view in both runs. Use naturally
occurring changes on the watched machine and capture the session cue or
membership seen after the changed reply, with timestamps. Record any
superseding event so the capture cannot attest a skipped revision as applied.
A measured comparison needs changes far enough apart to observe each one's
effect, and comparable change classes and session populations in both runs.

Record all overview GETs, including recovery requests, request and response
revision, CDP `loadingFinished.encodedDataLength` and decoded size, new
`machine-sessions-revision` events, and when each revision's expected status
or listing cue reaches the page. Exclude startup warm-up from both windows.
Preserve the interval's failed or incomplete reads and any `ci-follow-up`
503 diagnostic body with private values redacted. Keep raw captures outside
the checkout and retain evidence needed by the sibling in the plan or under
the shared baseline's existing home before closure.

Proof: Retain the observer command and settings, the timed event-to-row
observations, revision and byte counts, and the capture location. Summarize the
changed payload by compressed and decoded size and which overview parts
changed. This is the early probe for deployed conditions and the expected
benefit of sending only changes. A window preempted by a redeploy, trunk
movement, absent changes or unobservable freshness cannot establish the
baseline. Retry under matching conditions if available. If the expected
savings path is contradicted or no valid baseline is obtainable, pause the
dependent slices and record the evidence.

Execution evidence (2026-12-02 22:16:50–22:21:52 UTC, accepted as the
baseline):

- Observer: `node .overview-observer.mjs <outDir> 300` (scratch, worktree
  root, `env -u NO_COLOR -u FORCE_COLOR caffeinate -s -i`), headless
  Chromium 1400×900, `/?project=open-dough`, Sessions sidebar open and Recently
  done sessions expanded (20 rows, 6–7 open), prior settle rule, then 300 s.
  CDP `Network.*` plus a MutationObserver on the sidebar rows. Raw capture
  and bodies: `~/.claude/jobs/6e6f6bc3/tmp/before1/` (job-scoped).
- Conditions: page `visible` at both ends; listener pid 29937 on deployment
  `0dfa587f11b9` throughout; one stream held all 300 s. **Origin trunk moved**
  `0cc4c9bf` → `2281e356` → `8cc12199` → `cb7f741f` → `7bedd0ee`
  (stream `message` `changed: true` from 19.7 s). Trunk then took a commit
  every 0.5–2 minutes, so no quiet 300 s window was available.
- Overview: 23 GETs (22 full, 1 unchanged), 15,970,000 B encoded total
  (full answers 725,601–726,710 B encoded, 3.65 MB decoded); 34
  `machine-sessions-revision` events, 31 distinct new revisions; 0 failed
  overview reads. Most reads followed a notice within 1 s.
- Changed parts between consecutive full answers: 0–2 of 1,636 records
  (2 additions, 0 removals, order never changed) plus some of `attempts`,
  `starts`, `keptStarts`, `workspaces`, `historyRevision`. Changed records
  and changed other fields alone gzip to 449–4,403 B per reply (>99% less),
  so the savings path holds.
- Freshness: every announced revision reached the page. `e08dc3ff` was
  first announced at 198.2 s and the 198.3 s full read returned it. The later
  notices repeated the held revision (body checked in slice 3).
- `ci-follow-up`: 4 × 503 alternating with 4 × 200; each 503 body was
  `{"error":"The operation was aborted"}`.

### 2. Serve a smaller overview to a viewer with a usable revision

Type: Behavior
Status: done
Estimate: 10–15 active minutes after the baseline confirms the benefit

Behavior: A capable overview caller holds a supported base revision. A changed
session makes a new observation available. One GET returns the target revision
and enough information to reconstruct that complete ordered overview with
less encoded data on a representative small change.

Reuse `SessionsAnswerFragments` for digests and `MachineSessionObservation`
for ownership of the shared observation. Start with current and one preceding
distinct overview revision. Repeated confirmations do not displace the
previous distinct base. Use the session identity for additions, updates,
removals and ordering, and reuse the existing typed representation for changed
overview facts, including attempts and `historyRevision`. Derive the diff
from the same observation as the full answer. A caller holding the current
revision gets the unchanged answer. An unknown or unavailable base or an
existing reader without the new capability gets the full answer through
the existing negotiation. Carry the change representation in a shared
validated wire contract and keep the existing scoped readers.

Proof: Extend backend proof at `sessionsRequest` →
`MachineSessionObservation.answerFor` → the HTTP answer writer using typed
`MachineSessionsReading` inputs supplied through the observation callback.
Read a full base and then a change from an input which includes retained done
records and produces a revision change. Compare reconstructed ordered records
and facts with the same revision's full answer, covering replacement and
membership/order changes. Measure the encoded response size from the writer
and exercise unchanged, absent and unknown bases and a legacy request with a
known base. Preserve existing gzip and fresh observation coverage.

Execution evidence: a capable read sends `x-open-dough-sessions-changes`
(`dashboard/src/machineSessionsRevision.ts`). The changes answer is
`{revision, base, records, order, fields, dropped}`
(`dashboard/src/machineSessionsChanges.ts`, shared `reconstructedOverview`,
`undefined` on any mismatch). `order` uses runs of base positions plus keys
the base lacks. The response decision lives in
`dashboard/server/machineSessionsAnswer.ts`. The changes answer is sent
without gzip. History and scoped readers stay full-only. Proof:
`agent-launch-sessions-changes.spec.ts` covers replace, add, remove and
reorder against a simultaneous full read, at under a fifth of the gzip size
with 201 records. It also covers unchanged, absent and unknown bases, a
legacy reader and repeated confirmations. The focused run (lint, Dashboard
typecheck and 5 specs, 32 tests) and the whole `backend-tests/sessions`
folder (316 tests) passed.

### 3. Apply smaller answers in the open Development page

Type: Behavior
Status: done
Estimate: 10–15 active minutes

Behavior: A visible Development page holds a successfully decoded overview.
After a changed stream notice it uses the same overview read to reconcile the
rows. With a missing, invalidated or unusable base it recovers a complete
overview and resumes following changes.

Decode and apply the compact answer against the last accepted HTTP snapshot
in the overview reader. Keep that snapshot separate from page overlays for
optimistic actions and scoped retained details. Reuse the page's existing
request/abort and action invalidation, including its rejection of
superseded bases. Give the page the ordinary reconstructed full-answer shape
and preserve the existing live scheduler and merge rules. If reconstruction
cannot be trusted, ask once for a complete answer with the same freshness
and cancellation context before accepting a new base.

Proof: In Chromium Vitest drive the owning overview reader and rendered
session rows through a controlled revision source and real Sessions
fetch/validation with a controlled HTTP response. Assert the held revision
and request count, unchanged rows, a status/membership change, once-only full
recovery from a mismatched base, and subsequent convergence. Preserve existing
coverage for burst coalescing, silence and fallback, fresh read and in-flight
action invalidation. Run the held-revision and Recently done E2E journeys to
cover the admitted endpoint, including scoped inspection of a retained row.

Execution evidence: `dashboard/src/machineOverviewSnapshot.ts` keeps the
reader's last accepted HTTP overview apart from page overlays. It sends the
capable header only when the held revision matches that overview, rebuilds and
validates the full answer, and on an unusable base re-reads in full once.
`machineOverview.ts` is unchanged. Proof: the Chromium Vitest
`machine-session-stream-changes.spec.ts` covers the capable header with the
held base, a status change, once-only recovery, convergence and leaving the
active card. Its three cases and the existing stream and fallback specs
passed (8 tests). The E2E held-revision, done-listing, retained-history and two-page
stream journeys passed (4 of 4). Gap: Vitest does not observe arrival in
Recently done, and slice 4's deployed rows observe it. Learning: E2E spec
paths are relative to `e2e/`. CI repair (run 46990139566): test observers of raw
`/__agent-launch` bodies read both answer forms through
`dashboard/test-support/support/overviewAnswerFacts.ts`.

### 4. Verify the deployed candidate transfers less

Type: Behavior
Status: done
Estimate: 5–10 active minutes plus observer and deployment waits

Behavior: The normal Dashboard watcher is serving a trunk revision containing
slices 2 and 3. The matched 300-second observer run shows at least 50% fewer
encoded overview bytes per distinct new revision without more requests per
revision, and each announced change reaches the page within the before
refresh cadence.

Proof: Reuse slice 1's observer, settings and comparison rules. Record the
accepted implementation SHA and the served SHA, verify their ancestry, and
record both actual counts and normalized values with the per-change timing.
Retain any `ci-follow-up` 503 evidence using the same rule. A failure to meet
the target or a non-comparable window leaves the improvement unproved. Record
why and reassess based on the captured observations.

Execution evidence (landed `58208f3c`, served by deployment `58208f3c0544`;
same observer and settings; raw captures `~/.claude/jobs/6e6f6bc3/tmp/after1/`
and `after2/`):

| Window (UTC) | Deployment / stream | New revisions | Overview GETs | Encoded B | B per revision | GETs per revision | Notice → answer |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Before 12-02 22:16:50 | `0dfa587f11b9`, held | 27 | 23 (22 full, 1 unchanged) | 15,972,902 | 591,589 | 0.85 | ≤0.95 s; 5 superseded within bursts |
| After 1 12-03 04:22:53 | `58208f3c0544`, held | 4 | 4 changes | 16,976 | 4,244 | 1.00 | ≤0.13 s, none missing |
| After 2 12-03 04:29:24 | `58208f3c0544`, held | 1 | 1 changes | 2,366 | 2,366 | 1.00 | 0.12 s |

- Bytes per new revision fell 99.3%. Change classes match: one record plus
  `workspaces` or `historyRevision`. No full or recovery read occurred after.
- Requests per revision rose from 0.85 to 1.00. The before window's revisions
  came in bursts (13 of 26 gaps under 3 s), so the unchanged scheduler read
  one answer per burst. The after windows had no bursts and fewer open
  sessions (3 vs 6). A busier matched window was not available.
- `ci-follow-up`: after 1 had 2 × 503; after 2 had no read.
- Terry (2026-12-03) accepted the request criterion as met: the scheduler is
  unchanged, no recovery read occurred, and 1.00 matches one read per
  unburst revision.

## Current decisions

- Execute in Story Branch Mode (the established start). Run slices 2–3 on
  the story branch, land through Dough Land, then run slice 4 once the normal
  [Dashboard watcher](../../../scripts/watch-dashboard.mjs) serves the landed
  revision, before wrap-up. Confirm the actual serving revision. This
  comparison does not require a tagged release.
- Comparable windows (Terry, 2026-12-03): both windows require a stable
  deployment and a held stream. Trunk movement is tolerated because overview
  reads follow only `machine-sessions-revision` notices.
- Freshness: slice 4 judges each announced change against the 15 s refresh
  cadence. The slice 1 "unread revision" turned out to be a repeated
  confirmation of the held revision (slice 3 evidence).
- One representation, with full and compact views of the same observation.
  [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  keeps the local session evidence and SSE boundary in place.
  [ADR 0010 — Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
  owns the pre-agreed comparison.
- Follow [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Keep delta construction and reconstruction at their typed boundaries with
  focused Vitest proof. Extract the server response decision and browser
  snapshot reconstruction along those seams as needed to keep
  `machineSessionObservation.ts` (247 lines) and `machineOverview.ts`
  (250 lines) within the 250-line limit.

## Decisive premises

| Consuming operation | Observation at preparation | Result and remainder |
| --- | --- | --- |
| Overview negotiation and fresh/scoped behavior at the local HTTP boundary, then named revision delivery | At `5a5a2689c`, `npm run --silent test:dashboard:backend -- agent-launch-sessions-unchanged.spec.ts agent-launch-sessions-encoding.spec.ts agent-launch-sessions-fresh.spec.ts machine-session-revision-wire.spec.ts` | 23 passed. Current, stale and audience-specific answers, gzip/plain encoding, fresh demand and delivered stream frame are observed. Slice 2 adds discriminating proof for the proposed answer shape |
| Live notice reconciliation and action freshness in Chromium | At `5a5a2689c`, `npm run --silent test:dashboard:frontend -- machine-session-stream.spec.ts machine-session-stream-fallback.spec.ts` | Five passed. The displayed status changes, retry uses the held revision, bursts coalesce, and the action/fresh read races retain their expected view. Slice 3 owns exercising compact HTTP responses through the actual reader |
| Deployed observer and matched exposure | The [prior run](../../../docs/maintainer/dashboard-traffic-baseline.md#interval-1-development-with-recently-done-sessions) on Dec 2 observed visible Development, 20 expanded rows, HTTP/SSE bytes and two full replies over 244 uninterrupted seconds. A local Playwright Chromium launch and CDP `Network.enable` completed at `5a5a2689c`. The port 4173 listener cwd showed a pinned deployment directory for `6470fd59f3ba` at preparation | The current profile's settled 300-second run and ability to correlate changed revisions with rendered cues are still unobserved. Slice 1 is the early probe. Slice 4 repeats it after actual candidate activation |

## Local verification

Apply the installed MakeMe and page-object selectors before changing tests.
Run `npm run --silent lint -- --authored` before focused proof. Use the
backend and frontend runners above, adding the reached listing/history and
reconstruction specs. Run `npm run --silent test:e2e --` with
`agent-launch-held-revision-after-action.spec.ts`,
`agent-launch-done-listing.spec.ts` and
`agent-launch-retained-history.spec.ts`. Trace changed contracts with the
[consumer-trace procedure](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace).
Include the Dashboard typecheck for shared TS contract changes. Use default
test timeouts. Run long local checks and observer windows on the awake Mac
on AC power under `caffeinate -s -i`. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Concern evidence

A refinement pass was unnecessary. The deployed before and after observations,
opt-in wire behavior and page adoption each have distinct proof boundaries.
The two implementation slices share one typed representation, and slice 1
owns the deployment and payload premises before dependent changes. The
review found no remaining slice-specific concern outside that early probe.

## Execution complete

Product advice: no change to current priorities. The overview no longer
dominates Development traffic. Before wrap-up removes the shared traffic
baseline (`docs/maintainer/dashboard-traffic-baseline.md`), decide whether to
keep its three remaining, unqueued candidates:
- Board re-reads only what a trunk change touched (about 1.8 MB per two
  commits).
- An unchanged answer or stream revision for the 15 s story notes poll
  (about 149 kB per 300 s).
- Skip Taken-branch re-reads when the head did not move (about 113 kB
  repeated).

Recommendation: keep them as one short candidate list in SEED-457's starting
evidence rather than as stories. The review found no correction. Process
review is deferred into wrap-up behind its Intent Coverage check, because this
work loosened existing assertions in
`agent-launch-sessions-encoding.spec.ts` and rewrote the Sessions observers in
`agent-launch-host-switch-fresh.spec.ts`.
