# Use less roaming data while monitoring sessions

**Identity:** SEED-457#use-less-roaming-data-while-monitoring-sessions

**Source:** [Monitoring examples and scope](../../seeds/SEED-457-dashboard-traffic-follow-ups.md#use-less-roaming-data-while-monitoring-sessions).

## Execution identity

Akiho-chan, publisher `codex-monitor-roaming-457`, Trunk Mode from
240446062 at Take 7da5b3280. Owned checkout
`.worktrees/monitor-roaming-457`, branch `codex/monitor-roaming-457` in
`/Users/terryyin/git/open-dough` (integration). Authorized origin/main.
GitHub Actions terryyin/open-dough main, CI (ci.yml, 351271804).
Codex coordinator roam457-codex, observer /tmp/dough-ci-501/watch-oMkf5U,
PID 11874, session 9018, cell g26:39.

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
Status: done

Behavior: Opening a large history keeps all ordered listing facts and open
sessions while deferring Done report text. Opening a report or following up
obtains the current detail on demand. A removed session or a newer receipt
cannot show an obsolete message. Preserve quiet and attention semantics.

Proof: Exercise SessionsAnswerFragments and the scoped read with observed
launch records, compare overview bytes and full records. Run sessions backend
and mounted sessions readers including paged rows, Board placement and counts.
Use a controlled MachineReadSource in Chromium for late replies, retry,
disclosure and follow-up. Preserve authoritative follow-up context on the server.

Accepted proof on the Take plus owned edits. With temporary sessions and
real typed reads, agent-launch-retained-session caught the former exposed
message. agent-launch-sessions-listing compares ordered listings and full
history on 1,000 Done and five open records. Same-shape gzip comparison without
attempts fell from 314,353 to 258,802 B. The server replay with attempts sent
260.4 kB gzip. Sessions passed 327 backend and 131 Chromium plus the opt-in replay.
The mounted agent-launch-retained cases observed missing disclosure and stale
content before the fix and now check retry, changed receipt, mismatched and
removed records, direct and story follow-ups. Follow-up readers passed 62
backend and 171 Chromium, including authoritative first input. 21 E2E passed
including agent-launch-done-listing comparing the whole Board, sidebar and
opened report with full answers. Commands under caffeinate, from the worktree.
Independent review consolidated the listed report lookup and Done fixture.
Removing an accidental runtime schema import from sessionListing resolved
a module cycle. Rechecked affected readers, 389 backend, 283 mounted and
18 E2E passed.

- `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- sessions/ && npm run --silent test:dashboard:frontend -- sessions/`

- `npm run --silent lint -- --authored && node --experimental-transform-types --input-type=module < "$(git rev-parse --git-path open-dough/evidence)/s1-replay.mjs" && node_modules/.bin/eslint --max-warnings=0 --no-warn-ignored -- $(git diff --name-only) $(rg -l "SessionEntry\.tsx|SessionAttentionMessage\.tsx|StartSession\.tsx|FollowUp\.tsx|FollowUpSubject\.tsx|LaunchDisclosure\.tsx|completionReport\.ts|followUpContext\.ts|launchRecord\.ts|retainedHistory\.ts|sessionCapabilities\.ts|sessionListing\.ts|sessionShown\.ts" --glob "*.{tsx,ts,mjs}") && npm run --silent test:dashboard:backend -- agent-launch-follow-up && npm run --silent test:dashboard:frontend -- launches/ intent-story-compare-sessions intent-story-comparison-bar story-review-diff-late-styling`

- `npm run --silent lint -- --authored && npm run --silent test:e2e -- sessions/agent-launch-done-listing sessions/agent-launch-retained-history sessions/session-unread-report follow-up intent/intent-published-range-source`

- `npm run --silent lint -- --authored && DOUGH_SESSIONS_REPLAY=1 npm run --silent test:dashboard:backend -- sessions-replay && npm run --silent test:dashboard:frontend -- agent-launch-retained-`

- `npm run --silent lint -- --authored && node_modules/.bin/eslint --max-warnings=0 --no-warn-ignored -- $(git diff --name-only) dashboard/frontend-tests/sessions/retained-session-card.ts $(rg -l "SessionEntry\.tsx|SessionAttentionMessage\.tsx|completionReport\.ts|followUpContext\.ts|launchRecord\.ts|retainedHistory\.ts|sessionCapabilities\.ts|sessionListing\.ts|sessionShown\.ts|retained-session-card\.ts" --glob "*.{tsx,ts,mjs}") && npm run --silent test:dashboard:backend -- sessions/ agent-launch-follow-up && npm run --silent test:dashboard:frontend -- sessions/ launches/`

- `npm run --silent lint -- --authored && npm run --silent test:e2e -- sessions/agent-launch-done-listing sessions/agent-launch-retained-history sessions/session-unread-report follow-up`

### 2. Read changed story notes without retransmitting unchanged bodies
Type: Behavior
Status: done

Behavior: After the first read, unchanged project notes need no repeated
body. Edits, deletions, project changes and errors still reach the reader.
No older answer supersedes a newer successful save.

Proof: At the local notes HTTP and browser read boundary, compare first,
unchanged and changed bodies and parsed results using real typed notes and
a temporary store. Check project isolation, admission, unreadable and mutation
paths. Run notes readers and shared setting consumers implicated by changes.

Accepted proof on 5b82985d9 with owned edits. story-notes-transfer
ran the browser reader against a temporary machine and loopback HTTP
boundary. Both repeated GETs exposed the old behavior before the change.
A 7,246 B JSON answer now revalidates with an empty 304. Edits and
deletions refresh the answer, project tags differ, removed projects
are refused and unreadable files do not reuse prior notes. The mounted
story-notes-control check caught and now protects a save overtaken by
polls returning on either side of its completion. Authored and importer
checks passed, plus 156 backend, 214 mounted and 17 E2E including
note follow-up, review and setting readers. Commands under caffeinate.
After independent consolidation, repeated 156 backend and six mounted cases passed.

- `npm run --silent lint -- --authored && node_modules/.bin/eslint --max-warnings=0 --no-warn-ignored -- $(git diff --name-only) dashboard/backend-tests/review/story-notes-transfer.spec.ts $(rg -l "storyNotesReadSource\.ts|storyNotes\.ts|localSettingState\.ts|localSettingRequest\.ts|localJsonEndpoints\.ts" --glob "*.{tsx,ts,mjs}") && npm run --silent test:dashboard:backend -- story-notes configuration/ host-status-boundary backlog-order review-initial-sync story-review-state ci-follow-up dashboardBackup agent-launch-follow-up-notes && npm run --silent test:dashboard:frontend -- stories/ configuration/ intent-story-notes intent-story-file-notes intent-story-comparison-bar follow-up-availability follow-up-note-handoff board-reading-keys unread-page-reads`

- `npm run --silent lint -- --authored && npm run --silent test:e2e -- review/story-review-diff-line-follow-up review/story-review-diff-add-note review/story-review-follow-up terminals/agent-terminal-lifetime intent/intent-done-branch-contributions intent/intent-taken-branch-contributions sessions/sessions-sidebar-keyboard stories/recently-done-follow-up-notes configuration/system-settings-terminal-theme configuration/system-settings-usage.spec configuration/system-settings-backup launches/automatic-start.spec`

- `npm run --silent lint -- --authored && node_modules/.bin/eslint --max-warnings=0 --no-warn-ignored -- dashboard/frontend-tests/stories/story-notes-control.spec.ts dashboard/server/localJsonEndpoints.ts dashboard/server/storyNotes.ts $(rg -l "storyNotes\.ts|story-notes-control\.spec\.ts|localJsonEndpoints\.ts" --glob "*.{tsx,ts,mjs}") && npm run --silent test:dashboard:backend -- story-notes configuration/ host-status-boundary backlog-order review-initial-sync story-review-state ci-follow-up dashboardBackup agent-launch-follow-up-notes && npm run --silent test:dashboard:frontend -- story-notes-control`

### 3. Transfer live screen redraws compactly
Type: Behavior
Status: done

Behavior: A terminal that negotiates compression receives large redraws over
fewer bytes. Input, text order, binary controls and clients without compression
continue to work without extra batching.

Proof: Measure bytes at the real terminal WebSocket upgrade for repeated
ANSI frames with and without negotiation, verify exact output, controls and
interactive input. Use a controlled host attachment at the native boundary.
Run terminal and session attachment readers.

Accepted proof on cee8d65fd with owned edits. agent-terminal-boundary
uses a controlled native attachment at the real AgentTerminals upgrade.
For 100 synthetic 22-row ANSI frames plus two echoes the unmodified
server used 185,076 B in both cases. With independent message compression
the negotiating client read 17,428 B versus 185,076 B ordinary. Both
received identical ordered text and binary readiness frames. Counts
exclude handshake and transport overhead. Passed 117 backend, 42
mounted and 79 E2E including terminal attachment, input and resize.
Commands under caffeinate.
Independent consolidation of the shared native stand-in repeated the same
measurement and passed all 13 affected backend cases.

- `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- terminals/ agent-terminal-reopen agent-launch-done`

- `npm run --silent lint -- --authored && node_modules/.bin/eslint --max-warnings=0 --no-warn-ignored -- $(git diff --name-only) $(rg -l "agentTerminals\.ts|agent-terminal-boundary\.spec\.ts" --glob "*.{tsx,ts,mjs}" dashboard e2e) && npm run --silent test:dashboard:backend -- agent-launch-codex-startup agent-launch-host-identity agent-terminal-done-codex-boundary session-workspace-retirement-startup agent-completion-quiet-rename && npm run --silent test:dashboard:frontend -- terminals/ agent-terminal-done compact-session-entry`

- `npm run --silent lint -- --authored && npm run --silent test:e2e -- terminals/ sessions/agent-terminal- sessions/session-workspace-retirement sessions/agent-session-cursor- sessions/recently-done-sessions-sidebar-reopen`

- `npm run --silent lint -- --authored && node_modules/.bin/eslint --max-warnings=0 --no-warn-ignored -- dashboard/backend-tests/support/syntheticPty.ts $(rg -l "syntheticPty\.ts|recoveredCursorPty\.ts" --glob "*.{tsx,ts,mjs}") && npm run --silent test:dashboard:backend -- agent-terminal-boundary kept-client-screen-write-queue live-terminal-diagnostic-capture cursor-recover-split-paint cursor-recover-submitted-chip`

## Review

Three independent proof loops, each within one 15-active-minute slice.
No further refinement needed. No remaining slice-specific concerns identified.

## Learnings

## Story obligations

### G1. Two Done report checks still read the old answer

Reported: slice 1 — "CI 50575314381 shards 2 and 5 looked for a complete report on the overview after Done."
Story clause: "Preserve listing order, counts, status, Board placement, report freshness and follow-ups."
Disposition: proved by slice 1: [diagnosis and commands](diagnosis-retained-landing.md). After Done, story-branch-retained-landing compares the full scoped report with the original. agent-completion-cursor reads the original receipt from the typed listing. Both failed locally before the repair and passed after, with eight adjacent cases. Only these subject specs and planning records changed, reviewed directly.

## Execution complete

Product advice: Keep the current queue. These comparisons establish savings
on the measured browser workloads. No data yet supports changing the refresh
interval, retention or upstream work. The compact listing still grows with
session count. The real roaming bill depends on use and transport overhead.

Reviewed against f4c195f33. 6c805566a delivers scoped reports, 5b82985d9
restores the two CI assertions, cee8d65fd validates notes and f4b6b7b96
negotiates terminal compression. Concurrent cloud planning, session records
and Grok composer detection are separate. On the reconciled terminal commit
16 backend cases passed including Cursor recovery and draft handling.

Typed listing, notes and socket tests drove the changes. Mounted coverage
exercises late responses and disclosure. Retain E2E for the real Dashboard,
session and launch boundaries, including the corrected Done checks.
The existing read and terminal boundaries still own those decisions. No
correction plan needed. CI remains under observation. Process review follows
the Intent Coverage check in wrap-up.
