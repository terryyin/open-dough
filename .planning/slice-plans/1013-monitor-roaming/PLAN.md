# Use less roaming data while monitoring sessions

**Identity:** SEED-457#use-less-roaming-data-while-monitoring-sessions

**Source:** [Monitoring examples and scope](../../seeds/SEED-457-dashboard-traffic-follow-ups.md#use-less-roaming-data-while-monitoring-sessions).

## Goal and scope

Lower the traffic between the traveling browser and Dashboard server over
Tailscale. Keep complete access and interactive fidelity. Exclude upstream Git,
GitHub calls, retention changes and changes to polling intervals.

## Current decisions

This plan uses Trunk Mode (`--trunk`). Each independent read or stream
has one existing owner. Use the retained Session reader for detail, validate
local notes by content after admission, and let WebSocket negotiate compression.
Do not introduce another store, queue, or terminal protocol.

Follow [ADR 0001 Ubiquitous language](../../../docs/adrs/0001-ubiquitous-language-accepted.md),
[ADR 0002 Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
and [ADR 0008 Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md).
Keep local Session evidence distinct from published progress. Preserve the typed
wire contracts and the interactive terminal's WebSocket boundary.

Apply [North Star](../../NORTH-STAR.md) “Make production code directly testable
instead of growing test support”, “Act as soon as the page allows” and “Plain
Vitest for unit tests; Playwright only for E2E”. Exercise production contracts,
use existing builders and act directly in mounted Vitest Chromium cases.

Local gate per AGENTS.md and the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md):
check AC with `pmset -g batt`, run long checks fully awake under `caffeinate -s -i`,
prefix focused commands with `npm run --silent lint -- --authored &&`. Check
changed types and importers, run affected readers per executable proof, refactor
independently, selectively format, then guarded delivery and observed CI.

## Premises and proof routes

Observed at 7e8ba5a9c in the owned worktree, Node 24 on AC. After npm ci,
`npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- agent-launch-sessions-listing agent-launch-retained-session story-notes agent-terminal-reopen && npm run --silent test:dashboard:frontend -- agent-launch-retained-`
passed 41 backend and 4 Chromium cases. These are routes and baselines.
Each slice adds discriminating proof before changing its answer.

- SessionsAnswerFragments with the listing spec's replayRecords, observed launches
  and aMachineAnswer without attempts, via `node --experimental-transform-types --input-type=module`:
  1,000 Done and five open, 314,354 B gzip, 258,704 B after removing only Done
  message text in the serialized answer. Whole listing equality includes reports.
  Follow-up and history mounts requested one session and merged landing detail
  without reverting newer listing facts. SessionAttentionMessage reads the text
  on expansion, sessionShown needs outcome and receipt even when collapsed.
- The deployed observation supplied for this seed repeated 7,246 bytes of notes
  every 15 s. Local setting state sequences GETs and saves. Current request and
  store fixtures admitted reads and returned notes, while localJsonEndpoints
  serializes the entire answer. BoardTransfers requires Git revisions that these
  local answers lack. Reuse its validator principle and local origin checks.
- The 2026-12-20 local ws probe supplied at handoff reduced 100 synthetic
  22-row ANSI redraws from 157,380 B raw to 14,599 B on the wire with exact
  output, no context takeover and a 1,024-byte threshold. Same ws dependency
  and messages suffice for feasibility. AgentTerminals currently omits negotiation.
  Prove the actual upgrade, fidelity and fallback on this boundary in slice 3.
  Neither sample estimates carrier charges or observes live private sessions.

## Slices

### 1. Inspect older reports without downloading all of them on opening
Type: Behavior
Status: planned

Behavior: Opening a large history keeps all ordered listing facts and open
sessions while deferring Done report text. Opening a report or following up
obtains the current detail on demand. A removed session or a newer receipt
cannot show an obsolete message. Preserve quiet and attention semantics.

Proof: Exercise SessionsAnswerFragments and the scoped read with observed
launch records, compare overview bytes and full records. Run sessions backend
and mounted sessions readers including paged rows, Board placement and counts.
Use a controlled MachineReadSource in Chromium for late replies, retry,
disclosure and follow-up. Preserve authoritative follow-up context on the server.

### 2. Read changed story notes without retransmitting unchanged bodies
Type: Behavior
Status: planned

Behavior: After the first read, unchanged project notes need no repeated
body. Edits, deletions, project changes and errors still reach the reader.
No older answer supersedes a newer successful save.

Proof: At the local notes HTTP and browser read boundary, compare first,
unchanged and changed bodies and parsed results using real typed notes and
a temporary store. Check project isolation, admission, unreadable and mutation
paths. Run notes readers and shared setting consumers implicated by changes.

### 3. Transfer live screen redraws compactly
Type: Behavior
Status: planned

Behavior: A terminal that negotiates compression receives large redraws over
fewer bytes. Input, text order, binary controls and clients without compression
continue to work without extra batching.

Proof: Measure bytes at the real terminal WebSocket upgrade for repeated
ANSI frames with and without negotiation, verify exact output, controls and
interactive input. Use a controlled host attachment at the native boundary.
Run terminal and session attachment readers.

## Review

Three independent proof loops, each within one 15-active-minute slice.
No further refinement needed. No remaining slice-specific concerns identified.

## Learnings

## Story obligations
