# Retire the bulk Sessions read

**Identity:** SEED-490#retire-the-bulk-sessions-read

**Source:** [Retire the bulk Sessions read](../../seeds/SEED-490-retire-the-bulk-sessions-read.md#retire-the-bulk-sessions-read)

## Execution identity

Trunk Mode, Ai-chan, publisher codex-dashboard-service-490. Started from
96d107532 at Take afe3761ec. Created .worktrees/dashboard-service-490 on
codex/dashboard-service-490 under /Users/terryyin/git/open-dough. Integrate
into origin/main. CI on GitHub Actions terryyin/open-dough main, ci.yml
351271804, Codex coordinator dashboard-service-490,
observer /tmp/dough-ci-501/watch-ogmYP7 PID 19129 session 83090 cell g40:30.

## Goal and scope

Serve monitoring developers the machine overview and requested details.
Remove obsolete bulk production, wire data, helper dependencies and documentation.
Preserve records, notification evidence, scoped reads, fresh report text,
published project history, notes, terminal and Board functionality.

## Current decisions

This plan uses Trunk Mode (`--trunk`). Apply ADRs
[0001](../../../docs/adrs/0001-ubiquitous-language-accepted.md),
[0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
and [0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md).
Keep local launch observations distinct from published Git history.
[North Star](../../NORTH-STAR.md) topics “Make production code directly testable
instead of growing test support”, “Act as soon as the page allows” and “Plain
Vitest for unit tests; Playwright only for E2E” apply. Keep builders and test
the scoped answers directly. Reduce test support. No replacement bulk reader.

Local gate under AGENTS.md and the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Verify AC and run long macOS checks fully awake under `caffeinate -s -i`.
Prefix focused proofs with `npm run --silent lint -- --authored &&`, run affected
readers, typecheck, independently refactor and selectively format before
guarded delivery and observed CI.

## Premises and proof routes

At 96d107532, .worktrees/dashboard-service-cleanup, npm ci, Node 24, AC.
The execution checkout consumes the same revision of product and locked
dependencies. Only the seed, plan and assignment change during admission.

- `npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:backend -- agent-launch-sessions-listing agent-launch-sessions-history agent-launch-retained-session agent-launch-retained-attempt` passed 27 cases. MachineSessionObservation served exact host and opaque ID and one reconciled attempt by ID with one observation. The legacy fragment also held all Done records and other attempts. sessionsAdmission still accepts history. Add discriminating rejection and no eager detail encoding checks before removing it.
- `npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:frontend -- agent-launch-retained-` passed 8 Chromium cases including changed receipt, removal, late reply, retry and follow-up with a newer listing. The browser uses historyRevision only in retainedHistory for cache reuse. Reuse scoped reads and receipt checks, preserving freshness on reopen.
- Consumer trace through machineSessionsRevision, scopedSessionsAnswer and retainedHistory found only test readers of the aggregate, including replay and agentLaunchSessions. Existing keptAttempts can identify fixture attempts for scoped reads. Published history uses a separate Git boundary. Reuse the same overview for deltas and notification evidence.

## Execution evidence

The Dashboard client in machineSessionsReads checks the host and opaque ID.
SessionAttentionMessage and FollowUpSubject need the receipt, report and
landing. FollowUp.sessionContext reads the original request from the listing,
and the listing already has reportingReference for storySessions. LaunchSession
only reads first input state, intent and explanation. Startup receives known
listings directly, outside retained detail. reviewRunKey and
landingReportingReference use the server's stored records. The scoped client
has no use for the retained first input instruction, resolved follow-up
context, reporting command or landing capture authority. Remove their wire
copies and obsolete merge tests. Keep the stored evidence and test both the
trimmed reply and the consumer's current listing.

## Slices

### 1. Read retained detail only by session or attempt
Type: Behavior
Status: done

Behavior: Given Done sessions and resolved attempts, reading the overview
produces only listing facts and attempts needing attention. Refuse a bulk
history ask. Opening a retained session or following an attempt still returns
exactly its requested evidence and preserves current receipt and retry semantics.

Proof: Verify rejection through sessionsRequest and HTTP, overview fragments
with no serialization of omitted detail and settled attempts, overview changes
and unchanged gzip, and exact scoped detail. Exercise the backend sessions,
frontend sessions and affected launch and Sessions E2E readers with real
Dashboard requests. Carry changed wire fields through replay and documentation.
Typecheck and search for retired callers and selectors.

## Assessment

No further refinement needed. One read contract and its callers have one proof
loop. No remaining slice concern.

## Slice 1 result

The only bulk readers were tests. Removed the history audience, history
revision, second answer, digest and gzip cache. Existing attempts outside
the overview are still addressable by ID. Fixture readers use the existing
kept IDs to request a single attempt. Stored data and the server observation
for notifications and review are unchanged. Session reads now send the
session key, completion and landing. The page keeps its latest listing,
checks the receipt and fetches the current landing on each new Follow up.
Reload old tabs if necessary after deployment.

Compared the same synthetic 1,005 sessions and 1,034 reconciled attempts
at admission and after implementation. Counting JSON.stringify output
during the first and second fresh overview observations gave 10,828,859
and 4,874,045 bytes before, 1,374,141 and 68,811 after. Neither now
serializes any full Done record or reconciled attempt. This counts internal
work. Gzip overview on the wire was 258,796 then 258,749 bytes. One scoped
Codex response with a 560-byte report and landing was 4,841 then 1,327
bytes uncompressed. No live latency claim.

Coordinator inspected fixtures and observing assertions. 806 passed on AC
under caffeinate -s -i including the opted-in replay. Authored lint and both
type checks passed after removing unused mock parameters. Focused proofs
at the uncommitted implementation on Take, from open-dough/evidence in the
worktree Git directory, used the following commands.

- `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/sessions/` passed 324 backend cases including omitted serialization probes, malformed admission, deltas, gzip and exact scoped responses.

- `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- frontend-tests/sessions/` passed 132 Chromium cases including refreshed landing with same receipt, retry and stale reads.

- `npm run --silent lint -- --authored && npm run --silent test:e2e -- launches/ sessions/` passed 305 Playwright cases including HTTP refusal, actual scoped requests, launch restart and reconciliation.

- `npm run --silent lint -- --authored && npm run --silent test:e2e -- agent-terminal-avatar agent-launch-ad-hoc-terminal production-watcher-updates system-settings-feedback-maintenance-unchanged story-branch-retained-landing` passed 14 cases covering terminal, watcher, configuration and landed review.

- `npm run --silent lint -- --authored && DOUGH_SESSIONS_REPLAY=1 npm run --silent test:dashboard:backend -- sessions-replay` passed 1 replay, 260.4 kB gzip overview, 96-byte unchanged reply, 1,327-byte single session, median raw loop 28 ms vs informational target 20 ms and 4 ms net of idle time.

- `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- machine-session-revision-wire authenticated-read-revision-stream-ci-follow-ups agent-launch-codex-lifetime agent-launch-start-session-handoff agent-launch-start-session-landing-policy agent-terminal-codex agent-terminal-boundary && npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- page-owned-retained-attempt` passed 26 backend and 4 frontend cases covering machine observation, handoff, startup and page-owned attempts.

Observed the seeded Claude opaque ID and same-ID Codex peer in
agent-launch-retained-session.spec.ts against the exact raw answer. In
agent-launch-sessions-history.spec.ts, throwing toJSON probes on the retained
command and reconciled start run alongside an assertion on the visible
attention IDs. In agent-launch-retained-follow-up.spec.ts a controlled read
delivers a new landing to a reopened Done card with an unchanged receipt.
The Playwright agent-launch-retained-history.spec.ts inspects the actual
HTTP scopes, response and refusal. The production watcher, ad hoc terminal
and story branch retained landing readers verify restart and settlement.

Independent refactor complete. Consolidated the test overview reader in
retainedDetail.ts, narrowed held frontend replies through the production
schema in retained-session-card.ts and shared scoped request observations
in pageRequestNotes.ts. Rechecked the raw HTTP refusal and reply, the
attempt ID and terminal focus in agent-launch-ad-hoc-resolved.spec.ts,
and the retained serialization probes. No production or proof gap remained.
In refactor1.log, `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- agent-launch-sessions- agent-launch-retained- && npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- agent-launch-retained- recently-done-card-membership-mount && npm run --silent lint -- --authored && npm run --silent test:e2e -- agent-launch-ad-hoc-resolved agent-launch-retained-history` passed 52 backend, 14 browser and 3 E2E cases.

## Execution complete

Product advice: No change to the backlog. Scoped report and attempt reads
support existing monitoring, review and startup workflows. The eliminated
work was local JSON preparation. The synthetic replay showed a smaller
single-session response and little change in compressed overview bytes.
It does not establish a live network latency target.

Reviewed the admitted scope and examples at afe3761ec against 9a29d3d7b.
The E2E readers helped identify the old contract. The backend probes cover
omitted serialization and exact shape, frontend tests cover disclosure
races, and the real service verifies HTTP refusal and cross-page recovery.
No remaining product correction or worthwhile test relocation identified.
The published implementation is awaiting CI. Process review follows the
targeted intent check at wrap-up.
