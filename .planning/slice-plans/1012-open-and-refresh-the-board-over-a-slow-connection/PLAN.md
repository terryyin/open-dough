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
Status: planned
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

## Story obligations
