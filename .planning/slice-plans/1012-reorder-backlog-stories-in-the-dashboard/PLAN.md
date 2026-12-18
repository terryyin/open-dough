# Reorder backlog stories in the dashboard

**Identity:** SEED-386#reorder-backlog-stories-in-the-dashboard

**Source:** [Reorder backlog stories in the dashboard](../../seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#reorder-backlog-stories-in-the-dashboard)

## Goal and scope

A developer on a phone or desktop can arrange queued Story cards privately,
then publish that order once or discard it. Only the Backlog column changes
priority. Never overwrite a concurrent backlog edit. Leave reconciliation,
AI sessions, cross-column moves and recovery after reload to other work.

## Current decisions

- One draft per project in tab memory. Use the configured Dashboard's common
  parent of ProjectActions and BoardOrIntent. Keep the edit separate from
  PublishedWork, selection and inspection. Store the base revision and backlog
  content plus ordered identities. Derive priority from index in Columns.
  Compare the backlog text already read by publishedWorkRead, never enriched
  card objects, revision-specific links or just the trunk SHA.
- Reuse [dnd kit's controlled React sortable list](https://github.com/clauderic/dnd-kit/blob/main/apps/stories/stories/react/Sortable/docs/SortableDocs.mdx)
  with a dedicated handle. Board swipe owns paging and ResizeDivider owns
  resizing. Neither sorts. Keep their gestures outside the new control.
  Use scoped CSS beside the sorter. Let npm regenerate its single lockfile.
- Follow [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  and [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md).
  The Dashboard requests a workflow operation. The workflow owns Git and
  backlog writes. Reuse the Distribution parser, placement and exact publisher.
  No new state store, launch, assignment or edits in a developer's checkout.
- Follow [Architectural North Star](../../NORTH-STAR.md) topics “Share one
  refresh for published Dashboard Git reads” (existing ProjectRefresh and
  pinned reads), “Make production code directly testable instead of growing
  test support” (typed inputs and thin adapters), “Act as soon as the page
  allows” (assert observable changes without sleeps) and “Plain Vitest for
  unit tests; Playwright only for E2E” (no new E2E journey).
- One rule across all slices. An order is a permutation of the base queue.
  A changed file invalidates that base. A newer commit with identical backlog
  bytes does not. Recheck the configured target at publication even when live
  observation is delayed. Never rebase a stale draft in this story.

## Execution

Story Branch Mode in /Users/terryyin/git/open-dough/.worktrees/reorder-backlog-stories-in-the-dashboard
on codex/reorder-backlog-stories-in-the-dashboard, origin/main, publisher
dashboard-territory.local-open-dough (Hitomi-chan). Start 75614c7b1814076e156e092001ca8e07def578ae.
Take accepted on main and branch at 51f34561c9c9d43d2e7214ee17d3cd893e64d166.
Trunk claim CI unobserved. GitHub Actions ci.yml (CI), terryyin/open-dough,
story branch observer hitomi-386-3c842170, cell g28:10, session 86134,
PID 97392, /tmp/dough-ci-501/watch-HcrCfP.

1. backlog-order.spec.ts (5 cases after review) verified handles, priority, reversal and discard. Navigation, stories, related readers, install and build passed.
2. After startup and layout repair 0638fd99f, published-work-confirmation and backlog-order verified exact text, project isolation and G1. Startup and direction E2E passed.
3. product-backlog-reorder and placement passed 8 cases including exact separators, refusal and no-op. Clock recorded 27.1 min including delayed handoff. All work and proof finished by 10:27:52 within the original 15 min. No unfinished change to park. Keep the publication slice bounded to Git and a disposable demonstration.
4. s4-demo.mjs on local origin proved exact one-file commit, unchanged dirty index, stale refusals, unrelated race and uncertain evidence. Installation inventory passed.
5. backlog-order and project-add-validation passed. s5-wire.mjs denied unsafe requests before fetch and confirmed acceptance and stale responses on local transport.
6. 16 mounted cases covered activation, locks, delayed acceptance and G2. Until the Board catches up the accepted order remains read-only.
7. 24 mounted cases plus six backend cases, wire proof, inventories and build passed. No simulated gestures or live GitHub credential exchange.

## Premises checked

In the preparation checkout at `87e2bddab` on 2026-12-18, Node 24.21.0,
using disposable inputs removed after the observations below.

| Consumer | Observation and limit |
| --- | --- |
| Sortable handle | With React 19.3.1, a scratch Vite build and preview mounted `@dnd-kit/react@0.5.4` in touch-enabled Chromium at 360 × 740. Two keyed items using `useSortable` rendered two buttons with `handleRef` and draggable semantics. This checks mounting only. Gesture mechanics are intentionally outside proof. |
| Board and observation runners | The two focused commands below passed one case each. The first mounted a real Backlog card with nested controls. The second returned a shared trunk check and a subsequent fresh check. These establish runnable fixtures only. New edit effects need their own observations. |
| Order and origin | Applied Distribution `placeEntry` twice to this backlog, moving C before A and D before B in a four-entry run. Reparsed C,A,D,B and checked all text before the queue unchanged. In a disposable bare origin with two clones, `publishExactCandidate` on fresh main retained a peer's unrelated file and accepted the exact reordered document in one push. A peer then changed the queue between preparation and push. With `retryRejected` and a stop on refetch, Git rejected one push, accepted zero and preserved the peer's bytes. The fixture used a short path and local transport. Placement consumes text and the publisher consumes a ref and SHA. Configured path resolution, request admission and recovery remain delivery proof. |

## Ordered slices

### 1. Try a new order from a Story card

Type: Behavior
Status: done

Behavior: On a clean Board, each queued card gets a visibly thicker left
edge with a finger-sized hit area and accessible name. Only that area starts
sorting. A completed move updates the displayed order and numbers. A cancelled
or same-position drop changes nothing. For this preview, expose **Edited**
and **Cancel** above the stories. Cancel restores published order. Slice 2
adds the full column cue and live updates. Slice 6 enables Save on the Board.

Proof: Inspect the handle binding and the completed-move callback. Mount the
list at narrow and wide widths. Check handles only on queued cards and no
overlap with content. Exclude the handle from Board swipe. Feed the production
order transition identities A,B,C and completed positions directly. Expect
B,A,C then B,C,A, priorities 1–3, and unchanged identities on no-op. Check
Cancel and reversal clear Edited without a write. Preserve card-body scroll,
paging, selection, inspection and nested controls. No gesture simulation.

### 2. Recognize a stale edit and return to current work

Type: Behavior
Status: done

Behavior: While edited, tint the whole Backlog independently of the selected
card. Keep the status and controls together at the right of ProjectActions,
wrapping above the stories on narrow screens. Preserve the draft on ordinary
refresh. If the file changes, show **Edited · Incoming changes** and make
Cancel the only edit action. Hold the draft for discard. Keep published
membership authoritative so a taken story never appears actionable twice.
Cancel reveals the newest Board. With no edit, refresh normally.

Proof: Give the mounted edit controls a draft and successive published
snapshots. Check the tint and text together, including after an unrelated
revision and a project switch. Replace the queue with one containing D and
C taken, or change priority alone. Check the stale state, disabled moves,
and Cancel restoring current membership without a write. Verify that the
controls fit beside direction or wrap without horizontal overflow.

### 3. Accept only an order of the queued stories

Type: Behavior
Status: done

Behavior: Given the configured project's pinned backlog, submitting an
ordered set of story identities to the workflow produces exactly that queue
or an actionable refusal. Use `parseBacklog` and `placeEntry` against the
original document. Preserve entries verbatim, direction, Taken, links and
other text. Reject missing, repeated, unknown or Taken identities before
any write. An identical order needs no commit.

Proof: At the workflow entry pass real Markdown and the requested identities.
Compare the complete returned document for B,C,A, including linked entries
and an unchanged Taken section. Exercise the invalid inputs as small in-memory
cases and assert refusal. No Git subprocess per unit case.

### 4. Publish only against an unchanged backlog

Type: Behavior
Status: done

Behavior: Save through the workflow in a disposable owned workspace on
freshly fetched configured trunk. Compare the backlog file there with the
file at the verified base revision. On mismatch return incoming changes
without publishing. Otherwise commit only the validated reorder once and
use `publishExactCandidate` with a normal push. Stop on a lost race and
read the new target. A changed backlog is stale. An unrelated advance
permits a fresh attempt. Never force push. Clean up owned resources after
a settled outcome and preserve evidence of any uncertain push.

Proof: One disposable local Git demonstration outside the retained suite.
Repeat the two-clone success and race above via the workflow, also advancing
the queue before Save. Read origin independently for the commit count,
exact file and preserved peer work. Inspect that the caller's dirty checkout
and index stayed intact. Refuse an unavailable or unverifiable base.

### 5. Admit Save for the configured project

Type: Behavior
Status: done

Behavior: A same-origin POST supplies only the project identity, base revision
and ordered identities. Mount with `localJsonEndpoints` in `localBoundaries`.
Resolve repository, branch and path from verified project configuration.
Share a typed request and result. Reject an invalid target before mutation.
Route a valid request through the guarded workflow. Return acceptance and its
revision, incoming changes, definite failure or an uncertain outcome.

Proof: At the local request handler, supply configured target facts and a
recording workflow collaborator. Verify the selected target, pinned base
and exact identities. Malformed input, an unknown project, a mismatched
checkout or an attempt to choose another path cannot invoke the writer.
Confirm a stale workflow answer reaches the caller as incoming changes.

### 6. Save from the Board and see the published order

Type: Behavior
Status: done

Behavior: Add **Save** alongside Cancel. Send the request once on explicit
Save only. Lock editing during the request. Clear the draft and tint on
confirmed acceptance, keeping the accepted order visible until the Board
catches up. On stale refusal enter slice 2's Cancel-only state. On failure
retain the draft and show the error. Withhold unsafe retries until slice 7.

Proof: With a completed local edit, click Save twice against one pending
typed publication promise. Observe one exact request. Check disabled Save
when stale, a stale response after click and success with a late old snapshot.
Use a one-off local demonstration against the isolated project to observe
the real POST through to origin and a fresh Board reading B,C,A. Start at
the request boundary without driving a gesture. Do not retain a slow E2E.

### 7. Recover a failed or unconfirmed Save

Type: Behavior
Status: done

Behavior: After a definite failure show the cause and offer retry or Cancel.
After a lost response check fresh origin before retrying. If the intended
order is already published, show that order without another commit. If the
base still holds, allow retry. A different backlog enters Cancel-only.
An unavailable check keeps the result uncertain and the draft visible.

Proof: Supply the actual edit owner with failed and uncertain publication
results and a controlled fresh-read result. Observe retry retaining the same
intent, Cancel writing nothing, and no second write on accepted, changed
or unknown results. Include an incoming observation while Save is pending
so the caller's own accepted update never flashes a conflict.

## Verification and delivery

The developer excludes drag tests and slow automation. Review the library
wiring, then verify outcomes from completed moves. Use fast in-memory cases
or a small mounted case. Measure additions separately. Omit slow cases and
record the direct observation instead. No sleeps, timeout extensions,
repeated Git setup in unit tests or new E2E drag path.

Baseline commands for existing readers, separate from new proof:

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/navigation/story-card-selection.spec.ts
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- dashboard/backend-tests/observation/authenticated-read-shared-trunk.spec.ts
```

Use the same runner prefixes for affected specs. Check readers of whole
cards, control order and layout in navigation and stories, narrow and zoomed
views, published observation and the request boundary as affected. Check
typed importers, file inventories and lockfile install/build on dependency
changes. Follow [AGENTS.md](../../../AGENTS.md) for MakeMe and page-object
selection. For long local macOS checks verify AC with `pmset -g batt` and
stay fully awake under `caffeinate -s -i`. Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
throughout. Keep independent refactoring, formatting, staged checks,
typechecks, commit, publication and CI review at each delivery boundary.

## Story obligations

### G1. Private preview
Reported: slice 1 — "Edited and Cancel appear without the column tint or live collision protection."
Story clause: "While edited, tint the entire Backlog column independently of selection."
Disposition: proved by slice 2: backlog-order.spec.ts checks tint, incoming text, disabled movement, Taken membership and discard.

### G2. Publication
Reported: slice 1 — "The preview offers no Save yet."
Story clause: "Save publishes one reorder commit to the configured origin branch."
Disposition: proved by slice 6: backlog-save.spec.ts and s6-demo.mjs observed one exact request, one commit and a fresh Board reading B,C,A.

### G3. Failed Save
Reported: slice 6 — "Definite failures and uncertain responses withhold repeat publication in this increment."
Story clause: "If the result is uncertain, check origin before retrying."
Disposition: proved by slice 7: backlog-recovery.spec.ts, s7-wire and authenticated-read-revision-check confirm fresh origin and no duplicate publication.

## Execution complete

Product advice: No change. The verified stale refusal protects shared work. Keep compatible reorders and session-assisted reconciliation in their existing order.
