# Open and refresh the Board over a slow connection

**Source:** [Selected story](../../seeds/SEED-457-dashboard-traffic-follow-ups.md#open-and-refresh-the-board-over-a-slow-connection)
**Identity:** SEED-457#open-and-refresh-the-board-over-a-slow-connection

## Goal and scope

Reduce the browser bytes needed to read current project work over Tailscale.
Keep the first useful cards, complete published facts, all destinations and
live freshness. Exclude upstream transport, machine history and terminal output.
Use the seed's phone replay as exploratory evidence. Keep a smaller initial
transfer and smaller routine updates only with equivalent behavior.

## Outside-in proof

Use production Playwright requests and existing Board journeys, plus HTTP
tests at the authenticated boundary. Keep Git and machine evidence separate.
AGENTS.md local gate on awake macOS with AC power uses `caffeinate -s -i`
for long checks and `npm run --silent lint -- --authored &&` before each
focused runner. Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Run selective formatting, the check-only commit hook and hosted CI.
Independent refactor before each delivery.

## Ordered slices

### 1. Open the visible Board first

Type: Behavior
Status: done
Estimate: 12 active minutes

Behavior: The opening Board asks only for visible portrait assets and defers
enlargements until interaction. Load terminal and review implementations on
demand. Paging, hover, keyboard, direct navigation, loading and recovery work.
Proof: Observe requested resources in a production phone Board journey, reveal
a hidden column and check its portrait. Exercise roster, terminal and review
entry. Compare built initial assets with the deployed 503 kB gzip JS baseline.
Premise: The deployed phone replay mounted 11 portraits in hidden columns
2 and 3 and fetched 1,018,194 bytes. Splitting PageFrame and boardOrIntent
in a disposable build reduced initial JS to 339 kB and showed 15 cards.
Reuse column paging visibility, CSS hover and React lazy boundaries. Preserve
the alternate cartoon path, existing fallback and reduced motion.

The production preview loaded only the visible column’s small sheet on a
390 × 844 phone. In e2e/stories/board-opening-resources.spec.ts, paging
requested the next sheet, hover requested its enlargement, and opening Terminal
and Review requested their scripts and showed the session and Intent. A replaced
script showed loading and recovery. The failure fixture must refuse both
preload and import until reload. The eight focused journeys passed after that
repair. The wider 75 journeys and 232 mounted tests covered keyboard, touch,
reduced motion, cartoon and human avatar fallback and retained destinations.
The three initial scripts in dashboard/dist/index.html totaled 343.26 kB
gzip in Vite’s build report (down 32% from 503 kB). This is an asset size
comparison. No live Tailscale latency measurement was taken.

Independent refactor unified the ordered columns and named the request
checks. Rechecked the eight journeys, mounted tests and build.

Accepted commands run under the AC power wrapper above

- `npm run --silent lint -- --authored && npm run test:e2e -- agent-roster.spec.ts agent-terminal-done-reopen.spec.ts story-card-review-intent.spec.ts board-opening-resources.spec.ts`
- `npm run --silent lint -- --authored && npm run test:e2e -- stories/ agent-terminal-done-reopen.spec.ts story-card-review-intent.spec.ts agent-terminal-avatar.spec.ts intent-ci-follow-up-return.spec.ts`
- `npm run --silent lint -- --authored && npm run test:dashboard:frontend -- navigation/ stories/`
- `npm run --silent lint -- --authored && npm run build:dashboard`

### 2. Transfer large Board responses compressed

Type: Behavior
Status: done
Estimate: 8 active minutes

Behavior: A capable browser receives large successful authenticated JSON
compressed. Respect refusal and preserve plain reads, images, failures,
no-store and instantaneous event delivery.
Proof: HTTP boundary comparison with gzip, identity and refusal plus existing
stream tests. The pinned 416,522-byte listing compressed to 136,199 bytes in
the replay. Share negotiation from agentLaunchResponse with authenticatedRead.

The authenticated boundary now negotiates gzip for successful JSON answers
of at least 1 KiB. Encoding is asynchronous and reuses launch negotiation.
The raw HTTP tests in authenticated-read-encoding.spec.ts verified fewer
bytes, exact decoding, length, Vary, no-store and timing with 12 published
session records. Both an omitted header and an explicit refusal with wildcard
produced plain data. Short checks, images, login failures and prompt event
delivery remained uncompressed. All 45 selected cases passed, including
machine-session negotiation and order reconstruction. Proof remained valid
after 6865a3f8f because the intervening repair touched only views and a
mounted test. The repaired deferred views open on script completion even with
a paused page clock. All 22 selected browser cases and four mounted cases
passed and initial JavaScript measured 343.24 kB gzip after the repair.

Independent refactor found no change necessary.

Accepted command under the AC power wrapper above

- `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- --workers=1 authenticated-read-http.spec.ts authenticated-read-encoding.spec.ts authenticated-read-revision-stream.spec.ts agent-launch-sessions-encoding.spec.ts agent-launch-sessions-changes.spec.ts`

### 3. Follow publications without retransmitting unchanged records

Type: Behavior
Status: done
Estimate: 15 active minutes

Behavior: With a known page baseline, reuse unchanged Board answers across
pins including same-head branch plans. A one-session publication transfers
only the changed listing entries. Handle removals, reorder, source isolation,
changed heads and unavailable baselines. Keep current permission checks.
Proof: Extend unchanged-records-refresh and focused authenticated boundary
cases with wire observations and correct resulting facts. Include fresh tab,
changed or missing evidence and restart. Target less than 10 kB of Board
response bodies for the example session-only change.
Premise: The pinned server returned 647 then 648 records. One addition was
the entire difference. The 17 successful reads included 13 unchanged files.
Use the existing authenticatedGet and authenticatedRead boundary to validate
content before reusing a held answer. Reuse machineSessionsAnswer's base
and target principle for ordered published records. Keep memory bounded and
fall back to full data. Existing per-pin checks continue to guard reachability.

A successful authenticated read can now confirm the page’s accepted
answer by digest with current metadata. The source, exact query including
branch and branch head, and validated answer determine reuse. Every call
still checks permissions and reachability. Page memory is capped at 128
answers and 8 Mi serialized characters. The server keeps fingerprints for
at most eight session lists of up to 8,192 entries. An unavailable base
falls back to full data. No private answer is persisted.

The new production journey in unchanged-records-refresh.spec.ts showed
the original and newly published session on the same Done card. A fixture
with 647 sessions sent 18,334 encoded bytes of Board JSON on open and
1,595 in nine successful responses when session 648 was published.
The exploratory print was moved to a test attachment after the quiet
reporter rejected stdout. The final test enforces less than 10,000 bytes,
the current pin, unchanged planning bodies omitted and only one added
session on the wire. These figures exclude headers, streams and tunnel
overhead. The existing journey covered a second tab and a restart.

Backend rejection and moved-head tests preserved reachability, project
isolation and current facts. Chromium readers reconstructed order, edits
and removals and recovered from invalid changes. The independent refactor
shared schema types and centralized the cancellation guard. Focused HTTP,
Chromium and production checks passed as did 133 overlapping observation
and published-session journeys.

A separate local serialization replay read the two pinned Git trees with
publishedRecordFromText in path order. For e7ce49efd the full 647-record
listing occupied 416,131 bytes and 136,062 gzip. At a8ba7affd it occupied
416,522 bytes and 136,199 gzip. Passing the first token to BoardTransfers
for the second listing and applying encodedJson sent 560 bytes (a run of
450, the added record and a run of 197). This measures only that listing.
The final build’s three initial scripts totaled 343.96 kB gzip (503 kB
deployed baseline). No live mobile network latency was measured.

Accepted commands under the AC power wrapper above

- `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- --workers=1 authenticated-read-http.spec.ts authenticated-read-encoding.spec.ts authenticated-read-reuse.spec.ts authenticated-branch-read-boundary.spec.ts authenticated-read-verified-branches.spec.ts published-session-listing.spec.ts`
- `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- observation/ machine-session-stream-changes.spec.ts`
- `npm run --silent lint -- --authored && npm run --silent test:e2e -- unchanged-records-refresh.spec.ts board-opening-resources.spec.ts`
- `npm run --silent lint -- --authored && npm run --silent test:e2e -- observation/ recently-done-published-sessions.spec.ts`
- `npm run --silent lint -- --authored && npm run build:dashboard`

## Current decisions

Execution started at Honoka-chan’s claim c945384fc on codex/board-roaming-457
in .worktrees/board-roaming-457 (created at c24dfd166, planning df10539a5).
The publisher codex-open-and-refresh-the-board-over-a-slow-connection-457
uses origin/main under coordinator board-roaming-457. CI watches push events
for that target in terryyin/open-dough (ci.yml).

This plan uses Trunk Mode (`--trunk`) for incremental deployment and feedback.
[ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
keeps Git authoritative and live status on SSE. [Review in Intent](../../../docs/dashboard-ux-ui-north-star.md#review-in-intent)
retains direct destinations and file filters. [ADR 0010 — Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
requires comparing useful results at the same boundary. Each slice uses
existing domain reads and adds no durable state. No plan refinement needed.
Each step has its own external observation. No outstanding slice concern identified.

## Learnings

CI run 50568463577 spent 13.24 s on the first listing alone. A delayed
Git fixture reproduced the 30 s timeout on the second pin. The maintained
journey now exercises 200 to 201 records with distinct commit pairs and
requires the full listing alone to exceed 10,000 encoded bytes. The same
budget, one added session, body reuse and visible Done card checks stand.
The repaired journey passed with the same Git delay and ordinary runs.
See [the diagnosis](diagnosis-refresh-budget.md) for commands and results.
The measured 647 to 648 comparison above still describes the same product.

## Story obligations

## Execution complete

Product advice: Keep the queued monitoring story next. Smaller initial
JavaScript and a bounded one-session update address Board reads while
completed machine history and repeated notes still have separate costs.

Published implementation comprises b6d19c3c3 (visible opening), 6865a3f8f
(view delivery and session test timing), 08f1d34c4 (gzip) and 2969e3785
(validated reuse). The subsequent CI fixture repair keeps that product unchanged.
Planning and assignment commits are excluded. Review
found no outstanding product correction. The production journeys observe
actual imports, imagery, recovery and the cost of a publication. HTTP
and browser reader checks cover negotiation, authority and reconstruction
at their respective boundaries. The tests verified the changes during
development. The frozen-clock failures drove the script delivery repair.
The direct Git replay strengthens the size comparison. Latency over a
live Tailscale connection remains unmeasured.

The project’s immediate product direction concerns reviewable intent.
These urgent travel improvements keep Intent and terminal destinations
reachable through the existing published and live evidence boundaries.
Hosted validation remains with CI. Process review follows the targeted
coverage check in wrap-up.
