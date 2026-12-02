---
id: SEED-338
status: active
planted: 2026-11-13
planted_during: Terry asked to observe dashboard traffic after the SSE and history optimizations land
trigger_when: the recorded dashboard optimization dependencies are satisfied
scope: story
---

# SEED-338 — Observe dashboard traffic after optimization

<a id="observe-dashboard-traffic-after-optimization"></a>

### Observe dashboard traffic after optimization

**Identity:** SEED-338#observe-dashboard-traffic-after-optimization
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-338#observe-dashboard-traffic-after-optimization","dependencies":[{"supplier":{"identity":"SEED-336#show-github-retry-on-the-dashboard","href":"seeds/SEED-336-live-dashboard-status.md#show-github-retry-on-the-dashboard"},"implementation":"Git-backed observation through GitHub backoff","rationale":"The observation is intended to measure the dashboard with Git-backed observation through GitHub backoff in use. Measuring before it lands would attribute its earlier traffic to the optimized dashboard.","condition":"During GitHub backoff a streaming dashboard keeps its connection and Git-backed Board reads, and only GitHub-backed detail waits.","state":"satisfied","resolution":{"revision":"bd614b273613baad1643384f3361b6491fd2f123","path":".planning/seeds/SEED-336-live-dashboard-status.md#show-github-retry-on-the-dashboard","summary":"The integrated Board retains one stream through trunk and watched branch updates, and HTTP fallback advances at the ordinary 15-second check during backoff. The cold First Visit journey opens from Git; the authenticated CI wait and mounted CI recovery cases show only GitHub acquisition held and reread at the directed time. The future deployed traffic observation remains this consumer's work.\nCondition satisfied: During GitHub backoff a streaming dashboard keeps its connection and Git-backed Board reads, and only GitHub-backed detail waits.\nAccepted integration: 7c5b29c81b9f6fa2db03fc916a2a11d340e44c46 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-335#keep-review-cues-current-with-sse","href":"seeds/SEED-336-live-dashboard-status.md#keep-review-cues-current-with-sse"},"implementation":"Story review delivery and stable completed-story links","rationale":"The observation is intended to measure the dashboard with story review delivery and stable completed-story links in use. Measuring before it lands would attribute its earlier traffic to the optimized dashboard.","condition":"Streaming pages receive review changes and keep confirmed sidebar cues steady without periodic review and unchanged-link reads.","state":"satisfied","resolution":{"revision":"89ab111313b10ffd2b320f9e9eb5c33de76decfd","path":".planning/seeds/SEED-336-live-dashboard-status.md#keep-review-cues-current-with-sse","summary":"Directly satisfied. Streaming pages receive review changes on the revision stream (e2e/stories/recently-done-review-state-refresh.spec.ts: another page shows mark and unreview with 0 review GETs, also during a GitHub wait). Confirmed sidebar links stay while re-read and all-linked projects are not re-read (dashboard/src/recentlyDoneShownLinks.ts; frontend-tests/sessions/recently-done-settled-links-mount.spec.ts: reveal and publication keep Needs review; quiet minute 4 to 0 catalog reads; frontend-tests/sessions/recently-done-review-stream-mount.spec.ts: 12 to 0 review reads). Integrated at c49ef4910 on origin/main.\nCondition satisfied: Streaming pages receive review changes and keep confirmed sidebar cues steady without periodic review and unchanged-link reads.\nAccepted integration: c49ef4910e11701316d0ca6411083b945029cf5b on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-336#stream-session-status","href":"seeds/SEED-336-live-dashboard-status.md#stream-session-status"},"implementation":"Live machine-session overview","rationale":"The observation is intended to measure the dashboard with live machine-session overview in use. Measuring before it lands would attribute its earlier traffic to the optimized dashboard.","condition":"The Board and sidebar receive observed session status over SSE without steady per-tab overview polling while streaming.","state":"satisfied","resolution":{"revision":"fe47e9f1ba125db463ea1137532a92e9db224fe1","path":".planning/seeds/SEED-336-live-dashboard-status.md#stream-session-status","summary":"The Board and Sessions sidebar show the machine session overview from their existing revision connection. The combined wire proof observed machine, review, and ordinary revision frames on one response. The matched 60-second browser measurement kept one SSE connection per visible tab and observed zero recurring overview GETs across two tabs, including one with Settings open. The single measured status update appeared within 248 ms of the settled machine change. The retained browser proof exercises recovery via conditional overview reads on stream release. Evidence is in the supplier plan under Reconcile integrated review-cue streaming.\nCondition satisfied: The Board and sidebar receive observed session status over SSE without steady per-tab overview polling while streaming.\nAccepted integration: 4512b6438e4f05fc5b5fcb5ca7e99e6d4cc2411e on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-336#stream-ci-follow-up-status","href":"seeds/SEED-336-live-dashboard-status.md#stream-ci-follow-up-status"},"implementation":"Live CI follow-up status","rationale":"The observation is intended to measure the dashboard with live ci follow-up status in use. Measuring before it lands would attribute its earlier traffic to the optimized dashboard.","condition":"Completed-story cards receive CI follow-up changes without recurring CI follow-up GETs while streaming.","state":"satisfied","resolution":{"revision":"52a4f46f7e3858d7ce2254228d92bd2d67f81bf6","path":".planning/seeds/SEED-336-live-dashboard-status.md#stream-ci-follow-up-status","summary":"The integrated Dashboard's Recently done card shows the settled CI follow-up on its existing revision stream with no further card GET in e2e/intent/recently-done-ci-automatic-repeat.spec.ts. The matched browser mount in dashboard/frontend-tests/intent/recently-done-ci-follow-up-stream-mount.spec.ts observed four recurring reads before the change and zero on one held stream afterwards. The combined candidate passed both the live card and review-stream journeys. The deployed traffic observation remains this consumer's work.\nCondition satisfied: Completed-story cards receive CI follow-up changes without recurring CI follow-up GETs while streaming.\nAccepted integration: fcfbc9c383867d6c6864dba10ef6904c1b89b7c6 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-331#read-ci-history-at-a-glance","href":"seeds/SEED-331-read-ci-history-at-a-glance.md#read-ci-history-at-a-glance"},"implementation":"Selected-story and scoped CI history","rationale":"The observation is intended to measure the dashboard with selected-story and scoped ci history in use. Measuring before it lands would attribute its earlier traffic to the optimized dashboard.","condition":"Selected-story CI comparison and scoped chart views use their compact history responses with the intended evidence preserved.","state":"satisfied","resolution":{"revision":"33eb3f8cd99cb7e9131d072bf06576ef01cf3eaa","path":".planning/seeds/SEED-331-read-ci-history-at-a-glance.md#read-ci-history-at-a-glance","summary":"Satisfied by the integrated SEED-331 glance read (trunk 743adc4). The Done CI comparison and the entry, folder and file scope history views request `history=glance` (dashboard/src/ciHistoryGlanceCapability.ts, authenticatedIntentCiHistoryRead.ts); dashboard/backend-tests/intent/ci-history-glance-compatibility.spec.ts records both current readers sending it, and ci-history-slim-response.spec.ts proves the answer carries dated measurements, typed gaps with reasons, segments, the selected endpoint, provenance and compact reference figures without membership, median or run links, while the default answer and the follow-up ledger keep their full evidence (intent-ci-follow-up.spec.ts). Project Intent's top-level CI status history still reads the full answer, which SEED-337 covers.\nCondition satisfied: Selected-story CI comparison and scoped chart views use their compact history responses with the intended evidence preserved.\nAccepted integration: 743adc47f17567c45ef4a40e2752e00f46b37e8f on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-337#read-only-the-history-the-dashboard-needs","href":"seeds/SEED-337-dashboard-history-reads.md#read-only-the-history-the-dashboard-needs"},"implementation":"Scoped session and Project Intent history reads","rationale":"The observation is intended to measure the dashboard with scoped session and project intent history reads in use. Measuring before it lands would attribute its earlier traffic to the optimized dashboard.","condition":"Recently done sessions and Project Intent CI history use the smaller initial reads and retrieve additional evidence when inspected.","state":"satisfied","resolution":{"revision":"c2cccc399fee8160775597fc93e2bcce04bb3878","path":".planning/seeds/SEED-337-dashboard-history-reads.md#read-only-the-history-the-dashboard-needs","summary":"The matched Chromium recordings in slice-plans/926-read-only-the-history-the-dashboard-needs/browser-measurement.md observe session overview plus history transfer dropping from about 1.51 MB to 320 kB, with zero history requests on list expansion or reveal, and Project Intent history dropping from 4,524 to 3,291 B on first view. Exact session and attempt reads were proved at their typed and browser boundaries. Project Intent requests one entry on mark activation or the displayed window on evidence disclosure. The integrated checkout passed the focused Sessions stream, detail, launch and CI history journeys. This proves the supplier condition for the queued deployed observation.\nCondition satisfied: Recently done sessions and Project Intent CI history use the smaller initial reads and retrieve additional evidence when inspected.\nAccepted integration: f236144abf792360739b2c74a141a702c24f493c on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/947-observe-dashboard-traffic-after-optimization/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"ebc68d051e182162a0731cd95d0dc14feb71304475375bd639f237c46c390f1a","plan":"cd218cec65984143288018f948198dee125c0d2dec87360dc100277553b2b92d"}}
```

#### Goal

Maintainers get a measured baseline of the traffic the deployed dashboard
generates while its main views sit open after the SSE and history
optimizations. They use it to decide what to retain or refine in the
browser-to-backend communication architecture and which traffic optimization,
if any, is worth investigating next, instead of guessing from code.

#### Scope

- Observe the production dashboard at `http://127.0.0.1:4173` on the deployed
  revision that contains every recorded dependency, with the `open-dough`
  project selected, from a headless Chromium page driven by this worktree's
  Playwright. Record the revision, project, view, interval start and length,
  page visibility, protocol, and whether the page streamed or fell back to
  HTTP checks.
- Measure 15 minutes in total as three 5-minute intervals, one per view:
  Development with the Sessions sidebar and **Recently done sessions**
  visible; Project Intent **CI status** with its chart; and a selected story's
  CI comparison or **Proof** history. Navigation, initial loading and settling
  happen before each interval starts and are not counted.
- Capture only traffic the dashboard page generates during each interval,
  through passive DevTools network events: HTTP requests and responses, SSE
  connections and events, and WebSocket traffic if present. During an interval
  the observer sends no requests, interacts with nothing, reloads nothing and
  induces no synthetic traffic.
- Report per view and domain purpose: request and connection counts, transfer
  sizes, repeated or unchanged reads (for example `304` or identical bodies),
  and idle or naturally occurring updates. Label each size as encoded bytes on
  the wire, decoded body size, or unmeasured. A quiet window gives no evidence
  about a status transition that did not occur.
- Deliver two evidence-backed conclusions: what to retain or refine in the
  dashboard communication architecture, and the next traffic optimization worth
  investigating with a proposed measure of success, or the evidence still
  missing if the observation cannot support one. Compare options by
  user-visible freshness, requests and bytes, backend work where observed, and
  fidelity to the domain model. Any ADR decision stays with the maintainer.
- The report is a maintainer finding in `docs/maintainer/`; the observer
  script is scratch and is deleted after the run.

Scope limits: backend work is inferred only from the browser traffic and the
deployed code that serves it; production is not instrumented or restarted, and
no throwaway server or GitHub request count is part of this story. The phone
path through Tailscale and Caddy, other projects, hidden or background tabs,
and multi-tab load are not observed. The story changes no product code.

#### Key examples

- **Quiet Development view.** The `open-dough` Board has settled with
  Recently done sessions expanded; for 5 minutes nobody touches it. The report
  shows one held revision stream, the events that arrived on it and their
  bytes, and every HTTP request issued in the interval grouped by purpose
  (for example session overview, review cues, CI follow-up), with any
  repeated unchanged read called out.
- **Chart left open.** Project Intent CI status shows its chart; during the
  interval a trunk CI run may or may not finish. If one finishes, the report
  ties the resulting events and reads to that domain change; if none does, it
  says the interval shows only idle traffic and claims nothing about
  transition cost.
- **Conclusion with evidence.** The report recommends, for example, keeping
  the single revision stream, citing its idle bytes per minute, and names the
  largest remaining recurring read as the candidate optimization with a
  success measure such as "zero recurring reads of X over a matched 5-minute
  interval". If every view was silent apart from the stream, it says no
  traffic optimization is warranted now and names what evidence would change
  that.

Follow [ADR 0010](../../docs/adrs/0010-definition-of-improvement-accepted.md)
for measured gains and [ADR 0002](../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
for direct mapping to domain concepts with the minimum necessary translation.
