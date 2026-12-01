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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

Maintainers can use a measured dashboard traffic baseline to refine the
browser-to-backend communication architecture and identify the next worthwhile
traffic optimization.

#### Scope to refine

- Observe for 15 minutes total across the main dashboard views after the
  prerequisite changes are deployed. Cover Development with the Sessions
  sidebar and **Recently done sessions** visible, Project Intent **CI status**
  and its chart, and a selected story's CI comparison or **Proof** history.
  Record the revision, project, view, observation time, visibility, protocol,
  and stream or fallback status. Keep navigation and initial loading outside
  each measured interval.
- Capture only traffic the dashboard generates during those intervals. Use
  passive browser network observation for HTTP requests and responses, SSE
  connections and events, and WebSocket traffic if present. The observer sends
  no requests, triggers no reloads or actions, and induces no synthetic traffic.
- Report request and connection counts, transfer sizes where observable,
  repeated or unchanged reads, and idle or naturally occurring updates by
  view and domain purpose. Distinguish actual bytes from decoded sizes or
  unmeasured event sizes. A quiet window gives no evidence about a status
  transition that did not occur.
- Deliver two evidence-backed conclusions. Recommend what to retain or refine
  in the dashboard communication architecture and identify the next traffic
  optimization worth investigating, or name the missing evidence if the
  observation cannot support one. Compare options by user-visible freshness,
  requests and bytes, backend work where observed, and fidelity to the domain
  model. Keep any ADR decision with the maintainer.

#### Key example to refine

After the recorded dependencies land, prepare the major views and observe 15
minutes of their normal traffic without interacting during measurement. The
report ties the requests, updates, and bytes to named domain data and explains
which traffic serves the views. It cites that evidence for both an architecture
recommendation and a candidate optimization, with a proposed measure of success.

Follow [ADR 0010](../../docs/adrs/0010-definition-of-improvement-accepted.md)
for measured gains and [ADR 0002](../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
for direct mapping to domain concepts with the minimum necessary translation.
