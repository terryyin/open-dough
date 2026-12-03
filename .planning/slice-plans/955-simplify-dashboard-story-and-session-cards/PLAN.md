# Simplify Dashboard story and session cards

**Identity:** SEED-459#simplify-dashboard-story-and-session-cards

**Source:** [Simplify Dashboard story and session cards](../../seeds/SEED-459-simplify-dashboard-story-and-session-cards.md#simplify-dashboard-story-and-session-cards)

## Goal and scope

A developer starts or resumes a story's work from one toolbar position, sees
live refinement or execution on the card border, and reads each completed
session's own attribution on one shared completed session card. The seed's
Scope and Key examples 1–8 are the whole outcome.

Exclusions: the Sessions sidebar (its own `SessionsSidebarSessionEntry.tsx`)
and the Side panel's controls stay as they are; no new session facts are
recorded. The server's refusal text for an open session
(`sessionOpenExplanation`) stays as the answer to a refused start; only the
card's standing copy of it goes.

## Architecture direction

- [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md):
  the border reads the same live session reading (`sessionShown` tone
  `working`) that labels a session today; attribution and comparisons stay
  keyed by story and session.
- North Star
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  the completed session card takes narrow typed inputs (the session, its
  story, and its applicable actions) so specs mount it directly; this plan
  adds no test-support wrappers and deletes `test-support/support/sessionEntryDisclosure.ts`
  and other Session details helpers once unused.
- North Star
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  new and changed cases act directly and wait only through retrying
  assertions.
- PFE: `SessionEntry.tsx` already serves both Done surfaces, but with
  different props (`onStoryCard`) and different action sets supplied by
  `StoryCardDoneSessions.tsx` and `RecentlyDoneEntry.tsx`; published-only
  sessions use a separate `PublishedSessionEntry.tsx`. Slice 4 changes this
  into one completed session card that owns presentation and the applicable
  actions; `SessionEntry` remains the ongoing entry on Backlog and Taken
  cards. `SessionAssignment.tsx` is the existing per-session credit reader and
  is reused, not duplicated. `currentTerminalOf` already chooses a Taken
  story's toolbar terminal; slice 2 generalises it to Backlog.
- No expected edit touches a file over the 250-line limit
  (`SessionEntry.tsx` 242, `SelectedStoryActions.tsx` 214 at `21d0de869`).
  Each slice keeps every touched file under the limit; if
  `SelectedStoryActions.tsx` would cross it in slice 2, extract the
  Backlog/Taken work-action choice (starts or Open terminal) into its own
  module in that slice.

## Outside-in proof

| Promise (seed example) | Owning slice | Proof |
| --- | --- | --- |
| Toolbar order and separator (1) | 1 | `dashboard-actions-row.spec.ts` |
| Open terminal replaces starts; starts return on close (2, 4) | 2 | `selected-story-starts.spec.ts`, `selected-taken-terminal.spec.ts` |
| Overlapping starts refused (5) | 2 | existing `agent-launch-acceptance.spec.ts` (premise row) |
| Working border with workflow colors, selection kept, stops off-working (2, 3, 6) | 3 | story-card frontend spec |
| One completed session card in both places (8) | 4 | Done history and Recently done mounts |
| Per-session attribution and workflow label; no story-level attribution (7) | 5 | Recently done mount with two attributions |
| Ongoing entries lose Session details and resume command (2) | 6 | ongoing entry spec; removal searches |

## Slices

### 1. Toolbar reads starts, separator, Review changes, Notes

Type: Behavior
Status: done

Behavior: a selected Backlog story with no ongoing session → the toolbar
reads Recent stories, Start refinement, Start execution, separator, Review
changes, Notes, then the remaining story actions and Start session at the
right edge. With no work action shown (nothing selected, a Done story, or a
Taken story offering no start), no separator precedes Review changes.
Review changes keeps its current availability and focus handoff.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard-actions-row.spec.ts selected-story-starts.spec.ts`
with the order assertion updated to the new sequence; then run the
directories that mount the toolbar (`frontend-tests/navigation`,
`frontend-tests/launches`) since the row's order is a shared layout that
other journeys read (keyboard order, `names.slice`).

Learnings: work actions moved to `SelectedWorkActions.tsx` with
`offersWork` deciding the separator (slice 2 extends it for Open terminal).
The toolbar keeps its own refinement-then-execution order in
`SelectedBacklogStarts.tsx`; the shared `launchWorkflowNames` and the story
card keep execution first. Review changes now renders inside the selected
story group through `DashboardActions`' `ReviewChangesAt` render prop, and
its tooltip aligns by whether it leads. Proof: every `frontend-tests`
directory green (369 files, 1047 tests) and the 25 e2e specs naming the
starts green except `e2e/launches/agent-launch-story-card-open-session.spec.ts:65`,
which timed out once on its startup announcement at load ≈20 alongside the
full frontend run and passed alone at ≈16; the change does not touch it.
Watch for it in later e2e runs and CI.
CI run 47017916064 then failed two `e2e/observation` specs: `expectSnapshotButtons`
counted the selected story group's buttons, which now include Review
changes; the helper now expects it there. Readers of a changed group's
button count belong in a slice's reader search.

### 2. One Open terminal replaces the starts while a session is ongoing

Type: Behavior
Status: done

Behavior: a selected Backlog or Taken story with an ongoing session → Start
refinement and Start execution are not shown; one Open terminal sits in their
position and opens that session's terminal (`currentTerminalOf`, now for
Backlog too). When the session's host offers no embedded terminal, no
replacement is shown and the entry keeps Read final report. The card's
"This story has an open session…" message and every entry's inline Open
terminal on Backlog and Taken cards are gone (remove `terminalInRow`,
`rowTerminal`, and the `hasOpenSession` start-gate reason path). Marking the
session done → the starts return under their usual eligibility. Overlapping
starts stay refused by the existing admission rule.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- selected-story-starts.spec.ts selected-taken-terminal.spec.ts selected-taken-kept-start.spec.ts`
with cases for Backlog ongoing → Open terminal, close → starts return; and
`npm run --silent test:dashboard:backend -- agent-launch-acceptance.spec.ts agent-launch-open-session.spec.ts`
unchanged. Retired-text search: "has an open session", `terminalInRow`,
`rowTerminal`, "Open terminal" across `dashboard/` and `e2e/`; run every
reader found, including `e2e/sessions` specs that click an entry's Open
terminal.

Learnings: the selected story's work actions hide the starts (and a
Taken kept Start) while any session is ongoing; `currentTerminalOf` now
serves Backlog too. A session that cannot offer an embedded terminal,
including one read as unavailable after reload, leaves no replacement.
Ongoing card entries drop their own Open terminal through
`terminalInActions` (Done history keeps it). e2e journeys open an ongoing
card session through `entryTerminalControl(entry)` in
`terminalScreenPage.ts` (now exactly 250 lines: split before adding).
MakeMe gained `withoutEmbeddedTerminal(host)`. Migrating ~20 e2e readers
was the slice's bulk; slices that remove card controls should expect the
same. Proof: frontend sessions/launches/terminals/navigation/stories (484)
and 30 e2e readers plus `e2e/observation` green at load 3–9.

### 3. A working story's card border moves in its workflow's color

Type: Behavior
Status: done

Behavior: a Backlog or Taken card whose ongoing session reads working (tone
`working`) → the card border animates slowly, refinement and execution in
distinct colors; a selected card keeps a visible selection cue on top; when
the session reads anything else (needs input, ready, halted, unsettled) the
animation stops and that state's existing cue shows; under
`prefers-reduced-motion` the color shows without movement. The ongoing
entry's standalone Working label goes (other state labels stay).

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- <new story-card live-work spec> story-card-scan-emphasis.spec.ts`
asserting a class or computed `animation-name` per workflow, its removal on a
needs-input reading, and the selected outline. Retired-label search for the
card's "Working" readers (74 files mention the word; filter to story-card
and `SessionEntry` readers, leaving sidebar readers that this slice does not
change) and run them.

Learnings: `storyCardLiveWork.ts` gives the card `story-card-working` and
its workflow class from the first ongoing session whose `sessionShown`
tone is `working`; colors reuse `--badge-slice-planned-edge` (refinement)
and `--badge-ready-edge` (execution). SessionEntry's single
`ongoingOnStoryCard` flag drops both the inline Open terminal and the
Working state line. Readers state their cue: `expectSessionReads(entry,
workingByCardBorder)` for an ongoing card entry, the label for Done and
sidebar entries. Removing a card label breaks `not.toContainText` on the
missing element, and string `hasText` filters ignore case. Proof: frontend
navigation/sessions/stories (321) and 36 e2e readers green at load 4–7.

### 4. Completed sessions render through one card in both places

Type: Behavior
Status: done

Behavior: a Taken card's Done history and a Recently done story card →
each completed session (own, follow-up, or published-only) renders with the
same completed session card: same layout, the session's state, Read final
report, Follow up, its review state and Review session changes when
applicable. The card owns those actions from its typed inputs, so the two
surfaces pass the same data and no surface-specific action list remains
(`StoryCardDoneSessions` and `RecentlyDoneEntry` stop assembling actions;
`PublishedSessionEntry` folds in). Done history mounts its session cards
only while expanded.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- agent-launch-story-card-done.spec.ts recently-done-published-counterpart.spec.ts recently-done-story-card-sessions-mount.spec.ts`
plus one case mounting the same session in each surface and comparing the
card's visible text and action names. Run `frontend-tests/sessions` since
both lists' readers live there.

Learnings: `CompletedSessionCard.tsx` decides a completed session's
actions (review state, Review session changes for a published record,
Follow up for a retained one) and renders a retained session through
`SessionEntry` (`cardNamesStory`, `completedActions`) or a published-only
one in the former `PublishedSessionEntry` layout. A collapsed Done history
mounts no cards, so `sessionNavigation.ts` opens it first and readers go
through `shownDoneSessionEntriesOf`. Choices: a story's own sessions on its
Recently done card no longer repeat its title (matching Done history); a
done session that can reopen keeps Open terminal on both surfaces; Done
history now shows each session's review state. Proof: whole frontend
suite (1110) and 115 Done-reader e2e specs green. Out-of-scope cleanup seen
in refactor: `routedTrunk` repeated in 3 e2e specs; the two Done-list
raised-surface CSS rules could merge; moved sidebar-navigation cases
predate the step rule.

### 5. Each completed session names its own agent, developer, tool, and workflow

Type: Behavior
Status: done

Behavior: a done story refined by one agent and executed by another → the
Recently done story card shows no story-level agent, developer, or AI tool;
each completed session card shows its own recorded agent, human developer,
and AI tool (`SessionAssignment` reading, shown directly) and the label
Execution, Refinement, or Ad hoc from its request or published record
workflow; facts that were never recorded are omitted. Completed cards have no
Session details disclosure. The credit read starts only for mounted cards.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- session-assignment-reads.spec.ts <Recently done mixed-attribution spec>`
with seed example 7, and a case that a collapsed Done history makes no
profile read. Run `frontend-tests/sessions` (story-card-owner readers).
Remove the done record's story-level attribution rendering and any client
field only it read; search `story-card-owner`, `owner-agent` readers.

Learnings: `CompletedSessionCard` shows its workflow label and
`CompletedSessionCredit` (sharing `useSessionAllocation` with
`SessionAssignment`); the done story card has no owner line. Facts only
Session details showed (done name, session id, started-in, workspace) are
gone from completed cards (G1). Readers find entries by session key through
`sessionEntryShowing` (key or native id), read the done name from the fake
host (`nativeSessionName.ts`), and `sessionDetails()` fails when the control
is missing. The slice overran into one diagnosis round
(`diagnosis-slice5-e2e-readers.md`): leftover id-text locators and a
fixture that kept the session available. The reader sweep missed
`e2e/observation` (published-facts isolation read the card's developer);
slice 6's sweep searches every e2e group. Proof: whole frontend suite
(1113), the full e2e reader set, and the observation readers green.

### 6. Ongoing entries drop Session details and the resume command

Type: Behavior
Status: done

Behavior: an ongoing session entry on a Backlog or Taken card → no Session
details disclosure or Copy resume command; its notices, non-working state,
unread report, Read final report, failures, and More session actions (Stop,
Mark done, Delete record) remain. `SessionDetails.tsx` and its helpers are
deleted with any client request, response field, endpoint, or style left
without a consumer (check `shownWorkspace`, continuation args, retained
session reads — the latter still serve Follow up and Intent).

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- compact-session-entry.spec.ts launch-record-details.spec.ts`
updated to the remaining facts. Retired-text search for "Session details"
and "Copy resume command" across `dashboard/` and `e2e/` (14 files at
preparation, sidebar ones excluded); run each remaining reader, including
`e2e/sessions/agent-launch-retained-history.spec.ts` and
`session-management-touch.spec.ts` through `npm run test:e2e`. For removed
response fields or endpoints, run the backend suite that owns them.

Learnings: ongoing entries lost Session details with `SessionDetails.tsx`,
the client and server `shownWorkspace` field, workspace/launch words and
their CSS; the per-session credit module is now `CompletedSessionCredit.tsx`.
`sessionEntryDisclosure.ts` stays as the owner of the More session actions
(about 24 readers). Session-entry readers moved to
`test-support/sessionEntryParts.ts` (`entryShowing` narrows an entries
locator, `sessionEntryShowing` searches a scope). The card's Workspace
display spec was deleted; where a start's workspace is chosen stays proved
in the backend launch specs. Retiring a rendered element needs a search of
test-support for its class names too (a colour helper waited on
`.launch-local`). Proof: whole frontend suite (1112), backend launches and
sessions, and 203 e2e readers across every group green at load 4–6.

## Execution complete

Product advice: The story is a developer-chosen Board simplification
outside the near-future direction (intent and test-protection review); it
leaves that direction unchanged. Keep session identity off Board cards for
now (G1): the host and the Sessions sidebar carry it. If developers report
they cannot match a completed card to its host session, consider a small
story showing the session id on the completed card. Retrospective
correction: [Correct live-work color and session entry modes](../962-correct-live-work-color-and-session-entry-modes/PLAN.md)
(ad hoc live work pulses in the selection accent; loose SessionEntry mode
flags; a fake-host reader in test support; absence-only tests; a Codex
effort poll that times out under load). Process review is deferred into
wrap-up with Intent Coverage.

## Story obligations

### G1. A completed session's done name is shown nowhere on the Dashboard
Reported: slice 5 — "once this slice lands, a completed session's done name appears nowhere on the dashboard. Only its rename-failure status stays on the card."
Story clause: "has no Session details disclosure"
Disposition: no user cost "The Board carries fewer controls and disclosures that repeat what the toolbar, the border, or the terminal already say": the done name is the host session's own title, which the host's session list shows; the Sessions sidebar never showed it; a rename failure still shows on the completed card; e2e journeys prove the rename through the host's recorded rename instead of the card.

## Current decisions

- The separator appears only when a work action (start or Open terminal) is
  shown.
- The ongoing entry keeps its More session actions; the Side panel terminal
  already offers Mark done.
- Per-session human credit costs a published read (a `gh` commit lookup,
  memoised per revision); reading only for mounted completed cards bounds it
  by Recently done paging and expanded Done histories.
- Backend cleanup is done inside the slice that removes the last consumer,
  not as a separate slice.

## Decisive premises

| Consuming operation | Observation at preparation | Result and remainder |
| --- | --- | --- |
| Overlapping starts of one story refused (example 5) | At `21d0de869`, `npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/agent-launch-acceptance.spec.ts`; then a scratch edit making `alreadySubmitted`'s `pendingStart` branch unreachable, rerun, reverted | 3 passed; with the scratch fault, "keeps one exact attempt before its effects…" failed (execution then refinement competitor admitted). The rule exists and the spec discriminates; slice 2 adds no admission code |
| Toolbar proof route in Chromium | At `21d0de869`, `npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/navigation/dashboard-actions-row.spec.ts` | 4 passed; slice 1 edits this spec's order assertion |
| Live reading available to cards | `sessionShown` (`dashboard/src/sessionShown.ts`) returns tone `working` for the same reading that labels entries Working; `SessionEntry` already consumes it on Backlog and Taken cards | Read in code at `21d0de869`; slice 3's spec observes it on the card |
| Per-session attribution source | `SessionAssignment.tsx` reads the session's own assignment at its `publishedSha`; published-only records carry `workflow` but no attribution | Read in code; ad hoc and published-only cards show only what is recorded |

## Local verification

Each slice runs its proof command. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for every failure. Full suites run in CI after publication.

## Concern evidence

Refinement was not needed: six slices, each with one outcome and its own
proof, within the eight-slice limit. This review found no remaining
slice-specific concern; slice 6's e2e readers are the widest proof and are
named in its recipe.
