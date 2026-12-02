# Dashboard traffic baseline after the SSE and history optimizations

Measured traffic of the production dashboard (`http://127.0.0.1:4173`,
project `open-dough`) while each of its three main views sat untouched for
5 minutes, observed from one headless Chromium page (1400×900) driven by the
worktree's Playwright. Story: SEED-338#observe-dashboard-traffic-after-optimization.

## How it was measured

- One observer run on 2026-12-02, 13:07–13:24 UTC. The views ran one after
  another, each on a fresh page. Each page opened `/?project=open-dough`,
  reached its view, waited until no request had started for 1 s and none
  younger than 30 s was in flight, waited 10 s more, then stayed passive for
  300 s. During the interval the observer sent, clicked and reloaded nothing.
  It recorded only CDP `Network.*` events, then read response bodies with
  `Network.getResponseBody` after the interval ended.
- Every view stayed `visible` for its whole interval. Every response used
  `http/1.1`. No WebSocket was opened or framed in any interval.
- Trunk was busy during the run. Two production redeploys and four trunk
  commits fell inside the intervals. Each table separates the quiet part from
  the transition it contains.

### Size labels

- **Encoded** is the bytes on the wire for a response, including its headers,
  from `loadingFinished.encodedDataLength`. For the revision stream it is the
  sum of `dataReceived.encodedDataLength` inside the interval.
- **Decoded** is the response body after content decoding, summed from
  `dataReceived.dataLength`.
- **Unmeasured** covers these cases:
  - bytes sent by the browser (request headers);
  - a request that failed or was still open at the interval's end;
  - any stream opened during an interval, because Chromium reported its
    `encodedDataLength` as 0 and only its decoded bytes are known.

### Repeat detection

No interval request carried `If-None-Match` or `If-Modified-Since`, and no
response was `304`. The Sessions overview has its own conditional: the request
sends `x-open-dough-sessions-revision`. When the viewer already holds that
revision, the server answers a short unchanged answer (290 B encoded).

Unchanged repeats compare body SHA-256 for requests to the same URL, with
`revision` and `head` removed. Reads pinned to a revision were never
hash-equal across a trunk change. The observer cannot tell whether their
content changed or only the answer around it.

### Purposes and their serving code

Each purpose is named from the code that serves it:

| Purpose | Request | Serving code |
| --- | --- | --- |
| Revision stream | `GET /__authenticated-read?at=…&reviews=1&ciFollowUps=1` (EventSource) | `dashboard/server/requestedRevisionStream.ts`, `revisionStreamObservation.ts` via `authenticatedRead.ts` |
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

The table names files under `dashboard/server/` unless a path is given.

## Interval 1: Development with Recently done sessions

### Context

| Field | Value |
| --- | --- |
| View | Board with the Sessions sidebar open and Recently done sessions expanded (20 entries) |
| Interval | 13:07:58.719 – 13:12:58.729 UTC (300.01 s) |
| Deployed revision | `b0b56407f6d1` at the start. A new deployment directory, `30e04ca48188`, appeared about 13:11. The server dropped its connections at 13:12:02 and answered again by 13:12:17. Both revisions are ancestors of `origin/main` and descendants of the premise revision `72f501e30af4`. |
| Board revision | `30e04ca48188` |
| Visibility | `visible` at the start and the end |
| Protocol | `http/1.1` |
| Revision stream | Held from before the start until 13:12:02, when it failed with `ERR_INCOMPLETE_CHUNKED_ENCODING` during the redeploy. A new stream opened at 13:12:17. The client aborted it at 13:12:39 and opened another at 13:12:55, which was held at the end. The page streamed and fell back to HTTP checks only during the restart. |
| Held non-stream request | None during the interval. In the smoke run before it, a `POST /__agent-launch/reconciled` stayed open for more than 120 s. |

### Traffic by purpose: quiet part, 13:07:58 – 13:12:02 (244 s, stream held)

| Purpose | Count | Statuses | Encoded B | Decoded B | Interval between repeats |
| --- | --- | --- | --- | --- | --- |
| Sessions overview | 2 | 200×2 | 1,449,226 | 7,289,588 | 61 s |
| Taken plan file on branch, last commit, agent profile addition | 10 | 200×10 | 66,485 | 63,515 | Follows branch heads (see below) |
| Host status | 16 | 200×16 | 4,331 | 923 | 15 s |
| Automatic start messages inbox | 16 | 200×16 | 3,936 | 528 | 15 s |

- The Sessions overview reads were at 13:10:09 and 13:11:10. Each followed a
  new `machine-sessions-revision` value, and each was a full answer of about
  725 kB encoded and 3.6 MB decoded.
- In the same 244 s, the stream delivered 16 `machine-sessions-revision`
  events, about every 15 s, carrying 3 distinct revisions.
- The Taken-branch reads came in four bursts, at 13:10:15, 13:10:48,
  13:11:05 and 13:11:54. Each burst followed a stream `message` whose
  `observedBranches` had changed (a watched Taken story branch moved). A burst
  read the moved branch's plan file and its last-commit time, plus one agent
  profile addition read.

### Traffic by purpose: whole interval (300 s)

| Purpose | Count | Statuses | Encoded B | Decoded B | Interval between repeats |
| --- | --- | --- | --- | --- | --- |
| Sessions overview | 6 | 200×5, `ERR_CONNECTION_REFUSED`×1 | 2,898,969 (+1 unmeasured) | 14,580,641 | 15–61 s (median 16) |
| Taken plan file on branch | 4 | 200×4 | 63,426 | 62,230 | 17–49 s |
| Story review states | 2 | 200×2 | 55,618 | 55,188 | 37 s (each stream reconnect) |
| Host status | 19 | 200×19 | 5,141 | 1,094 | 15–27 s (median 15) |
| Automatic start messages inbox | 20 | 200×20 | 4,920 | 660 | 15 s |
| Agent profile addition | 3 | 200×3 | 1,627 | 742 | 17–49 s |
| Taken plan last commit on branch | 3 | 200×3 | 1,432 | 543 | 17–49 s |
| CI follow-up | 2 | 503×1, pending at the end×1 | 267 (+1 unmeasured) | 37 | 37 s (each stream reconnect) |
| Revision stream (reopened) | 2 | 200, `ERR_ABORTED`×1 | Unmeasured | 61,954 | 37 s |

### Unchanged-body repeats

| Purpose | Requests | Unchanged repeats | Decoded B repeated |
| --- | --- | --- | --- |
| Automatic start messages inbox | 20 | 19 (one 33 B body throughout) | 627 |
| Story review states | 2 | 1 | 27,594 |

Host status bodies differed on every read, as its CPU and free-disk figures
change.

### SSE events

| Event | Count | Data bytes | Notes |
| --- | --- | --- | --- |
| `message` | 15 | 12,540 | About every 16 s. `changed: false` throughout, with the revision, `askedAt` and `observedBranches`. |
| `machine-sessions-revision` | 16 | 1,264 | About every 15 s. 3 distinct revisions. |
| `review-states` | 2 | 61,896 | One per stream reconnect after the restart; identical bodies. |

Stream bytes during the interval were 15,506 B encoded and 14,580 B decoded on
the held stream. On the two reopened streams, encoding was unmeasured and
61,954 B were decoded.

## Interval 2: Project Intent CI status with chart and Proof

### Context

| Field | Value |
| --- | --- |
| View | Toolbar **Review changes** with nothing selected, then **CI status** in Project Intent. The panel showed 7 SVG elements and a `Proof` region. |
| Interval | 13:13:39.428 – 13:18:39.472 UTC (300.04 s) |
| Deployed revision | `30e04ca48188` at the start. Deployment `e3e4eb359b7e` appeared at 13:13:49, and the server dropped its connections at 13:14:22. Both are ancestors of `origin/main` and descendants of `72f501e30af4`. |
| Board revision | `e3e4eb359b7e` at the start. Trunk commit `47756d6c3` (13:14:07) became the stream's revision at 13:15:07. |
| Visibility | `visible` at the start and the end |
| Protocol | `http/1.1` |
| Revision stream | Held until 13:14:22, when it failed during the redeploy. Six streams were then opened at intervals of 30–45 s. Each received one `review-states` event and no `message` or `machine-sessions-revision`, and the client aborted each one (`ERR_ABORTED`) about 30 s after it opened. From 13:14:22 on, the page ran on HTTP checks: the Sessions overview was asked every 15 s. |
| Trunk CI runs that finished during the interval | None. From `gh run list --branch main --workflow ci.yml` after the run: `46887122084` (`30e04ca48`) was created 13:01:39 and finished `cancelled` at 13:12:43, 56 s before the interval. `46889016066` (`e3e4eb359`) was created 13:12:27 and was still `queued` or `in_progress` at 13:25:42. The interval shows no CI status transition, so it claims nothing about transition cost. |

### Traffic by purpose: before the restart, 13:13:39 – 13:14:22 (43 s, stream held)

| Purpose | Count | Statuses | Encoded B | Decoded B | Interval between repeats |
| --- | --- | --- | --- | --- | --- |
| Sessions overview | 2 | 200×2 | 1,450,211 | 7,294,609 | 24 s |
| Accepted attempt change wait | 1 | 200 | 833 | 619 | — |
| Automatic start messages inbox | 3 | 200×3 | 738 | 99 | 15 s |

### Traffic by purpose: whole interval (300 s)

| Purpose | Count | Statuses | Encoded B | Decoded B | Interval between repeats |
| --- | --- | --- | --- | --- | --- |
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

All Board and Intent reads, from the ref resolution through the CI proof, came
in one burst between 13:14:40 and 13:14:46. That burst followed the restart
and the new trunk revision. Project Intent's CI chart was not read again
during the interval.

### Unchanged-body repeats

| Purpose | Requests | Unchanged repeats | Decoded B repeated |
| --- | --- | --- | --- |
| Automatic start messages inbox | 20 | 19 | 627 |
| Story review states | 6 | 5 | 137,970 |
| Sessions overview | 18 read | 11 (unchanged answers of 96 B decoded and 290 B encoded) | 1,056 |
| CI follow-up | 5 | 4 (identical 503 body) | 148 |

### SSE events

| Event | Count | Data bytes | Notes |
| --- | --- | --- | --- |
| `machine-sessions-revision` | 5 | 395 | All before 13:14:22 on the held stream |
| `message` | 2 | 1,436 | Before 13:14:22 |
| `review-states` | 6 | 185,688 | One per reopened stream; identical bodies |

Stream bytes during the interval were 2,096 B encoded and 2,052 B decoded on
the held stream. On the six reopened streams, encoding was unmeasured and
185,862 B were decoded.

## Interval 3: selected story's CI comparison

### Context

| Field | Value |
| --- | --- |
| View | Taken card **Observe dashboard traffic after optimization** (published branch `claude/observe-dashboard-traffic-after-optimization`) selected through its card's empty area, then **Review changes**, then the Story Home tab **CI comparison**. |
| Card choice | Before the run, a candidate search tried the Taken cards in Board order. Six others showed no CI comparison panel within 30 s, and one of those could not be clicked. This card was the first whose panel showed a CI status: passed at `0cbd193`, run `46862748991`. The Recently done fallback was not needed. |
| Panel at reach | Panel text 5 s after the tab opened: "Checking the CI of claude/observe-dashboard-traffic-after-optimization… Reading CI comparison…". Its reads finished before the interval started; the interval contains no Intent request. |
| Interval | 13:19:24.168 – 13:24:24.173 UTC (300.01 s) |
| Deployed revision | `e3e4eb359b7e` throughout. No connection failed. |
| Board revision | The stream was opened at `47756d6c3`. Trunk commits `2b5eed04a` (13:19:28) and `a98d867aa` (13:20:07) reached the page as `message` events with `changed: true` at 13:20:05 and 13:20:26. |
| Visibility | `visible` at the start and the end |
| Protocol | `http/1.1` |
| Revision stream | Held for the whole interval; the page streamed. |

### Traffic by purpose: whole interval (300 s)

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

- **Board re-reads.** Two full Board re-reads started at 13:20:05 and
  13:20:42. Each read the backlog, done catalog, published sessions, agent
  profiles, 23 seeds, 11 plan files, 5 branch heads and the Taken plans. They
  account for 128 `/__authenticated-read` requests, 1,822,948 B encoded in
  total.
- **Later minutes.** From 13:21:00 to the end (204 s), the page made these
  requests:
  - 14 automatic start message reads (3,444 B);
  - 13 story notes reads (96,993 B);
  - 1 Sessions overview read (724,793 B);
  - 9 Taken-branch reads (71,762 B) after watched branch moves.
- **Sessions overview.** The five reads followed `machine-sessions-revision`
  changes: 20 events carried 6 distinct revisions.

### Unchanged-body repeats

| Purpose | Requests | Unchanged repeats | Decoded B repeated |
| --- | --- | --- | --- |
| Story notes | 20 | 19 (one 7,246 B body throughout) | 137,674 |
| Taken plan files and last-commit reads on unchanged branch heads | 28 | 12 | 113,300 |
| Agent profile avatar | 10 | 5 | 10,190 |
| Agent profile addition | 14 | 3 | 743 |
| Automatic start messages inbox | 20 | 19 | 627 |
| CI follow-up | 2 | 1 (identical 503 body) | 37 |

### SSE events

| Event | Count | Data bytes | Notes |
| --- | --- | --- | --- |
| `message` | 18 | 12,908 | About every 16 s. `changed: true` on 16 of them, from 13:20:05 on, relative to the stream's `at` revision. |
| `machine-sessions-revision` | 20 | 1,580 | About every 15 s. 6 distinct revisions. |

Stream bytes during the interval were 15,699 B encoded and 15,452 B decoded.

## Totals per interval

| Interval | Requests started | Encoded B (requests) | Decoded B (requests) | Stream encoded B | Stream decoded B |
| --- | --- | --- | --- | --- | --- |
| 1 Development | 61 | 3,031,400 | 14,763,089 | 15,506 (+ unmeasured reopened streams) | 76,534 |
| 2 CI status | 129 | 5,409,743 | 23,116,785 | 2,096 (+ unmeasured reopened streams) | 187,914 |
| 3 CI comparison | 185 | 5,625,810 | 20,198,542 | 15,699 | 15,452 |

## Limits of this baseline

- One page and one run per view. Each interval contains a transition: a
  redeploy in intervals 1 and 2, and trunk commits in interval 3. Interval 1's
  first 244 s is the only stretch with no redeploy and no trunk change.
- No trunk CI run finished during interval 2. The cost of a CI status
  transition on the chart is not measured.
- Backend work is not observed. Only the browser's requests and the serving
  code that names each purpose are recorded.
