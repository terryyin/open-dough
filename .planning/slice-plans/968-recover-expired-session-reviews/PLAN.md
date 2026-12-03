# Recover expired session reviews from Git history

**Source:** [Recover expired session reviews from Git history](../../seeds/SEED-418-review-published-session-changes.md#recover-expired-session-reviews)
**Identity:** SEED-418#recover-expired-session-reviews

## Goal and scope

In **Review changes**, a developer can open **Session history** for the
selected project, find a session pruned after expiry, and review every
recorded range. The UUID, optional story association, close time, and
comparison come from the published record. The journey works on a second
machine with only access to origin. Recently done and current review still
use the 30-day window. Historical combined comparisons, follow-up actions,
and transcript recovery are outside this story.

## Current decisions

- Read on demand through the configured project's [Review repository and
  shared refresh](../../../dashboard/server/reviewRepositoryStorage.ts).
  Use a confirmed trunk pin and carry it through continuation and opening
  a result. When the last confirmed history can answer during a sync
  failure, show its existing sync status. Distinguish empty results from
  incomplete or unavailable history. File reads use the established pin
  without a fetch. The normal Board opening reads stay as they are.
- The history evidence is a session record on trunk immediately before it
  was removed. Enumerate removals under the configured backlog's sessions
  directory in first-parent trunk history, including removals introduced by
  a merge. At the first parent, read through
  [the existing record validator](../../../dashboard/server/publishedSessionRecordText.ts)
  and check the UUID against its canonical path. Include a record only when
  the seal's age and absence at the shown trunk pin agree with recovery.
  One UUID identifies one result. Keep a stable newest-removal-first
  traversal with a continuation and honor request cancellation and
  existing Git read limits. A continuation can advance through a batch
  with no visible records.
- Use an explicit historical session read with project and UUID bound to
  the recovered record at the same history pin. Derive the association
  from that record, including its optional absence. Reuse the
  [retained pair reader](../../../dashboard/server/retainedReviewPair.ts),
  the [published-session range and file admission
  rules](../../../dashboard/server/publishedSessionReview.ts), and the
  existing file tree, range choices, and diff rendering. Keep one
  recorded-pair comparison and admission rule across current and historical
  reviews. A historical selection cannot authorize caller-supplied
  repositories, refs, story associations, or unrelated pairs and paths.
  Keep existing shared-checkout uncertainty when the record carries it.
- Give Session history a project-level entry in Review changes and a
  history view that can open its own selected comparison. Use the same
  comparison view for linked and standalone records, with the story
  association as optional metadata. The history view owns its paging and
  comparison selection. Mount it from the existing review surface without
  extending the selected-story lens or synthesizing a story identity.
  Keep history controls and result presentation in their owning components
  so the attaching edits to
  [IntentPage](../../../dashboard/src/IntentPage.tsx) (241 lines) and
  [requestedRead](../../../dashboard/server/requestedRead.ts) (240 lines)
  stay within the file-size gate.

The product already has the record and comparison model. The new
responsibility is discovering and admitting pruned records from a confirmed
trunk pin. [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
keeps origin authoritative and launch history local.
[ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
supports one domain model with executable boundaries.

The [North Star](../../NORTH-STAR.md) topics
[Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads),
[Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
[Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
apply. Share the existing refresh and type the history, comparison, and file
inputs at their boundaries. Use direct backend tests with real Git and
existing data builders, and work through the established review page object
in the browser. Wait for the changed output rather than a fixed delay.

## Decisive premises and preparation observations

Observed on 2026-12-03 in the owned checkout at `b027c4192`. The checkout
used the integration checkout's installed dependencies for the two baseline
runs. The dependency symlink and scratch Git fixture were removed afterwards.

| Consuming operation | Observation and boundary |
| --- | --- |
| Recover a record from the same kind of bare repository that Review uses, after fetched trunk no longer holds the path. | In an isolated origin and fresh bare repository with Apple Git 2.50.1, `git fetch -q origin '+refs/heads/main:refs/remotes/origin/main'` fetched full history. A non-fast-forward merge pruned the test record and trunk advanced again. `git cat-file -e "$pin:$session_path"` refused the absent path. `git log --first-parent --diff-merges=first-parent --no-renames --diff-filter=D --format='%H' --name-only "$pin" -- .planning/sessions/` returned the pruning merge and UUID path. `git show "$event^1:$session_path"` returned the original JSON with its UUID, story, and pair. `git diff --name-only "$base" "$candidate"` returned only the contributed file. At `b027c4192` the same history walk over Open Dough's trunk found one removal event and one removed path. Slice 1 owns production parsing, bounds, paging, and unavailable-history proof. |
| Keep current review and file behavior while introducing a historical path. | `caffeinate -s -i npm run --silent test:dashboard:backend -- 'review/published-session-(expiry|review|review-request|listing)\.spec\.ts$'` passed 40 cases across four specs. The expiry cases admit at day 30 and refuse reviewed data just beyond it. The review cases read the exact pair and reject an off-pair file and another story. The request cases cover the verified trunk and unavailable origin. |
| Reuse the cross-machine published range and diff proof route. | `caffeinate -s -i npm run --silent test:e2e -- e2e/sessions/recently-done-published-sessions.spec.ts --workers=1 --reporter=list` passed both Chromium cases. The first opens without a local launch, selects two recorded ranges, renders a diff, and excludes the intervening change. The second renders the shared-checkout uncertainty. This baseline exercises current sessions. The new journey supplies an actual removal in origin and exercises the explicit history entry. |

## Outside-in proof ownership

| Promise | Slice | Observable proof |
| --- | --- | --- |
| Recover valid expired records from confirmed project history, with the original UUID and optional story. | 1 | A real remote fixture holds a linked record and a standalone record before pruning, with an unrelated later commit. An authenticated history read on a machine without launch records returns them once with recorded metadata. A live record and a wrong-path record stay out. Continue across older removal events at the same pin. Observe empty history after a successful empty read, and an unavailable answer for an inaccessible pin or a Git read that exceeds its limit. |
| A developer can discover a pruned session without already knowing its UUID. | 2 | Open Session history through Review changes. Observe rows with close time, workflow, UUID, and story when present. Use the continuation to find an older row. Distinguish no results from an unavailable read, then retry successfully. Assert the history request begins with the explicit action. |
| A recovered comparison uses the original ordered ranges and preserves recorded attribution. | 3 | Open a linked archived session at its confirmed pin. Its first and second range answers carry only the files belonging to each recorded pair, excluding between-range and later changes. A standalone record returns the same comparison contract with no story. Assert uncertainty when recorded, and refusals for unknown UUID, unavailable objects, or an unrecorded range as appropriate. |
| A historical file diff reads the admitted recorded pair. | 4 | Request the actual second-range diff and observe its changed text. Try a file, pair, or historical selection outside that record and expect refusal. Show file reads use the established pin without new remote requests. Repeat the ordinary expired UUID and wrong-story regressions. |
| A second-machine developer can review both kinds of historical sessions from the UI. | 5 | In the real browser and Git fixture, open the linked session, select both ranges in turn, and inspect a file diff. Browse to the standalone session and inspect its diff without selecting a story. Check both pruned UUIDs are absent from Recently done, a still-current session remains reviewable there, and Board opening issues no history request. |

## Story obligations

### G1. Never-synced first history page
Reported: slice 1 — "Without that sync, the first page answered unavailable with \"origin's main could not be verified\"."
Story clause: "including from a second machine with no local launch history"
Disposition: proved by slice 1: published-session-history.spec.ts "a never-synced machine's first history page syncs and pins origin's confirmed trunk" (the cause was the fixture's missing backlog file)

### G2. One UUID could answer on two pages
Reported: slice 1 — "A UUID removed in two events that land on different pages would appear twice."
Story clause: "find pruned records by browsing their close time, workflow, UUID, and story association when present"
Disposition: proved by slice 1: published-session-history.spec.ts "continues page by page on the same pin, answering a re-pruned UUID only at its newest removal"

### G3. History read observed below the HTTP middleware
Reported: slice 1 — "The boundary cases call parse and perform directly; no request goes through the HTTP middleware."
Story clause: "History comes from the project's published Git trunk."
Disposition: proved by slice 5: e2e/sessions/published-session-history.spec.ts steps "And opens the linked session found through the authenticated history read" and "And the Board asked for no session history until the Session history action" reach `/__authenticated-read` over HTTP

### G4. History view observed through a typed read stub only
Reported: slice 2 — "No browser test covers the real authenticated reader (query string and parsing)."
Story clause: "open the selected project's **Session history** to find pruned records"
Disposition: proved by slice 5: the E2E journey reads the history page, historical review and file queries through the real browser reader; published-session-history-request.spec.ts "the reader's later page query parses as that page's pin and continuation" covers the continuation query

### G5. Sync status beside history answered from the last confirmation
Reported: slice 2 — "The plan's \"show the existing sync status when the last confirmed history answers during a sync failure\" is not shown."
Story clause: "History comes from the project's published Git trunk."
Disposition: proved by slice 2: published-session-history.spec.ts "an origin unreachable after a first sync answers the last confirmed pin with its sync failure" and session-history.spec.ts "a page the last confirmation answered during a failed sync shows the review sync notice beside its rows"

### G6. Opened history at narrow viewports
Reported: slice 2 — "The open history panel at narrow or short screen sizes is not checked"
Story clause: "open the selected project's **Session history** to find pruned records"
Disposition: proved by slice 2: session-history.spec.ts "opened at 400% zoom, Session history scrolls no page sideways and its rows and controls stay reachable"

### G7. Malformed historical read refusal unobserved (refactor pass, slice 3)
Reported: slice 3 — "No test refuses a malformed `recovered` or `pin` on the historical read"
Story clause: "Opening a session shows its original published ranges"
Disposition: proved by slice 4: published-session-historical-file.spec.ts "refuses a historical read on <endpoint> naming malformed …" for the review, file and file text routes

### G8. Recovered file read when the history cannot be read
Reported: slice 4 — "No test covers a recovered file read when the history itself cannot be read; the code refuses it with 409."
Story clause: "lets the developer inspect the files and diffs for each range"
Disposition: no user cost "A developer can find and review what a session published after its record has aged out and been pruned": a file read follows a review already answered at the same pin from the local Review repository, whose fetches never remove pinned history, so the state needs local repository damage and the read is still refused rather than answered from another record

### G9. Unavailable historical review offers no retry
Reported: slice 5 — "An unavailable historical review shows only its explanation, with no Try again."
Story clause: "When history cannot be read, show the reason and let the developer retry."
Disposition: no user cost "A developer can find and review what a session published after its record has aged out and been pruned": the history list itself retries; a comparison shows its reason like the existing story comparison, and Back then reopening the row reads it again

### G10. Opened comparison at narrow viewports
Reported: slice 5 — "No narrow or 400% zoom check of the opened comparison, and no CSS added for it."
Story clause: "lets the developer inspect the files and diffs for each range"
Disposition: proved by slice 5: session-history-comparison.spec.ts "opened at 400% zoom, a recovered comparison scrolls no page sideways and its ranges, files, diff and Back stay reachable" (it also found and fixed a folder toggle that did nothing)

## Ordered slices

### 1. Read pruned session records from confirmed trunk
Type: Behavior
Status: done
Proof: Add the history read cases in
`dashboard/backend-tests/review/published-session-history.spec.ts`.
Use the configured source, confirmed pin, and continuation at the
authenticated read boundary, with the first proof row's Git preconditions.

Behavior: After the project's session records are pruned, a history read
returns bounded results with original session metadata and can continue on
the same pin. A failed history read carries its reason. Keep this read
independent of the existing listing and expiry gate.

Learnings: the continuation is the last walked removal commit, resumed from
its first parent; `git log --skip` paging re-returned a newer record. A
removal counts only at its path's newest first-parent removal at the pin.
A fixture trunk needs the backlog file for the origin check to confirm it.

### 2. Discover sessions in Review changes
Type: Behavior
Status: done
Proof: Mount the owning view with a typed history read boundary in
`dashboard/frontend-tests/review/session-history.spec.ts`. Exercise the
second proof row, including the distinct empty and retry transitions.

Behavior: A developer opens **Session history**, finds an old record by its
published details, and can continue to older results. The view is useful
for discovery first. Slice 5 adds the action to open a comparison.

Learnings: `reviewChangesPage.ts` is Playwright-only; the mounted spec uses
`frontend-tests/review/session-history-page.ts`, and slice 5 extends
`reviewChangesPage.ts`. The Project Intent view row has no room for a third
control at 320px, so the entry sits on the header's test-browser line.

### 3. Read a recovered session's selected range
Type: Behavior
Status: done
Proof: In
`dashboard/backend-tests/review/published-session-historical-review.spec.ts`,
consume a history selection from the confirmed project pin and assert
the third proof row through the review endpoint.

Behavior: An explicit historical session review opens the selected
recorded range with the original attribution and changed files. The same
historical review works when the record carries no story. The record's
evidence authorizes the scope.

Learnings: the review route admits a historical read by `source`,
`recovered` (UUID), `pin` and optional `run` only, and reads at that pin
without a sync. Current and historical ranges share `recordedRangeReview`.
`commitDeclaredRevision` cannot remove files; fixtures delete then commit.

### 4. Read a recovered session's file diff
Type: Behavior
Status: done
Proof: Add
`dashboard/backend-tests/review/published-session-historical-file.spec.ts`
for the fourth proof row, exercising the file response with real Git
objects and an admission attempt outside the recovered record's scope.

Behavior: Given an opened historical comparison, a file in that exact
recorded pair can be inspected. Mismatched file requests are refused.

Learnings: current and recovered sessions share `admitRecordedFile`; review
and file reads share `historicalSessionScope`. The current-route expired
UUID refusal proves expiry only after a history read confirms the trunk.

### 5. Open the recovered comparison from history
Type: Behavior
Status: done
Proof: Add `e2e/sessions/published-session-history.spec.ts` with the two
cross-machine cases in the fifth proof row. Use the existing page
objects and include the ordinary recent-session proof.

Behavior: A developer opens a row in Session history, sees its range
choices and file diffs, and can return to the list to examine another
session. Both linked and standalone rows use the same comparison surface.

Learnings: the history comparison reuses the range choices, file tree and
diff renderer, with one `useReviewedFileReads` hook shared with the story
diff. Don't edit a spec while a directory gate that includes it runs.

## Execution complete

Product advice: no change to the backlog. No project has pruned an expired
session record yet; Open Dough's first expiry prune is due around
2026-12-21, so Session history stays empty in real use until then. Check
the feature against that first real prune, and then reconsider whether a
first page with no recovered rows but a continuation needs wording beyond
"No pruned sessions in this project's history."

## Verification and delivery

- Apply the shared [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  to every failure and all delegated or repair handoffs. Before editing
  tests, apply [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) and
  [page-object selection](../../../.agents/skills/dough-page-objects/SKILL.md)
  from the project's test entries. Keep default test timeouts. The
  [Review changes page object](../../../dashboard/test-support/reviewChangesPage.ts)
  owns locating review controls.
- Local gate on a fully awake Mac on AC power: run
  `caffeinate -s -i sh -c 'npm run --silent lint -- --authored && <focused runner>'`
  with the named specs for the slice. Use
  `npm run --silent test:dashboard:backend -- <spec paths>` for slices 1,
  3 and 4. Include the four current session backend specs from the
  preparation baseline when the review admission or answer changes.
  Use `npm run --silent test:dashboard:frontend -- <spec paths>` for the
  history view, and `npm run --silent test:e2e -- <spec paths> --workers=1 --reporter=list`
  for the history journey and `recently-done-published-sessions.spec.ts`.
- For the new Review changes entry, run the frontend Review and Intent
  mounting directories and the E2E Review directory. The entry may affect
  existing access, focus, counts, or narrow layouts. Find and include
  other full readers affected by the actual edits under
  [executable proof](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect).
  Run `npm run --silent typecheck:dashboard` after contract or shared import
  changes. Apply the project [post-change refactor](../../../.agents/skills/dough-post-change-refactor/SKILL.md)
  and delivery gates per slice.

## Plan review

Slice-plan refinement was unnecessary. Discovery, range admission, file
admission, and the final connected journey each have a distinct observable
result. The shared record and recorded pairs drive them throughout. No
remaining slice-specific concern was identified.
