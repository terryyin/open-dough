# Dashboard traffic baseline after the SSE and history optimizations

Measured traffic of the production dashboard (`http://127.0.0.1:4173`,
project `open-dough`) while each of three views sat untouched for 5 minutes,
from one headless Chromium page (1400×900) driven by the worktree's
Playwright. Story: SEED-338#observe-dashboard-traffic-after-optimization.

## How it was measured

- One run on 2026-12-02, 13:07–13:24 UTC, each view on a fresh page at
  `/?project=open-dough`. Once its view was reached and the network had
  settled (no request started for 1 s, none younger than 30 s in flight, then
  10 s more), the page stayed passive for 300 s. Only CDP `Network.*` events
  were recorded; bodies were read with `Network.getResponseBody` afterwards.
- Every view stayed `visible`, every response used `http/1.1`, and no
  WebSocket was opened. Two redeploys and four trunk commits fell inside the
  intervals; the tables separate quiet parts where they exist.
- _Encoded_ is bytes on the wire with response headers
  (`loadingFinished.encodedDataLength`; for a held stream, the sum of
  `dataReceived.encodedDataLength`). _Decoded_ is the decoded body
  (`dataReceived.dataLength`). _Unmeasured_ covers request headers, requests
  failed or open at the end, and streams opened during an interval (Chromium
  reported 0 encoded bytes; only decoded bytes are known).
- No request carried `If-None-Match` or `If-Modified-Since`; no response was
  `304`. The Sessions overview sends `x-open-dough-sessions-revision`; when the
  viewer holds that revision, the answer is a short unchanged one (290 B
  encoded). Unchanged repeats compare body SHA-256 per URL without `revision`
  and `head`. Pinned reads were never hash-equal across a trunk change; the
  observer cannot tell whether content or only the answer around it changed.

### Purposes and their serving code

| Purpose | Request | Serving code (under `dashboard/server/`) |
| --- | --- | --- |
| Revision stream | `GET /__authenticated-read?at=…&reviews=1&ciFollowUps=1` (EventSource) | `requestedRevisionStream.ts`, `revisionStreamObservation.ts` via `authenticatedRead.ts` |
| Sessions overview | `GET /__agent-launch` (header `x-open-dough-sessions-revision`) | `sessionsAdmission.ts` → `MachineSessionObservation.answerFor` (`machineSessionObservation.ts`) |
| Automatic start messages inbox | `GET /__agent-launch/automatic-start-messages` | `launchExactReads.ts` → `automaticStartMessages.ts` |
| Host status | `GET /__host-status` | `hostStatusBoundary.ts` (`HostStatusObservation`) |
| Accepted attempt change wait | `GET /__agent-launch/changed?attempt=…&seen=…` | `launchExactReads.ts` (`agentChangedEndpoint`) |
| Startup reconciliation | `POST /__agent-launch/reconciled` | `agentLaunchAdmission.ts` → `launchBoundaryAnswer.ts` (`launches.reconcile`) |
| Story review states | `GET /__project-configuration/story-review-states?id=` | `projectConfigurationBoundary.ts` → `storyReviewStates.ts` |
| CI follow-up | `GET /__project-configuration/ci-follow-up?id=` | `projectConfigurationBoundary.ts` → `ciFollowUpBoundary.ts` |
| Story notes | `GET /__project-configuration/story-notes?id=` | `projectConfigurationBoundary.ts` → `storyNotes.ts` |
| Trunk ref resolution | `/__authenticated-read?source&fresh=1` | `requestedRead.ts` kind `ref` |
| Backlog at revision | `…&revision=` | `requestedRead.ts` kind `backlog-at` |
| Seed / plan file at revision | `…&revision=&path=` | `requestedRead.ts` kind `file-at` |
| Done catalog read | `…&revision=&done=catalog` | `doneCatalogRead.ts` |
| Published sessions listing | `…&revision=&sessions=published` | `publishedSessionsRead.ts` |
| Agent profiles listing | `…&revision=&agents` | `listedRecordsRead.ts` |
| Agent profile addition | `…&revision=&path=.planning/agents/…&committed=added` | `localProfileAddition.ts` |
| Story branch head | `…&revision=&branch=` | `requestedRead.ts` kind `branch-head-at` (`branchHeads.ts`) |
| Taken plan file on branch / its last commit | `…&branch=&head=&path=` (`&committed=last`) | `requestedRead.ts` `file-at` / `commit-time-at` on branch (`performedBranchRead.ts`) |
| Publication containment check | `…&revision=&contains=` | `containmentRead.ts` |
| Intent reads | `…&intent=ci-status` / `ci-history` / `ci-proof` / `ci-comparison` / `locations` | `intentRequestedRead.ts` and its per-kind modules |
| Agent profile avatar | `GET /__authenticated-avatar` | `avatarRead.ts` |

## Interval context

I1 Development with Recently done sessions; I2 Project Intent CI status with
chart and Proof; I3 a selected story's CI comparison. Every deployed revision
is an ancestor of `origin/main` and a descendant of the premise `72f501e30af4`.

| Field | I1 | I2 | I3 |
| --- | --- | --- | --- |
| View | Board with the Sessions sidebar open and Recently done sessions expanded (20 entries) | Toolbar **Review changes** with nothing selected, then **CI status** in Project Intent: 7 SVG elements and a `Proof` region | Taken card **Observe dashboard traffic after optimization** (branch `claude/observe-dashboard-traffic-after-optimization`) selected through its empty area, then **Review changes**, then Story Home tab **CI comparison** |
| Interval (UTC) | 13:07:58.719 – 13:12:58.729 (300.01 s) | 13:13:39.428 – 13:18:39.472 (300.04 s) | 13:19:24.168 – 13:24:24.173 (300.01 s) |
| Deployed revision | `b0b56407f6d1` at the start. Deployment `30e04ca48188` appeared about 13:11; the server dropped its connections at 13:12:02 and answered again by 13:12:17. | `30e04ca48188` at the start. Deployment `e3e4eb359b7e` appeared at 13:13:49; the server dropped its connections at 13:14:22. | `e3e4eb359b7e` throughout. No connection failed. |
| Board revision | `30e04ca48188` | `e3e4eb359b7e` at the start. Trunk commit `47756d6c3` (13:14:07) became the stream's revision at 13:15:07. | Stream opened at `47756d6c3`. Trunk commits `2b5eed04a` (13:19:28) and `a98d867aa` (13:20:07) arrived as `message` events with `changed: true` at 13:20:05 and 13:20:26. |
| Revision stream | Held until 13:12:02, when it failed with `ERR_INCOMPLETE_CHUNKED_ENCODING` during the redeploy. A new stream opened at 13:12:17; the client aborted it at 13:12:39 and opened another at 13:12:55, held at the end. HTTP checks ran only during the restart. | Held until 13:14:22, when it failed during the redeploy. Six streams then opened 30–45 s apart. Each received one `review-states` event and no `message` or `machine-sessions-revision`, and the client aborted each (`ERR_ABORTED`) about 30 s after it opened. From 13:14:22 the page ran on HTTP checks: the Sessions overview was asked every 15 s. | Held for the whole interval |
| Other | No held non-stream request. In the smoke run before it, a `POST /__agent-launch/reconciled` stayed open for more than 120 s. | No trunk CI run finished (`gh run list --branch main --workflow ci.yml`): `46887122084` (`30e04ca48`), created 13:01:39, finished `cancelled` at 13:12:43, 56 s before; `46889016066` (`e3e4eb359`), created 13:12:27, was still `queued` or `in_progress` at 13:25:42. | Card choice: six earlier Taken cards in Board order showed no CI comparison panel within 30 s (one could not be clicked); this was the first showing a CI status (passed at `0cbd193`, run `46862748991`). 5 s after the tab opened the panel read "Checking the CI of claude/observe-dashboard-traffic-after-optimization… Reading CI comparison…"; its reads finished before the interval, which has no Intent request. |

## Interval 1: Development with Recently done sessions

_Quiet_ rows: 13:07:58 – 13:12:02 (244 s, stream held); others: 300 s.

| Purpose | Count | Statuses | Encoded B | Decoded B | Interval between repeats |
| --- | --- | --- | --- | --- | --- |
| Sessions overview, _quiet_ | 2 | 200×2 | 1,449,226 | 7,289,588 | 61 s |
| Taken plan file on branch, last commit, agent profile addition, _quiet_ | 10 | 200×10 | 66,485 | 63,515 | Follows branch heads |
| Host status, _quiet_ | 16 | 200×16 | 4,331 | 923 | 15 s |
| Automatic start messages inbox, _quiet_ | 16 | 200×16 | 3,936 | 528 | 15 s |
| Sessions overview | 6 | 200×5, `ERR_CONNECTION_REFUSED`×1 | 2,898,969 (+1 unmeasured) | 14,580,641 | 15–61 s (median 16) |
| Taken plan file on branch | 4 | 200×4 | 63,426 | 62,230 | 17–49 s |
| Story review states | 2 | 200×2 | 55,618 | 55,188 | 37 s (each stream reconnect) |
| Host status | 19 | 200×19 | 5,141 | 1,094 | 15–27 s (median 15) |
| Automatic start messages inbox | 20 | 200×20 | 4,920 | 660 | 15 s |
| Agent profile addition | 3 | 200×3 | 1,627 | 742 | 17–49 s |
| Taken plan last commit on branch | 3 | 200×3 | 1,432 | 543 | 17–49 s |
| CI follow-up | 2 | 503×1, pending at the end×1 | 267 (+1 unmeasured) | 37 | 37 s (each stream reconnect) |
| Revision stream (reopened) | 2 | 200, `ERR_ABORTED`×1 | Unmeasured | 61,954 | 37 s |

- The two quiet Sessions overview reads (13:10:09, 13:11:10) each followed a
  new `machine-sessions-revision` and were full answers of about 725 kB
  encoded and 3.6 MB decoded. The quiet stream sent 16 such events (3
  distinct revisions).
- The Taken-branch reads came in four bursts (13:10:15, 13:10:48, 13:11:05,
  13:11:54), each after a `message` whose `observedBranches` changed: the
  moved branch's plan file, its last-commit time and one profile addition.
  Host status bodies differed on every read (CPU and free-disk figures).

## Interval 2: Project Intent CI status with chart and Proof

Rows marked _before restart_ cover 13:13:39 – 13:14:22 (43 s, stream held).

| Purpose | Count | Statuses | Encoded B | Decoded B | Interval between repeats |
| --- | --- | --- | --- | --- | --- |
| Sessions overview, _before restart_ | 2 | 200×2 | 1,450,211 | 7,294,609 | 24 s |
| Accepted attempt change wait, _before restart_ | 1 | 200 | 833 | 619 | — |
| Automatic start messages inbox, _before restart_ | 3 | 200×3 | 738 | 99 | 15 s |
| Sessions overview | 19 | 200×18, `ERR_ABORTED`×1 | 4,354,560 (+1 unmeasured) | 21,902,114 | 0–24 s (median 15) |
| Published sessions listing | 1 | 200 | 298,091 | 297,787 | — |
| Done catalog read | 1 | 200 | 170,316 | 170,014 | — |
| Story review states | 6 | 200×6 | 166,854 | 165,564 | 30–45 s (each stream reopen) |
| Seed file at revision | 23 | 200×23 | 146,094 | 139,185 | One burst at 13:14:41 |
| Plan file at revision | 10 | 200×10 | 121,066 | 118,077 | One burst at 13:14:46 |
| Taken plan file on branch | 5 | 200×5 | 91,462 | 89,977 | One burst at 13:14:46 |
| Intent read: `ci-history` (`history=glance`) | 1 | 200 | 16,540 | 16,239 | — |
| Agent profile avatar | 6 | 200×6 | 14,170 | 12,228 | One burst |
| Trunk ref resolution (`fresh=1`) | 1 | 200 | 8,732 | 8,429 | — |
| Automatic start messages inbox | 20 | 200×20 | 4,920 | 660 | 15 s |
| Agent profiles listing | 1 | 200 | 4,253 | 3,953 | — |
| Agent profile addition | 6 | 200×6 | 3,279 | 1,484 | One burst |
| Taken plan last commit on branch | 5 | 200×5 | 2,394 | 909 | One burst |
| Story branch head | 5 | 200×5 | 2,337 | 854 | One burst |
| Intent read: `ci-status` (and `kept=1`) | 2 | 200×2 | 1,431 | 835 | — |
| CI follow-up | 5 | 503×5 | 1,335 | 185 | 4–135 s |
| Accepted attempt change wait | 3 | 200×2, `ERR_CONNECTION_REFUSED`×1 | 1,062 (+1 unmeasured) | 635 | 15–24 s |
| Intent read: `ci-proof` | 1 | 200 | 475 | 176 | — |
| Publication containment check | 1 | 409 | 372 | 71 | — |
| Startup reconciliation (`POST`) | 1 | 200 | Unmeasured | 1,547 | — |
| Revision stream (reopened) | 6 | `ERR_ABORTED`×6 | Unmeasured | 185,862 | 30–45 s |

Board and Intent reads came in one burst (13:14:40 – 13:14:46) after the
restart and the new trunk revision. The CI chart was not read again.

## Interval 3: selected story's CI comparison

| Purpose | Count | Statuses | Encoded B | Decoded B | Interval between repeats |
| --- | --- | --- | --- | --- | --- |
| Sessions overview | 5 | 200×5 | 3,624,578 | 18,247,844 | 15–47 s (median 16) |
| Published sessions listing | 2 | 200×2 | 596,502 | 595,892 | 37 s (one per trunk change) |
| Done catalog read | 2 | 200×2 | 340,634 | 340,028 | 37 s (one per trunk change) |
| Seed file at revision | 46 | 200×46 | 295,434 | 281,656 | Two bursts |
| Taken plan file on branch | 14 | 200×14 | 276,489 | 272,319 | Bursts on trunk and branch changes |
| Plan file at revision | 22 | 200×22 | 269,610 | 263,012 | Two bursts |
| Story notes | 20 | 200×20 | 149,220 | 144,920 | 15 s |
| Agent profile avatar | 10 | 200×10 | 23,610 | 20,380 | Bursts |
| Backlog at revision | 2 | 200×2 | 17,378 | 16,784 | 37 s (one per trunk change) |
| Agent profiles listing | 2 | 200×2 | 7,866 | 7,264 | 37 s (one per trunk change) |
| Agent profile addition | 14 | 200×14 | 7,631 | 3,461 | Bursts |
| Taken plan last commit on branch | 14 | 200×14 | 6,716 | 2,540 | Bursts |
| Automatic start messages inbox | 20 | 200×20 | 4,920 | 660 | 15–20 s (median 15) |
| Story branch head | 10 | 200×10 | 4,688 | 1,708 | Two bursts |
| CI follow-up | 2 | 503×2 | 534 | 74 | 36 s |

- **Board re-reads.** Two full re-reads started at 13:20:05 and 13:20:42,
  each of the backlog, done catalog, published sessions, agent profiles, 23
  seeds, 11 plan files, 5 branch heads and the Taken plans: 128
  `/__authenticated-read` requests, 1,822,948 B encoded in total.
- **Later minutes (13:21:00 – end, 204 s).** 14 automatic start message reads
  (3,444 B), 13 story notes reads (96,993 B), 1 Sessions overview read
  (724,793 B) and 9 Taken-branch reads (71,762 B) after watched branch moves.
  The five overview reads followed `machine-sessions-revision` changes (20
  events, 6 distinct revisions).

## Unchanged-body repeats

| Interval | Purpose | Requests | Unchanged repeats | Decoded B repeated |
| --- | --- | --- | --- | --- |
| I1 | Automatic start messages inbox | 20 | 19 (one 33 B body throughout) | 627 |
| I1 | Story review states | 2 | 1 | 27,594 |
| I2 | Automatic start messages inbox | 20 | 19 | 627 |
| I2 | Story review states | 6 | 5 | 137,970 |
| I2 | Sessions overview | 18 read | 11 (unchanged answers of 96 B decoded and 290 B encoded) | 1,056 |
| I2 | CI follow-up | 5 | 4 (identical 503 body) | 148 |
| I3 | Story notes | 20 | 19 (one 7,246 B body throughout) | 137,674 |
| I3 | Taken plan files and last-commit reads on unchanged branch heads | 28 | 12 | 113,300 |
| I3 | Agent profile avatar | 10 | 5 | 10,190 |
| I3 | Agent profile addition | 14 | 3 | 743 |
| I3 | Automatic start messages inbox | 20 | 19 | 627 |
| I3 | CI follow-up | 2 | 1 (identical 503 body) | 37 |

## SSE events

| Interval | Event | Count | Data bytes | Notes |
| --- | --- | --- | --- | --- |
| I1 | `message` | 15 | 12,540 | About every 16 s; `changed: false` throughout, with the revision, `askedAt` and `observedBranches` |
| I1 | `machine-sessions-revision` | 16 | 1,264 | About every 15 s; 3 distinct revisions |
| I1 | `review-states` | 2 | 61,896 | One per reconnect after the restart; identical bodies |
| I1 | Stream bytes | — | — | Held stream 15,506 B encoded, 14,580 B decoded; reopened streams 61,954 B decoded |
| I2 | `machine-sessions-revision` | 5 | 395 | All before 13:14:22 on the held stream |
| I2 | `message` | 2 | 1,436 | Before 13:14:22 |
| I2 | `review-states` | 6 | 185,688 | One per reopened stream; identical bodies |
| I2 | Stream bytes | — | — | Held stream 2,096 B encoded, 2,052 B decoded; reopened streams 185,862 B decoded |
| I3 | `message` | 18 | 12,908 | About every 16 s; `changed: true` on 16, from 13:20:05, relative to the stream's `at` revision |
| I3 | `machine-sessions-revision` | 20 | 1,580 | About every 15 s; 6 distinct revisions |
| I3 | Stream bytes | — | — | 15,699 B encoded, 15,452 B decoded |

## Totals per interval

| Interval | Requests started | Encoded B (requests) | Decoded B (requests) | Stream encoded B | Stream decoded B |
| --- | --- | --- | --- | --- | --- |
| 1 Development | 61 | 3,031,400 | 14,763,089 | 15,506 (+ unmeasured reopened streams) | 76,534 |
| 2 CI status | 129 | 5,409,743 | 23,116,785 | 2,096 (+ unmeasured reopened streams) | 187,914 |
| 3 CI comparison | 185 | 5,625,810 | 20,198,542 | 15,699 | 15,452 |

## Conclusions

One page and one run per view. Every interval had a transition: redeploys in
I1 and I2, trunk commits in I2 and I3; only I1's quiet 244 s had neither. No
interval had a CI status transition. Backend work is inferred from serving
code. Citations name the interval and its traffic table, bullets, Context,
Repeats, SSE or Totals. No ADR change is recommended: each refinement keeps
reading published records at a pinned revision, as ADR 0002 §5 asks.

### Recommendations by mechanism

| Mechanism | Recommendation | Freshness | Requests and bytes | Backend work (serving code) | Domain fidelity (ADR 0002 §5) |
| --- | --- | --- | --- | --- | --- |
| Revision stream (SSE) | Retain. Refine its recovery after a redeploy (see below). | Trunk commits reached the page in 37 s and 19 s (Context I3: Board revision). | About 15.5 kB encoded per held 300 s (SSE I1, I3: Stream bytes). | One verified origin-trunk check per pace, shared by every open stream (`revisionStreamObservation.ts`, `sharedVerifiedOriginTrunk.ts`). | Events carry the trunk revision and story branch heads, the published records' own facts. |
| Stream-triggered re-reads of Taken branches | Retain; refine to skip a read when the watched branch head did not move. | Moved branches were read within one `message` (I1 bullets). | 12 of 28 reads repeated on unchanged heads, 113,300 B (Repeats I3: Taken plan files). | Git reads at the branch head per request (`performedBranchRead.ts`); a profile addition also looks up a GitHub account (`pinnedTexts.ts`). | Maps to story branches and their plans. |
| Board re-reads on trunk change | Retain the trigger; refine to re-read only what the new revision changed. | The view followed both commits (I3 bullets: Board re-reads). | 64 requests per change, 1,822,948 B for two (I3 bullets). `git diff --stat` shows the two commits changed 3 and 1 `.planning` files. | Git reads at the pin per file (`pinnedTexts.ts`); listings read records a few at a time (`publishedSessionsRead.ts`, `doneCatalogRead.ts`). | Reading the pinned revision is "Dashboards derive views from published records"; a changed-path read keeps that. |
| 15 s polls: story notes, automatic start messages | Refine: answer unchanged, or announce a revision on the stream as Sessions does. | Machine-local files; the poll is their only update path. | 19 of 20 unchanged in every interval; story notes 149,220 B per 300 s (I3 traffic and Repeats: Story notes); inbox 4,920 B (I1–I3 traffic: Automatic start messages inbox). | One machine-local JSON file read per request (`storyNotes.ts`, `automaticStartMessages.ts` via `machineJsonStore.ts`). No Git or GitHub. | Machine facts, not repository records; a revision event would match `machine-sessions-revision`. |
| 15 s poll: host status | Retain. | Bodies changed on every read (I1 bullets). | 5,141 B per 300 s (I1 traffic: Host status). | Served from a held host sample (`hostStatusBoundary.ts`). | Technical mechanism, honestly named. |
| Sessions overview and its revision header | Retain the header; refine the full answer. | Reads followed each `machine-sessions-revision` (I1, I3 bullets). | Full answers about 725 kB encoded, 3.6 MB decoded (I1 bullets); 64% of I3's request bytes (I3 traffic: Sessions overview; Totals). The header saved 11 of 18 reads at 290 B (Repeats I2: Sessions overview). | Served from one held, shared observation; the overview is assembled per request (`machineSessionObservation.ts`). | The overview is a projection of session records; its fragments already carry a digest (same file). |

### Notable observations

| Observation | Assessment | Evidence |
| --- | --- | --- |
| Reopened streams after the interval 2 redeploy got one `review-states`, no `message`, and were aborted about 30 s after opening. | Client side explained by code: the page closes a stream when no `message` arrives within 45 s (`checkIntervalMs` 15 s + `readWaitLimitMs` 30 s, `dashboard/src/revisionStreamSilence.ts`); other events do not re-arm it, and a reopen waits 15 s (`dashboard/src/revisionStreamSchedule.ts`), leaving each new stream about 30 s. Why the server sent no `message` is not verified. Missing evidence: server timing of the shared origin-trunk check after the 13:14:22 restart. Interval 3's stream on the same deployment was held. **Candidate follow-up** for the maintainer: the fallback cost 19 overview reads, 4,354,560 B. | Context I2, I3: Revision stream; SSE I2; I2 traffic: Sessions overview, Revision stream (reopened) |
| `ci-follow-up` answered 503 in every interval. | `ciFollowUpBoundary.ts` answers 503 when the retained follow-up document is unreadable, and `projectConfigurationBoundary.ts` maps other errors to 503; it never calls CI ("browsing never acquires CI"). Missing evidence: the 503 body, to tell which branch. **Candidate follow-up** for the maintainer. It is re-asked on each stream reopen. | I1–I3 traffic and Repeats: CI follow-up |
| Full Sessions overview answers of about 725 kB encoded, 3.6 MB decoded. | The largest single cost in every interval; see next optimization. | I1 bullets; Totals |
| 15 s story notes and inbox reads with unchanged bodies. | Small for the inbox; 137,674 B repeated for story notes in I3. | Repeats I1–I3: Story notes, Automatic start messages inbox |
| No `304` and no conditional request. | `authenticatedRead.ts` and `localJsonEndpoints.ts` send `Cache-Control: no-store`; no server file sets `ETag`. Pinned reads change URL with each revision, so HTTP validators would help only the polls and review-state repeats. | How it was measured; Repeats |

### Next optimization to investigate

Shrink the Sessions overview's full answer, for example by sending only
changed fragments against the viewer's revision. It is the largest cost on
every view: 2,898,969 of 3,031,400 B (I1), 4,354,560 of 5,409,743 B (I2) and
3,624,578 of 5,625,810 B (I3) (traffic tables: Sessions overview; Totals).

Success measure (ADR 0010): on Development with Recently done sessions, a
matched 5-minute interval before and after, stream held, no redeploy or trunk
change. Compare Sessions overview count and encoded bytes per distinct
`machine-sessions-revision`, keeping every new revision reaching the page; the
maintainer sets the threshold before the run. Missing evidence: a quiet
5-minute "before" interval; I1's quiet part is only 244 s (1,449,226 B, 2
reads, 3 revisions).
