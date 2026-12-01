# Read only the history the dashboard needs

**Identity:** SEED-337#read-only-the-history-the-dashboard-needs
**Source:** [Story](../../seeds/SEED-337-dashboard-history-reads.md#read-only-the-history-the-dashboard-needs)

## Goal and scope

Make Recently done sessions and Project Intent's CI status usable with a
smaller initial transfer. Keep session review, reports, follow-up and launch
reconciliation usable. Keep the measured CI history, gaps and prior-build
figures readable before evidence arrives. Fetch evidence for the session,
attempt, chart entry or history under inspection.

The machine overview still supplies compact listings for other Board and
sidebar consumers. Session observation scheduling and retention, CI collection
and reference calculations, and the existing selected-story and scoped CI reads
stay outside this delivery. A same-data local comparison owns the improvement
proof. Deployed traffic observation belongs to [SEED-338](../../seeds/SEED-338-observe-dashboard-traffic.md#observe-dashboard-traffic-after-optimization).

## Architecture and reuse

Follow [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution),
[ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
and [ADR 0010 — Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md).
Retained sessions and CI observations stay machine-local. Preserve published
story and session links, source identity and the distinction between unavailable
evidence and a negative result. Work across the existing read boundaries with a
shared typed contract for each projection.

| Responsibility | Existing owner and decision |
| --- | --- |
| Session listings and range | Reuse `sessionListing` from the normal machine overview, `RecentlyDoneSessions` and `recentlyDoneSessionsRange`. Reveal from data already held. The range uses the oldest reached session key alongside its requested count. Keep the completed-story and review-cue readers on listing facts and their existing sources. |
| Retained session and attempt | Extend the typed sessions read behind `sessionsAdmission` and `MachineSessionObservation` using the existing session host and ID, attempt ID, and retained records. Preserve existing observation reuse and legacy audiences. Keep `withRetainedDetail` semantics so an older detail answer can supply only omitted fields of a still-present session. Preserve report and review readers at their own boundaries. The existing attempt-change wait tells the browser to reread and its optional observation depends on the live owner. Reconciliation also needs the kept attempt after the owner leaves. Ask for that attempt through the retained read boundary. |
| CI chart and summary | Extend `performIntentCiHistoryRead` and the negotiated glance projection. Reuse the collected history, ordered window and `PriorBuildFigures` from the existing reference. Keep the inspected measure and gap vocabulary. Preserve the default project answer for already-open clients. Use existing date, gap, timing and provenance vocabulary in the chart. |
| CI evidence | Reuse the existing build attempt and gap identities, evidence components and reference membership. Scope an evidence answer to the source and the shown history observation. Reuse stable comparison and revision patterns where they fit. A changed or unavailable window can request a refresh while the last confirmed chart remains readable. Use the chart's explicit `onChoose` action to inspect one entry. Ordinary pointer and keyboard focus still read the compact mark. |

Apply the North Star's [direct testability](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
[plain Vitest boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
and [prompt UI actions](../../NORTH-STAR.md#act-as-soon-as-the-page-allows).
Use typed Node handlers and mount the smallest owning view with narrow read
inputs in Vitest Browser Mode. Reuse existing data builders and add zero
test-support wrappers. The CI order and published review readers retain their
existing published source inputs under the [shared Git refresh direction](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).

Expected edits near the size limit at the baseline include
`intentCiHistoryRead.ts` (250 lines), `landedCiHistory.ts` (246),
`SessionEntry.tsx` (243), `agentLaunches.ts` (239) and
`machineSessionObservation.ts` (237). Put typed projections beside the domain
contracts and detailed evidence rendering beside its owning disclosure. If the
wiring grows beyond the [size check](../../../Distribution/src/skills/dough-post-change-refactor/references/refactor-checks.md#file-size),
keep CI read admission separate from history calculation and keep retained
session demand separate from overview scheduling and action state. Preserve the
typed read callers and prove each extraction through the consuming slice.

## Decisive premises and baseline

Baseline at `fa486172ab3d`, 2026-12-01, in the preparation checkout on macOS
with AC power, Node 24.21.0 and installed dependencies from the matching
project lock. Commands A–E below use the actual production entry points
configured by each runner. New narrower request behavior is proved in the
slices.

| Consuming operation | Observation and result |
| --- | --- |
| The machine overview and retained-history reader see distinct session and attempt records. | A passed 5 session cases. The overview carried compact Done listings and attempts needing attention. History carried full Done entries and settled attempts, with its own revision. Marking a session Done changed the history revision. |
| Sidebar expansion and scrolling consume the existing ordered listings. | B passed 7 session cases. The over-capacity fixture revealed 20, 40 and 45 rows, preserved the range across collapse, project change and refresh, and moved focus off a removed row. A failed bulk history request left the current list usable. A held detail answer preserved the Needs review cue on receipt. |
| Full project history and the existing compact readers use compatible measure and evidence semantics. | A passed 4 CI cases. The named Project Intent read yielded retained CI time without runner waits, and the previous client read wall time from the default contract. The Done and scope glance routes omitted reference membership and run links while preserving dated measurements, typed gaps and figures. B passed 4 Project Intent cases. The chart rendered its real date span and order, empty and gapped histories, and keyboard evidence with a run link. |
| A production-scale request reaches compressed and conditional session transport. | C passed. The seed had 1,005 records and 1,034 attempts. The initial overview was 314.0 kB gzip of 2.07 MB JSON, the first full retained history was 1,194.8 kB gzip of 9.86 MB JSON and took 169 ms, and both held-revision replies were 96 B. These are wire timings, with browser first-useful-view timings owned by the paired replay. |
| A settled launch drops out of the overview and the requesting page follows it. Existing retained detail also reaches the browser through the local boundary. | D passed both Chromium journeys on the first attempt. The requesting page opened its native session with keyboard focus after the other page reconciled and the attempt left the overview. The retained-history journey saw gzip on disclosure, no read without demand and another read on demand after the revision changed. |
| The existing CI fixtures reach the authenticated Project Intent view and its reference evidence with locally kept data. | E passed all four Chromium cases on the first attempt. It rendered the timing-basis difference and hollow gap with evidence, and kept the prior-build evidence, slow exclusion and selected change after service restart. The paired replay still owns the byte counts and timings. |

Commands use the repository root.

```sh
# A
caffeinate -s -i npm run test:dashboard:backend -- backend-tests/sessions/agent-launch-sessions-history.spec.ts backend-tests/intent/ci-history-slim-response.spec.ts backend-tests/intent/ci-history-measure-compatibility.spec.ts backend-tests/intent/ci-history-glance-compatibility.spec.ts --workers=1
# B
caffeinate -s -i npm run test:dashboard:frontend -- frontend-tests/sessions/agent-launch-retained-history.spec.ts frontend-tests/sessions/recently-done-sessions-sidebar-mount.spec.ts frontend-tests/intent/intent-ci-wall-time-history.spec.ts frontend-tests/intent/intent-ci-wall-time-history-evidence.spec.ts --workers=1
# C
DOUGH_SESSIONS_REPLAY=1 caffeinate -s -i npm run test:dashboard:backend -- backend-tests/sessions/sessions-replay.spec.ts --workers=1
# D
OPEN_DOUGH_E2E_PROOF_RECORD=/tmp/dough-history-refinement.aDVj1m/e2e.json caffeinate -s -i npm run test:e2e -- e2e/launches/agent-launch-ad-hoc-resolved.spec.ts e2e/sessions/agent-launch-retained-history.spec.ts --workers=1
# E
OPEN_DOUGH_E2E_PROOF_RECORD=/tmp/dough-history-refinement.aDVj1m/ci-e2e.json caffeinate -s -i npm run test:e2e -- e2e/intent/intent-ci-measure-history.spec.ts e2e/intent/intent-ci-prior-build-average.spec.ts --workers=1
```

## Outside-in proof and consumer trace

| Changed surface and consumers | Proof and disposition |
| --- | --- |
| Expand, reveal, select and refresh sidebar listings through `SessionsSidebarOptionalSections`, `RecentlyDoneSessions`, the link lookup and the review-status reader. | Extend the sidebar mount family to record zero retained reads across reveal with delayed or absent detail. Run the reached-range, project selection, completed-story link and review-cue cases. Update the existing retained-history E2E expectation for list expansion, preserving the still-applicable inspector and wire checks. Slice 1 owns this. |
| Accepted attempts through `useAskedLaunches`, `useLaunchAttempts`, startup reconciliation and launch callbacks. | Prove exact ID filtering, missing and unreadable results at the typed backend boundary. Drive a page-owned acceptance through a later overview that omits it. Assert the targeted request and observable delivered session or recorded problem. Keep the real two-page ad hoc journey in D as a transport and lifecycle witness. Slice 2 owns this. |
| Retained session demand from `SessionEntry`, `PageFrame`, `FollowUp` and the page history owner. Listing data also feeds `storySessions`, Board placement and selection. | Follow each detail field to its consumer before removing the shared bulk trigger. Prove exact host and ID, no unrelated records or attempts, and absent, deleted or unavailable records through the backend handler. Mount the owning inspector and follow-up with compact data, held scoped replies and retries. Prove stale detail cannot resurrect removal or overwrite fresh listing facts. Run the final-report, review-cue, completed-story link and follow-up inputs reached by the change. Update D's retained-history test to observe the scoped wire. Slice 3 owns this. |
| Project CI history from the authenticated adapter to `useIntentCiHistory`, chart and Builds and evidence. The read boundary also serves older project callers, Done and scoped readers. | Prove scope and payload via the typed handler against measured builds, pending and final gaps and mixed provenance. Prove the chart and summary render before the evidence request, then expose run links, membership and median on disclosure. Confirm the existing compatibility cases in A and run the Project Intent gap, evidence and prior-build suites that read the changed output, including the paired E2E measurement journey below. Slices 4–5 own this. |

Before changing each surface, list the affected test consumers, including
helpers and E2E tests driving the HTTP sequence. Run the reached tests and
record the command, setup, result and gap disposition with that slice. Retain
unit proof of detailed rules and E2E proof where the real wire, native worker
or full app is needed. Preserve test intent when replacing assertions for the
old eager read.

## Ordered slices

Execution continues the published Take `b94adba5d` for Rina-chan on
`codex/read-only-the-history-the-dashboard-needs` in Story Branch Mode,
with `origin/main` as the integration target. Start revision `7236ce2e5`.
Publisher `dashboard-territory.local-open-dough`. The worktree is
`.worktrees/read-only-the-history-the-dashboard-needs`.

### 1. Recently done sessions opens and reveals rows from the overview

Type: Behavior
Status: done
Behavior: With a compact overview holding more than a screenful of retained
sessions, expanding or scrolling the section shows the same rows, links and
review cues with zero retained-history reads. A refresh keeps the reached range
and focus behavior.
Proof: Sidebar mount and retained-history transport journey per the trace.
Capture the same-data browser baseline for both views before any product edit
using the measurement procedure below. The existing detail-read paths carry
inspection until slice 3.

Observed in mounted Chromium. A held overview supplies 45 retained listings.
The range test reveals 20, 40 and 45 in order, preserves the reached range
and cross-project selection, and moves focus from a removed row after
refresh. Its held history reader records zero calls. The reached link and
review-cue tests resolve older rows from their published sources, and a
separate held inspection read preserves the visible review cue on receipt.
All 19 mounted cases passed. The local dashboard E2E observed zero history
reads on expansion, gzip history on explicit Board inspection, revision
reuse, the linked completed story, and the retained final report. Both E2E
specs passed. Inspection keeps its existing reader through this slice.
The retained-history E2E alone passed again after the independent review
made warm reopen wait for the browser to consume the first response.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:frontend -- frontend-tests/sessions/recently-done-sessions-sidebar-mount.spec.ts frontend-tests/sessions/recently-done-sessions-select-check-mount.spec.ts frontend-tests/sessions/recently-done-review-cue-mount.spec.ts frontend-tests/sessions/agent-launch-retained-history.spec.ts --workers=1
npm run --silent lint -- --authored && caffeinate -s -i npm run test:e2e -- e2e/sessions/agent-launch-retained-history.spec.ts e2e/sessions/recently-done-sessions-sidebar-navigation.spec.ts --workers=1
npm run --silent lint -- --authored && caffeinate -s -i npm run test:e2e -- e2e/sessions/agent-launch-retained-history.spec.ts --workers=1
```

### 2. A page follows its settled launch by attempt ID

Type: Behavior
Status: done
Behavior: After a newer overview omits the accepted attempt, the page reads
that attempt separately and reconciles its session or problem. A delayed
response cannot replace newer observations or start a second session.
Proof: Typed handler answers only the asked attempt. Mounted launch acceptance
with a held response proves selection, settlement and appropriate retry pacing.
The existing two-page ad hoc E2E proves the real local round trip.

The typed read reuses the machine observation and returns one exact ID, a
missing result or an unreadable result. The mounted Start cases cover paced
retry, one presentation, a recorded problem and a newer overview cancelling
a held reply. The two-page Chromium journey saw one exact attempt GET, zero
bulk reads, and terminal focus. Backend and mounted suites and typecheck
passed. See `slice2-implementation.md` in the worktree Git evidence directory
for literal commands, setup, assertions and terminal run records.

### 3. A session inspection reads the selected retained record

Type: Behavior
Status: done
Behavior: Opening a report or inspecting retained details or follow-up needs
only the selected session's evidence. Review and completed-story navigation
continue from listing and published facts. The view keeps current information
while a detail read waits or fails, and a later demand can retry. Reuse known
detail for that session when it is still current.
Proof: Typed handler and mounted session/follow-up cases in the trace. Compare
the session expand, reveal and single-inspection journeys against slice 1's
baseline, including compressed wire counts and browser latency.

The exact session handler and mounted inspector and follow-up passed scope,
absence, retry and stale-detail cases. The wire journey passed cold, warm
and changed-revision checks. See `slice3-implementation.md` in Git evidence
and the [paired browser measurements](browser-measurement.md).

### 4. Project CI status draws before Builds and evidence is opened

Type: Behavior
Status: planned
Behavior: Open Project Intent CI status and receive the compact history and
reference figures. Opening Builds and evidence reads that displayed window's
evidence in one request. Chart, judgment and Proof stay usable during loading
or failure. A source switch, updated history or late answer keeps evidence
matched to the displayed window.
Proof: Typed backend projection and admission tests, existing legacy/Done/
scope compatibility checks and a mounted CI history with held, failed and
superseded evidence. The chart and compact reference use the measured times,
dates, gap semantics, provenance and reference figures of the full answer.
The evidence disclosure preserves ordering, run attempts and links, reference
membership and median. Render only the relevant evidence state. Verify measured
and gap-only histories, closing and reopening, and Check again.

### 5. Selecting a CI chart entry reads its evidence

Type: Behavior
Status: planned
Behavior: Explicitly activating a measured or gapped chart mark reads evidence
for that entry while the chart stays visible. Keyboard focus and pointer
movement still expose the compact date and measurement or gap. Switching
entries cannot show the previous entry's evidence under the next mark.
Proof: A typed handler proves the selected entry and shown observation limit
the response. A mounted chart proves keyboard and pointer activation, late
answers and the unchanged readout. Compare the CI initial-chart, inspected mark
and evidence-list journeys against the slice 1 baseline.

## Paired measurement

Run on the same local machine with disposable Dashboard state and identical
representative retained records, time, viewport, source and start state before
and after. Use C's session replay seed and compressed wire measurements.
Reuse E's Dashboard E2E boundary and CI retained-history fixtures. Use a
populated CI window with
measured builds, reused build evidence, gaps and a prior reference. Capture
browser requests and response sizes, distinguishing decoded from transferred
bytes, and time from expansion or navigation to the first usable row or chart
and from inspection action to usable evidence. Record the literal command,
fixture and comparable repeat results with the plan. Sample cold initial and
held-revision or warm paths with the browser's existing encoding. Count scoped
and legacy requests separately and include any overview traffic in the initial
session comparison. Run quiet and sequentially so overlapping work does not
inflate the comparison. Require smaller initial transfer on both paths and
request counts independent of the number of visible rows. Include inspection
costs and timing variation in the result.

The [paired browser measurements](browser-measurement.md) hold the baseline
procedure and three repeats for each view. The same browser probe and fixture
will supply the scoped comparisons in slices 3 and 5.

## Verification and readiness review

Local gate. Run `npm run --silent lint -- --authored`,
`npm run typecheck:dashboard` and the affected Vitest/representative E2E proof
from each slice. Run long macOS checks from a fully awake machine on AC power
under `caffeinate -s -i`. Apply the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Select Dough MakeMe and, where configured, Dough Page Objects before touching
tests. Use the default timeouts.

The five slices each deliver a distinct demand path and fit the plan limit.
The common rule is to serve the dashboard's existing typed facts at the
scope of the viewing action. Session identity and CI observation identity
stay with their respective domain owners. Slice-plan refinement was unnecessary
because each slice owns its read, visible result and consumer proof. No
remaining slice-specific design concern was identified.
