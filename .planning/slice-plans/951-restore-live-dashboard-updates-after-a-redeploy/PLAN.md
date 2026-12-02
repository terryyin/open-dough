# Restore live dashboard updates after a redeploy

**Identity:** SEED-457#restore-live-dashboard-updates-after-a-redeploy

**Source:** [Restore live dashboard updates after a redeploy](../../seeds/SEED-457-dashboard-traffic-follow-ups.md#restore-live-dashboard-updates-after-a-redeploy)

## Goal and scope

A developer can leave a visible Dashboard open through a redeploy. The last
readable view survives the gap, the reopened stream catches up and delivers
later published and machine-session changes, and the recovered readers leave
periodic HTTP fallback. Requests for real changes, explicit refreshes and
failed reconciliation remain valid. The sibling owns Sessions payload size
and its traffic comparison. This story owns the decision on any remaining
CI follow-up defect and the shared evidence cleanup at wrap-up.

## Outside-in proof

| Promise | Owner | Observation |
| --- | --- | --- |
| Explain the slow reopen | 1 | Correlate the first missing valid frame and browser abort with the preview stage or read that was still pending. Reproduce the same failure before selecting a remedy. |
| The same visible document recovers and follows later changes | 2, 3 | Replace the preview behind the same origin. Observe an actual revision answer, a current Board, machine-session confirmation and a later changed rendered session row. |
| Periodic fallback covers the outage and stops after recovery | 2, 3 | Count fallback by reader and endpoint before and after the first relevant valid frame and successful reconciliation. Keep the recovered stream quiet for at least two check intervals with current confirmations, then induce or observe a session change that still triggers its read. |
| The CI follow-up candidate has an evidence-based disposition | 4 | Classify the response body or record the capture limit, inspect the visible follow-up surface and carry the remaining defect and proof into a queued story if justified. |
| Shared evidence is recoverable through the sibling comparison and retired after both uses end | 4 and wrap-up | Check the sibling's comparison and disposition, verify the retained Git source, then inspect the cleanup diff for the temporary materials and the surviving regression proof. |

## Slices

### 1. Explain why the reopened stream misses its first answer

Type: Behavior
Status: done
Estimate: 10–15 active minutes, plus bounded observation waits

Behavior: An already-open Dashboard loses its stream when the preview is
replaced. For a slow reopen, identify where delivery waited and whether the
browser closed the attempt before a usable answer. Retain a minimal failing
replay as the input to slice 2.

Use the [deployed interval](../../../docs/maintainer/dashboard-traffic-baseline.md#interval-2-project-intent-ci-status-with-chart-and-proof)
and [observer method](../../../docs/maintainer/dashboard-traffic-baseline.md#how-it-was-measured).
Start with the existing preview replacement fixture and the actual page query
with review states, CI follow-up and session delivery enabled. Reuse an
isolated production-mode preview, fixture Git origin and machine data. Keep
the same browser document and origin across replacement. Use the existing
`DOUGH_REVISION_OBSERVATION_TRACE=1` path and local timing markers only where
existing output leaves a gap. Correlate restart and headers, `review-states`,
CI follow-up opening read, admission to `SourceRevisionStream`, session notice,
shared verified trunk and branch checks, revision answer and browser abort.
Separate time waiting for origin or confirmation persistence from time
waiting to start it. If the existing host evidence is insufficient, observe a
normal watcher activation when available. Keep fault injection and scratch
instrumentation on the isolated preview. Capture any redacted 503 body and
visible cue without changing the retained follow-up document.

Proof: Retain the exact revision, preview and browser settings, event and
request timelines, delayed operation and controlled reproduction. Compare a
normal reopen with one that holds the evidence-supported dependency. The
browser must show the outage and the trace must distinguish delay before
subscriber admission from delay in the revision answer or browser scheduling.
If the available evidence cannot distinguish or reproduce the failing path,
stop the dependent repair and revise this plan from the observed gap. A test
that reproduces only a healthy replacement does not establish the incident.

Result (3 December 2026, serving deployment `0dfa587f11b9`, trunk
`a9c8f84c6`): the wait is the opted-in stream's first CI follow-up read.
`RevisionStreamObservation.open()` awaits `CiFollowUpChanges.subscribe`
before admitting the subscriber to `SourceRevisionStream`. On the live
preview, without restarting it, a `reviews=1&ciFollowUps=1` stream sent
`review-states` at once and its first `machine-sessions-revision` and
`message` 31.5 s later. The same stream without `ciFollowUps=1` answered
within 20 ms. The project's `ci-follow-up` read took 30.1 s and answered
`503 {"error":"The operation was aborted"}`. That is the 30 s
`readWaitLimitMs` abort, not the unreadable-document branch. A headless page
on production got its first frame 30.5 s after opening the stream. That
first stream survived only because the page's earlier HTTP answers started
its 45 s silence budget. A reopen has about 30 s (15 s pacing), which is
shorter than the hold, so it fails every time. In a backend harness with the
real `ProjectRefresh`, holding only the follow-up's trunk read for 2.5 s
delayed the opted-in answer to +2671 ms and left the plain stream at
+204 ms. The shared check had finished 2.3 s before admission. The delay
therefore comes before admission. It is not in the revision answer or in
browser scheduling. The browser reopen replay is G1. Evidence:
`open-dough/evidence/slice1/` under this worktree's Git directory
(`REPORT.md`, `prod-stream-followups-{0,1}.txt`, `prod-reopen-probe.log`,
`prod-ci-follow-up-503.json`, scratch backend harnesses).

### 2. Recover the open page and return to live reads

Type: Behavior
Status: done
Estimate: 10–15 active minutes once the failing dependency is isolated

Behavior: Given the demonstrated restart delay, a visible Dashboard holds its
last readable view during the outage. The same document receives a usable
revision answer, reconciles the current Board and Sessions, and then shows a
later live change. Periodic Sessions fallback ends when the live notice and
held overview agree after any needed read.

Fix the demonstrated wait at its owner. Slice 1 isolated the first optional
follow-up snapshot, which runs before source-stream admission. Let revision
and session delivery proceed independently of it, while preserving the
follow-up snapshot-before-update rule and admission cancellation. The
pre-fix e2e failure also settles G1. In that journey, a replaced preview
holds the follow-up read past the reopened stream's budget. Retain source and credential scope, stream slot and check pacing, and
the distinction between review frames, Git answers and session notices. An
open stream or unrelated named frame is insufficient evidence of recovery.

Proof: At the reached server boundary, use a typed `PublishedSource`, the
real `ProjectRefresh` and an isolated fixture origin, with a controllable
wait at the identified dependency. Assert the wanted frame reaches the
admitted response, and check departure cleanup and remaining optional-channel
ordering if their lifecycle changes. At the browser owner, use a controlled
`RevisionStreamHandlers` subscription and `MachineReadSource` answers to
observe failed reopen, reader-specific fallback, recovery and a later changed
notice in the rendered state. Drive the real EventSource in the representative
`revision-stream-stopped.spec.ts` preview-replacement journey, with a seeded
Recently Done follow-up so the page opens the stream with `ciFollowUps=1`.
That journey must show both relevant frame types, the request sequence and the
later changed row. Use focused backend and browser proof where each behavior
is owned. Confirm the backend regression fails on the pre-fix boundary and
passes with the fix. The developer chose on 3 December 2026 to take the
browser outage from deployed evidence. A healthy e2e replacement does not
fail before the fix. Holding only the Git-only follow-up read in a separate
preview would need a new production seam or test-support Git hold. Slice 3
observes browser recovery.

Result (3 December 2026): `RevisionStreamObservation.open()` now starts the
follow-up subscription on the admission signal without awaiting it. It admits
the stream at once. `CiFollowUpChanges` still frames the snapshot before its
updates. In `authenticated-read-revision-stream-ci-follow-ups.spec.ts`, two new
cases hold only the follow-up read's trunk demand on the real
`ProjectRefresh`. The first case receives the revision answer and the session
notice during the hold, and the snapshot after release. The second case
departs during the hold and leaves no follow-up viewer. Both time out on the
4837254 version of the product file. The four-spec backend command passed 13
tests. The frontend command passed 9 tests: the paced failed reopen, the
session fallback and its stop, the held-revision retry and the
notice-reconciled row. `revision-stream-stopped.spec.ts` passed 2 tests with
the fix. Joining the preview-replacement fixture with a kept follow-up landing
and machine session rows would need new e2e support. Slice 3 owns that
combined journey on the deployment as G2. Evidence: `open-dough/evidence/slice2/`.
Named follow-up for wrap-up, outside this story: the refactor pass saw
`signalProcessGroup` (`dashboard/server/productionProcess.mjs`) rethrow EPERM
from an abort listener. That was an uncaught error when a separate
`ProjectRefresh` closed during its running trunk check on macOS
(`refactor-backend-1.log`). The delivered specs do not trigger it.

### 3. Observe recovery through a normal watcher activation

Type: Behavior
Status: done
Estimate: 5–10 active minutes, plus the deployed observation window

Behavior: A visible page open on the preceding deployment receives live
updates on the normal watcher replacement serving the accepted fix. The
snapshot survives the gap, the first usable Git and session frames are
observed, and the quiet post-recovery window ends without periodic Sessions
overview reads. A later session revision reaches the page.

Proof: Start the passive observer before the qualifying trunk delivery in
slice 2 so the same document spans activation. Record the listening preview's
served SHA before and after, ancestry of the accepted fix, document identity,
visibility, frames, fallback requests and the next published or session cue
with timestamps. Use the [traffic observer method](../../../docs/maintainer/dashboard-traffic-baseline.md#how-it-was-measured).
Separate a missed or superseded activation from a recovered one. Use an
observable session change from ordinary work. If another recovery transition
is needed, coordinate a normal activation with the watcher owner. Preserve
any 503 evidence for slice 4.

Result (3 December 2026): one headless Chromium document stayed `visible`
from 23:06:55 to 23:25 UTC on `/?project=open-dough`. Its document marker and
navigation stayed unchanged. The page opened on deployment `0dfa587f11b9`.
Slice 2 landed on trunk as `363849a`. The watcher then activated `90d0dfc3a5`
at +800 s and `b193588e5e` at +1080 s, and both contain `363849a`. Each
replacement ended the held stream (`ERR_INCOMPLETE_CHUNKED_ENCODING`). The
reopen came 15 s later, at +812.5 s and +1091.4 s, with `ciFollowUps=1`.
Within 0.3 s it delivered `review-states`, `message` and
`machine-sessions-revision`. Before the fix, the opted-in first answer took
31.5 s. The Sessions overview (`/__agent-launch`) was read at +797 s and
+812 s during the gap, and the +812 s read answered unchanged (290 B). No
overview read followed from +812 s to +889 s across five unchanged notices.
From +889 s each changed `machine-sessions-revision` brought a full overview
read (about 728 kB). The new trunk revision `b193588e5e` arrived as a
`changed: true` message at +893.6 s. The Board then read in one burst. The
final screenshot shows session rows that changed after the page opened.
Rendering an overview read into a row is the existing
`machine-session-stream-fallback.spec.ts` path. No `ci-follow-up` 503 cue was
visible. The page's `ci-follow-up?id` read still answered 503 after about
30 s, at +842.6 s and +923.9 s. Evidence: `open-dough/evidence/slice3/`
(`observer.log`, `final.png`).

### 4. Decide the remaining CI follow-up candidate

Type: Behavior
Status: done
Estimate: 5–10 active minutes

Behavior: After stream recovery, the developer has a concrete disposition for
the observed `ci-follow-up` failure. A remaining actionable defect has a
focused backlog story. A closed candidate has a reason and a reopening cue.

Proof: Inspect the sibling's retained capture and slices 1 and 3. Match the
redacted 503 body and request variant to `answerCiFollowUp` and
`localJsonEndpoints`, distinguishing the unreadable retained document from
verification, read-timeout or other failures. Compare the retained or missing
follow-up card and any detail error through the affected view. Preserve any
retained bytes and the read-only CI evidence boundary. If the failure persists
with actionable evidence, record the request, cause, visible consequence and
reproduction in the focused queued story. Otherwise state the observation
limit and the body and visible effect that would warrant reopening. Include
that disposition in the story's closure summary. During wrap-up verify the
sibling comparison is settled before removing the shared baseline and
remaining temporary evidence. Keep shared evidence available if the sibling
still needs it and coordinate the cleanup at its completion.

Result (3 December 2026): the candidate is an actionable defect that remains
after recovery. It is queued as
[Answer CI follow-up cards within the read limit](../../seeds/SEED-457-dashboard-traffic-follow-ups.md#answer-ci-follow-up-cards-within-the-read-limit),
which carries the request, cause, visible consequence and reproduction.
The 503 body `{"error":"The operation was aborted"}` matches the
`readWaitLimitMs` abort in `answerCiFollowUp`'s cards read. It does not match
the unreadable-document branch or a verification refusal. The read failed in
slices 1 and 3 on every deployment observed. `ciFollowUpPage.tsx` ignores the
failed read, so Recently done shows neither cards nor an error cue. This
slice left the retained ledger and the read-only CI boundary untouched. The
sibling `SEED-457#shrink-the-sessions-overview-response` is still Taken. Its
comparison has not settled, so wrap-up keeps the shared baseline until the
sibling finishes with it.

## Execution complete

Product advice:
- Run the queued `SEED-457#answer-ci-follow-up-cards-within-the-read-limit`.
  Open-dough's Recently done has no CI follow-up cards and no failure cue,
  because every cards read aborts at 30 s. While waiting, each page repeats
  about 30 s of server Git work.
- Wrap-up decides the outside-story follow-up recorded under slice 2:
  `signalProcessGroup` rethrows EPERM from an abort listener on macOS.
- `~/.open-dough/dashboard` keeps about 100 MB of leftover `ci-follow-up.json.*.tmp`
  and `landed-ci-history.json.*.tmp` files from interrupted atomic writes.
  Consider them in the cards-read story.
- The process review is deferred into wrap-up, alongside the intent-coverage
  check.

## Story obligations

### G1. Browser reopen outage not replayed (first reported in slice 1)
Reported: slice 1 — "I did not show the outage in a browser."
Story clause: "Reproduce the slow reopen and locate the delay from browser and server evidence."
Disposition: proved by slice 2: browser evidence of the delay is slice 1's production headless capture (`prod-reopen-probe.log`, first frame 30.5 s after stream open) with the baseline's six ~30 s aborts (Interval 2); server evidence is `prod-stream-followups-{0,1}.txt` and the backend regression in `authenticated-read-revision-stream-ci-follow-ups.spec.ts`, per the developer's 3 December 2026 choice of deployed evidence

### G2. No e2e journey combines a follow-up stream, session rows and fallback count (first reported in slice 2)
Reported: slice 2 — "No e2e spec observes `machine-sessions-revision` or seeds machine session rows for a preview journey."
Story clause: "A later session state change reaches the visible session row through a machine-session revision notice and the existing overview refresh."
Disposition: proved by slice 3: deployed `observer.log` shows recovery with `ciFollowUps=1`, a quiet overview window and changed-notice overview reads in the same document; row rendering from an overview read is `machine-session-stream-fallback.spec.ts`, accepted in slice 2

## Current decisions

- This launch runs in Story Branch Mode. The developer chose on 3 December
  2026 to land slice 2 with Dough Land `--keep-worktree` before slice 3, so the
  [production watcher](../../../scripts/watch-dashboard.mjs) can activate the
  accepted fix. Open the observation page before that landing. Verify the actual serving revision. A tagged release is outside
  this story's scope.
- Preserve the [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  SSE boundary, authoritative remote revision and machine-local session
  evidence. Use the existing revision scheduler and overview fallback. The
  Board's `since` schedule belongs to pages without a slot. Measure HTTP for
  the actual readers during a stream-owning page's gap.
- Follow [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  by keeping one `ProjectRefresh` for Board and follow-up verification.
  Follow [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Use typed production boundaries and the existing preview replacement and
  page surfaces. Keep `machineOverview.ts` at the current 250-line cap if the
  probe reaches it. Its notice/read scheduling and action reconciliation
  are existing seams to separate if needed, with the held-revision,
  fresh-read and late-action proof in slice 2.

## Decisive premises

| Consuming operation | Observation at preparation | Result and remainder |
| --- | --- | --- |
| Admitted SSE delivers Git, review and session frames and preserves opted-in follow-up order | At `0853088fe`, `npm run --silent test:dashboard:backend -- authenticated-read-revision-stream.spec.ts authenticated-read-revision-stream-ci-follow-ups.spec.ts authenticated-read-revision-stream-reviews.spec.ts machine-session-revision-wire.spec.ts` | 11 passed. The wire and scope fixtures observe each reached frame, preview gzip promptness, departure and follow-up snapshot-before-update. Combined cold opt-in reopen with a delayed dependency remains slice 1's probe. |
| Browser tracks paced reopen and each reader's independent evidence | At `0853088fe`, `npm run --silent test:dashboard:frontend -- revision-stream-delivery.spec.ts machine-session-stream-fallback.spec.ts` | Nine passed. The real schedulers report silence and recover on a valid sample. A session confirmation pauses overview fallback, another Git frame cannot conceal session silence, and failed reconciliation still retries. The same-document combined journey is owned by slice 2. |
| An isolated preview can be replaced under the same browser origin | At `0853088fe`, `caffeinate -s -i npm run --silent test:e2e -- revision-stream-stopped.spec.ts --reporter=line --workers=1` | Two passed. A stopped preview preserves the rendered Board, the page retries at the existing pace, and the replacement shows the newer pin and listings. The companion refusal leaves a watched branch visible. The current test does not exercise a slow optional opening read or fallback cessation. |
| Deployed replacement and current incident cause | [Baseline](../../../docs/maintainer/dashboard-traffic-baseline.md#notable-observations), 2 December 2026, CI status interval | Six reopens emitted only `review-states` before client abort, followed by a held stream on the same deployment. Slice 1 owns server-side attribution and faithful reproduction. Slice 3 requires actual watcher activation to observe the corrected result. |
| Live verification is directed at the serving deployment | `lsof -nP -iTCP:4173 -sTCP:LISTEN -Fpct` and the listener's `lsof -a -p 29937 -d cwd -Fn` on 3 December 2026 | The local preview was listening from the pinned `0dfa587f11b9` deployment. Slice 3 rechecks both serving SHAs and their relationship to the accepted fix. |
| CI follow-up failure classification | [Baseline](../../../docs/maintainer/dashboard-traffic-baseline.md#notable-observations), 2 December 2026, and current HTTP failure mapping | The observer retained status and size. The response body and current impact remain unverified. Slices 1 and 3 capture the diagnostic when available and slice 4 owns the disposition. |

## Local verification

Apply MakeMe and page-object selection before editing tests. Run
`npm run --silent lint -- --authored` before focused proof, the backend and
frontend runners above for the reached owners, and `npm run --silent test:e2e -- revision-stream-stopped.spec.ts`
for the full replacement journey. Run Dashboard typechecking if shared
TypeScript contracts change. Trace changed contracts with the
[consumer-trace procedure](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace).
Keep default test timeouts. Run long local proofs and observation windows on
an awake Mac on AC power under `caffeinate -s -i`. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Concern evidence

Slice-plan refinement was unnecessary. Diagnosis, recovery, deployed
observation and candidate disposition each have a distinct result and proof.
The first slice bounds the unobserved deployed delay before dependent work.
The remaining sequence uses the same stream and reader model. The review
found no other slice-specific concerns.
