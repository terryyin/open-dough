# Retire the bulk Sessions read

**Identity:** SEED-490#retire-the-bulk-sessions-read

**Source:** [Retire the bulk Sessions read](../../seeds/SEED-490-retire-the-bulk-sessions-read.md#retire-the-bulk-sessions-read)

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

## Slices

### 1. Read retained detail only by session or attempt
Type: Behavior
Status: planned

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
