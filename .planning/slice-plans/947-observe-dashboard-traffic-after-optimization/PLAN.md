# Observe dashboard traffic after optimization

**Identity:** SEED-338#observe-dashboard-traffic-after-optimization
**Source:** [Observe dashboard traffic after optimization](../../seeds/SEED-338-observe-dashboard-traffic.md#observe-dashboard-traffic-after-optimization)

## Goal and scope

Maintainers get a measured traffic baseline of the deployed dashboard's three
main views after the SSE and history optimizations. From it they get an
architecture recommendation and the next traffic optimization worth
investigating, or the evidence still missing.

Included: three passive 5-minute intervals (15 minutes total) on the
production dashboard at `http://127.0.0.1:4173`, project `open-dough`, from a
headless Chromium page driven by this worktree's Playwright. The intervals
cover these views:

1. Development with the Sessions sidebar open and **Recently done sessions**
   expanded.
2. Project Intent **CI status** with its chart and **Proof**.
3. A selected Taken story's **CI comparison**.

The report is a maintainer finding at
`docs/maintainer/dashboard-traffic-baseline.md`.

Exclusions: no production instrumentation or restart, no throwaway server or
GitHub request count, no phone path through Tailscale and Caddy, no other
projects, no hidden tabs or multi-tab load, and no product code change.

## Outside-in proof

| Promise (key example) | Owner | Observation |
| --- | --- | --- |
| Quiet Development view: held stream, its events and bytes, and every HTTP request grouped by purpose, with repeated unchanged reads called out | Slice 1 | Interval 1 of the observer run, tabulated in the report |
| Chart left open: traffic tied to any CI change that happened; a quiet interval claims nothing about transition cost | Slice 1 | Interval 2, with trunk CI runs that finished during the interval listed from `gh run list` after the run |
| Selected story's CI comparison measured in the same form | Slice 1 | Interval 3 |
| Conclusion with evidence: retain or refine the architecture, plus a next optimization and its success measure, or the missing evidence | Slice 2 | The report's conclusions section cites slice 1's tables |

## Slices

### 1. Maintainers read a per-view traffic baseline of the deployed dashboard

Type: Behavior
Status: done

Behavior: The deployed dashboard contains every recorded dependency, and the
three views are settled → each is left untouched for 5 minutes under passive
DevTools network observation → `docs/maintainer/dashboard-traffic-baseline.md`
gives each view's measured traffic by domain purpose.

The observer is a scratch script at the worktree root under a dot-name, for
example `.observe-traffic.mjs`, so it resolves `@playwright/test`. It is
deleted after the run; raw output stays in the job's temporary directory. Per
view it follows these steps:

- Open `/?project=open-dough` at 1400×900 and reach the view the way the
  premise probes did (below). Wait until the network is idle, then 10 seconds
  more, before starting the interval.
- Record the deployed revision (the newest directory under
  `~/.open-dough/dashboard/deployments/`, checked against `origin/main`), the
  view, the interval start, `document.visibilityState`, the response
  protocol, and whether a `/__authenticated-read` EventSource is held. A held
  stream means the page is streaming; no stream with recurring HTTP checks
  means it fell back.
- During the interval, record through CDP `Network.*` events only:
  - every request with method, path and query, status, type, and encoded
    (`dataReceived.encodedDataLength`, `loadingFinished`) and decoded sizes;
  - each SSE event with its name and data length, and the stream's encoded
    bytes during the interval;
  - any WebSocket frames.
  The interval sends nothing, clicks nothing, and reloads nothing.

The report gives each view these facts:

- the recorded context;
- a table by domain purpose: count, statuses including `304`, encoded and
  decoded bytes, and the interval between repeats;
- requests whose bodies did not change, compared by body hash where
  `Network.getResponseBody` can read them after the interval;
- SSE events by name, with count and bytes;
- which sizes are measured on the wire, decoded, or unmeasured.

Name each purpose from the serving code, for example the endpoint's handler.
Use the purpose, not only the URL.

Proof: the report's tables come from the observer's output for the three
intervals. Each interval lasts 300 s ± 5 s and records its context fields. A
view that could not be reached or did not settle is reported as not measured,
with the reason, and the remaining views still run.

Accepted proof (2026-12-02): one observer run, 13:07–13:24 UTC, recorded in
`docs/maintainer/dashboard-traffic-baseline.md`. The three intervals lasted
300.01 s, 300.04 s and 300.01 s, and each records its context.

- Interval 1 has a quiet stretch of 244 s and then a redeploy.
- Interval 2 has a redeploy. After it, every reopened stream was aborted by the
  client after about 30 s, so the page fell back to HTTP checks.
- Interval 3 kept its stream held and contains two trunk commits.
- No trunk CI run finished during interval 2.
- Interval 3 used this story's own Taken card; the fallback was not needed.

Learnings:

- Playwright's `networkidle` never settles while the EventSource is held.
  Settling instead means no new request for 1 s and no non-stream request
  younger than 30 s still in flight.
- Chromium reports 0 encoded bytes for streams opened during an interval, so
  those bytes are unmeasured.
- The deployed revision was read only at launch. Redeploys inside an interval
  were located from deployment-directory times and connection failures.
- The slice used 16.9 of its 15 active minutes, because the 15-minute
  measurement runs inside the slice clock.

### 2. Maintainers get an evidence-backed architecture recommendation and next optimization

Type: Behavior
Status: done

Behavior: Slice 1's baseline exists → the maintainer reads the report's
conclusions → it recommends what to retain or refine in the browser-to-backend
communication architecture, and names the next traffic optimization worth
investigating with a proposed success measure. Without enough evidence, it
names the missing evidence instead.

The conclusions compare options on user-visible freshness, requests and bytes,
backend work inferred from the serving code for each observed request, and
fidelity to the domain model (ADR 0002 §5). Every claim cites a row from
slice 1. The success measure follows ADR 0010: a matched 5-minute interval on
the same view, with its before and after count or bytes. The report proposes
any ADR change only as a recommendation for the maintainer.

Proof: each conclusion cites the slice-1 rows it rests on. The report names
whether the intervals included a status transition and limits its claims to
what was observed.

Accepted proof (2026-12-02): the report's `## Conclusions` section cites a
slice-1 row for every claim. It states that every interval contained a
transition and that no CI status transition was observed. Its recommendations:

- Retain the SSE stream, the host-status poll and the Sessions overview's
  revision header.
- Refine stream recovery after a redeploy, Taken-branch re-reads on unmoved
  heads, whole-Board re-reads per trunk change, and the unchanged 15 s
  story-notes and inbox polls.
- The next optimization is shrinking the full Sessions overview answer. It
  needs a quiet 5-minute "before" interval.
- Candidate follow-ups for the maintainer: streams aborted after the redeploy,
  and `ci-follow-up` answering 503.

Learning: the report sits at the 250-line file-size limit after slice 1's
tables were merged, so any further addition needs a split.

## Execution complete

Product advice: The baseline answers the story's question within its limits.
Each refinement it recommends keeps ADR 0002 §5's pinned published reads, and
no correction is needed. Three follow-ups are worth the maintainer's choice:

- Rerun the Development interval while trunk and deployment are quiet, before
  any Sessions overview change. That gives the next optimization its missing
  quiet 5-minute "before" measurement, as ADR 0010 asks.
- Investigate the reopened revision streams after a redeploy. In interval 2
  they got no `message` and the client aborted each one, so the page fell back
  to HTTP for the rest of the interval, costing 19 overview reads (4.35 MB).
- Investigate the `ci-follow-up` answer of 503 in every interval.

This traffic work sits outside the current near-future direction (intent
review). It was queued as the consumer of the delivered SSE and history
stories, so it is no digression. The process findings are recorded as DD-672
(recurrence) and DD-677 in `DearDough.md`.

## Decisive premises

| Premise | Consuming operation | Observation (form and profile) | When | Result |
| --- | --- | --- | --- | --- |
| The deployed dashboard contains every recorded dependency | Slice 1 interval context | `git merge-base --is-ancestor` of each dependency's accepted integration against the deployed directory's revision `72f501e30af4` | 2026-12-02 | All six dependency integrations are ancestors of the deployed revision |
| Headless Chromium CDP observes the dashboard's HTTP requests, SSE events and stream bytes passively | Slice 1 observer | 30-second scratch run of the slice's observer form (worktree Playwright after `npm ci`, CDP `Network.enable`, the production page at `/?project=open-dough`), then deleted | 2026-12-02, deployed `72f501e30af4` | Observed: one `/__authenticated-read` EventSource over `http/1.1` with 31,424 encoded bytes; events `machine-sessions-revision` (79 B) and `message` (360 B); recurring `GET /__agent-launch/automatic-start-messages` about every 15 s (246 B total); a 52 kB encoded `opendough-knead.svg` re-fetch; `visibilityState` `visible` |
| Development with Recently done sessions is reachable | Slice 1 interval 1 | Scratch run: open `Sessions` if `complementary "Sessions sidebar"` is hidden, then expand region `Recently done sessions` through its header button | 2026-12-02 | Region expanded with 20 entries |
| Project Intent CI status with chart and Proof is reachable | Slice 1 interval 2 | Scratch run: toolbar `Review changes` with nothing selected → `main "Intent"` → tab `CI status` | 2026-12-02 | Panel visible with 7 SVG elements and a `Proof` region |
| A selected story's CI comparison is reachable | Slice 1 interval 3 | Scratch run: click the empty area of a `.story-card` → `Review changes` → `Story Home` tab `CI comparison` | 2026-12-02 | Visible. The first card was Preparing and showed "no CI status"; slice 1 selects a Taken card with a published branch |

Unverified remainder: whether a Taken story's CI comparison has a published
branch when the slice runs. If no Taken card has one, interval 3 uses a
Recently done story's CI comparison and the report names the choice. This does
not change sizing.

## Current decisions

- Sequential single-page intervals: each view is measured alone, so traffic
  is attributable to one view. Concurrent load is out of scope.
- The observer is scratch and not product code. A durable traffic check is a
  candidate follow-up, not part of this story.
- Execution runs in Trunk Mode (`--trunk`): the deliverable is one maintainer
  document and needs no story branch CI.

## Local verification

Follow the
[shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
No test code changes, so no focused suite applies. Before commit, run
`npm run --silent format` on the report. The run reads production only through
an ordinary browser page; it starts no paid native session.

## Concern evidence

Refinement was not needed: two slices with mapped proof and observed
premises. Slice 1's measurement time runs inside the observer command, so
active time is the script and the tables. This review found no remaining
slice-specific concern.
