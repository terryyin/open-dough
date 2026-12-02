# Tidy the Board toolbar and its cues

**Identity:** SEED-455#tidy-the-board-toolbar
**Source:** [Tidy the Board toolbar and its cues](../../seeds/SEED-455-tidy-the-board-toolbar.md#tidy-the-board-toolbar)

## Goal and scope

A developer using the Board, often on a phone, reads and operates the selected
story without redundant chrome. The project row loses the preparation badge
help and the Checked time; the Dashboard actions row puts every button but
Start session on the left, with a separator between navigation and the
selected story's actions; Inspect moves into the selected story card; Starts
lose their captions, and the one caption the card does not already say moves
to the card.

Exclusions: other Dashboard views, System settings Usage's own checked time,
the server's board confirmation record (Review changes' sync failure reports
its `lastSyncedAt`), Start availability, and the Start dialog's sentence about
the story's state.

## Key examples

1. The Board's project row shows no question mark and no “Checked …” time; no
   control opens the “Preparation badges” dialog.
2. With a Backlog story selected, Dashboard actions read, left to right:
   Recent stories, Review changes, a separator, the story's actions; Start
   session alone sits at the right edge. With no story selected, no separator
   shows.
3. The row has no Inspect story; the selected card's inspect toggle opens and
   closes the same inline detail.
4. A not-ready story's Start execution shows no caption, on hover, focus or
   without hover; the card still shows Not ready, and Start's dialog still
   says “This story is not assessed as ready.”
5. A story started here with no session yet: its Start shows no caption and
   its card says “Started here, no session yet”.

## Architecture

- [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  glossary: **Inspect** is opening or closing a Story card's inline detail, and
  a Story card holds its actions, so the card toggle follows it. Recent
  stories and Review changes stay Dashboard actions.
- North Star ([`.planning/NORTH-STAR.md`](../../NORTH-STAR.md)):
  *Make production code directly testable instead of growing test support* —
  slices only remove test support (`boardConfirmationPage.ts`, legend helpers,
  Inspect-row helpers) and add page-object or MakeMe steps only.
  *Act as soon as the page allows* and *Plain Vitest for unit tests;
  Playwright only for E2E* — new frontend cases are plain Vitest Browser Mode
  acting directly; browser journeys stay in `e2e/`.
- PFE: reuse the card's Done disclosure (`StoryCardDoneSessions.tsx`) as the
  inspect toggle's pattern and `useStoryInspection` as its state; reuse the
  card's launch facts (`StoryCardLaunches.tsx`) for the kept Start message;
  keep `CheckedAt.tsx` for System settings Usage. The legend's content
  (`BadgeLegend` in `StoryCardPreparation.tsx`) has no other user and goes
  with the dialog.
- Files at the 250-line limit that slice 3 edits only by removal:
  `revisionCheckRead.ts` (250), `publishedObservation.ts` (250). No expected
  edit grows an over-limit file.

## Current decisions

- Start execution stays offered for a not-ready or unassessed story (the
  seed's “disabled” wording was a misreading; `launchWorkflow.ts` keeps it
  offered). The caption goes in every case: an assessed not-ready story's
  card says Not ready, an unassessed one lacks Ready for execution, and the
  dialog keeps its sentence before anything is pushed.
- The noted Start form (`dashboard-action-noted`, its tooltip note and its
  hover-less caption) retires with the captions; a Start keeps its accessible
  description from the card's reasons only.
- `confirmedAt` leaves the frontend snapshot and the authenticated read,
  revision-check and revision-stream answers. `askedAt`/`refAskedAt` stay:
  the revision check reads them.
- The legend's journeys that use the dialog only as a modal stand-in move to
  another Board dialog (Notes) when their promise is general; legend-specific
  cases are deleted.

## Decisive premises

| Consumer and premise | Observation and result | Unverified remainder |
| --- | --- | --- |
| Slice 2: removing the Checked line breaks only the named frontend readers. | Scratch at `b10f64e94`: deleted the `confirmedAt` block in `dashboard/src/ProjectActions.tsx`; `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- navigation/late-revision-check observation/published-work-confirmation observation/revision-stream-delivery navigation/accessible-board-keyboard navigation/board-swipe navigation/story-url-arrival launches/dashboard-actions-start-session` → 2 failed (`late-revision-check.spec.ts:35`, `dashboard-actions-start-session.spec.ts:110`), 26 passed. Reverted. | None. |
| Slice 2: the e2e readers of `boardConfirmedAt` are the observation journeys. | Same scratch; `npm run --silent test:e2e -- e2e/observation/auto-refresh.spec.ts e2e/observation/auto-refresh-recovery.spec.ts e2e/observation/revision-stream.spec.ts e2e/observation/revision-stream-lost.spec.ts e2e/launches/feedback-maintenance-launch.spec.ts` (same env) → 5 failed, all at `boardConfirmedAt`'s `toContainText("Checked")` (`auto-refresh:44`, `auto-refresh-recovery:35`, `revision-stream:39`, `revision-stream:75`, `revision-stream-lost:34`); feedback-maintenance passed. Reverted. | None. |
| Slice 5: the card shows the noted states. | `StoryCardPreparation.tsx:78` renders Not ready for `not-ready`; `StoryCard.tsx:108` renders `PreparingFacts` (“Preparing”). Baseline at `b10f64e94`: `npm run --silent test:dashboard:frontend -- launches/selected-story-starts launches/story-card-launch-offers stories/selected-story-inspection launches/dashboard-actions-start-session` → 32/32 passed in 7.8 s. | Slice 5's proof asserts the card text beside the absent caption. |

## Ordered slices

### 1. The Board offers no preparation badge help
Type: Behavior
Status: done

Behavior: A Board with prepared stories → the project row renders → no
question mark control, and no “Preparation badges” dialog anywhere.
Removes `PreparationLegend.tsx`, `preparation-legend.css`, `BadgeLegend`, and
`e2e/stories/preparation-legend.spec.ts`.

Proof: a frontend case on the project row (`ProjectActions`) with prepared
entries finds no help control. Consumer trace terms: `PreparationLegend`,
`BadgeLegend`, `Preparation badges`, `preparation-legend`. Rework
`board-reading-keys.spec.ts:54`, `dashboard-system-appearance.spec.ts:154`,
`storyReadinessAccessible.ts:170,208`, `e2e/stories/story-readiness.spec.ts:124`
and `e2e/sessions/sessions-sidebar-keyboard.spec.ts:145` per Current decisions,
then run them.

Learning: with the help button gone, the narrow project row's end took no
width and the Checked text failed `story-readiness-accessible.spec.ts:39`;
`project-actions.css`'s narrow rule now spans `minmax(0, 1fr)` with
`text-align: end`. Slice 2 revisits that rule when the Checked text leaves.

### 2. The Board names no Checked time
Type: Behavior
Status: done

Behavior: A Board whose revision origin confirmed → the project row renders →
no “Checked …” time; an unchanged check changes nothing visible.

Proof: `dashboard-actions-start-session.spec.ts:110` asserts the row keeps its
direction without a Checked time. `late-revision-check.spec.ts:35` keeps C
without its Checked time. The five e2e journeys in Decisive premises replace
their confirmation readings with what an unchanged check keeps (same
revision, same `retrievedAt`, no membership read). Delete
`boardConfirmationPage.ts`. System settings Usage specs stay green
(`configuration/system-settings-usage-*`).

### 3. Board reads carry no confirmation time
Type: Behavior
Status: done

Behavior: The authenticated read, revision check and revision stream answer →
their payloads carry no `confirmedAt`; the frontend snapshot and
`snapshotRetrieval.confirm` keep only `askedAt` ordering.

Proof: backend `observation/authenticated-read-revision-check`,
`authenticated-read-verified-branches`, `authenticated-read-revision-stream`,
`authenticated-read-shared-trunk`, `machine-session-revision-wire` assert the
field's absence; frontend `observation/published-work-confirmation`,
`revision-stream-delivery`, `navigation/late-revision-check`,
`board-frame-observation-supply` readers green. Review specs that read the
server board confirmation record stay green unchanged
(`backend-tests/review/*confirm*`, `story-review-*`). Consumer trace term
`confirmedAt`.

### 4. Dashboard actions group navigation left and Start session right
Type: Behavior
Status: done

Behavior: Example 2 at phone and wide widths: every button but Start session
is left-justified, a separator divides navigation from the selected story's
actions, Start session sits at the right edge; no separator without selected
story actions; the unreview question still spans the row.

Proof: frontend `navigation/dashboard-actions-row` compares button boxes
left to right and the separator's presence at 375 px and 1280 px, its
absence without a selection and under the spanning unreview question;
reading order and Tab order follow the visual order.

### 5. The selected story card offers Inspect
Type: Behavior
Status: done

Behavior: Example 3: a selected Backlog or Taken card shows an inspect
toggle like its Done disclosure; it opens and closes the inline detail,
leaving the selection; the row has no Inspect story; a starting story's
toggle is protected by its startup frame as the row control was.

Proof: rewrite `stories/selected-story-inspection.spec.ts` cases that name
the row's Inspect story; update `test-support/storyCardControls.ts`,
`storyActionNames.ts` and other Inspect readers found by the consumer trace
(term `Inspect story`, `Hide detail`, `SelectedStoryInspect`). Delete
`SelectedStoryInspect.tsx`.

Learning: the card's toggle is a "Detail" disclosure (`aria-expanded`) like
the Done history; `StoryCardInspect.tsx` replaces `SelectedStoryInspect.tsx`,
and `cardDetail` in `page-objects/storyActions.ts` locates it.

CI repair: run 46828051126 on `556fb60a4` failed
`e2e/sessions/agent-launch-attention-taken.spec.ts:109` (published facts read
the selected card's Detail; `storyCardAttention.ts` now drops
`.story-card-inspect` with the other local parts) and
`navigation/dashboard-header.spec.ts:43` (Detail 0.848 in view at 320×256:
the Start caption's wrapped row squeezed the Board; slice 6 removed it, run
46830194873's dashboard-frontend job passed).

### 6. Starts show no caption; the card says a kept Start
Type: Behavior
Status: done

Behavior: Examples 4 and 5: no Start shows a note under it, in its tooltip,
or in its accessible description; the dialog keeps its state sentence; a kept
Start's card launch facts say “Started here, no session yet”.

Proof: `launches/story-card-launch-offers.spec.ts` (“noted Starts …” cases
become: no note on hover, focus or without hover; dialog sentence kept; card
shows Not ready and Preparing) and `launches/selected-story-starts.spec.ts`
(lines 86, 88, 160, 210); a kept-start case asserts the card text. Consumer
trace terms: `Not assessed as ready`, `Being prepared`, `Started here, no
session yet`, `dashboard-action-noted`, `keptStartNote`.

CI repair carried here: CI run 46826024711 on slice 4's `258d33b8e` failed
`story-card-launch-offers.spec.ts:156` (chromium-desktop): the noted Start's
tooltip note sat 0.445 in the viewport once the selected story's actions
moved left. Slice 4's reader selection missed this spec. This slice retires
that note and rewrites the case; its proof runs the spec in every frontend
project (`chromium` and `chromium-desktop`).

Learning: Notes (`StoryNotesControl.tsx`) still uses the noted
`DashboardAction` form, so it stays; only the Start's use retires. Its
no-hover rules still sit in `agent-launch.css` and no test covers a noted
action without hover; the refactor named moving them to
`dashboard-actions.css` with a Notes no-hover case as a follow-up.
`storyStartGate.keeps` now owns when a kept Start is said. The evaluation
overlay `Distribution/evaluation/cases/guidance-checks/launch-command-tests/overlay/dashboard/AGENT-LAUNCH.md`
is a case fixture of another project's guidance and stays.

## Execution complete

Product advice: no correction. The Board's row and card carry the story's
promises with no leftover legend, Checked time, row Inspect or Start note.
Follow-up for wrap-up's disposition: the selected story's actions are now
left-justified but their tooltips still open leftward (`tooltip-end`), so
Notes' kept tooltip note may clip at the left edge where the actions wrap at
375 px, as the Start's did in CI run 46826024711; unobserved. It joins
slice 6's named follow-up on the noted form's no-hover CSS and its missing
Notes no-hover test. Process review deferred to wrap-up with Intent Coverage.

## Story obligations

### G1. No frontend case shows Not ready beside the captionless Start
Reported: slice 6 — "no frontend spec asserts card shows Not ready and Preparing"
Story clause: "A not-ready story's Start execution shows no caption below it; the card still shows Not ready."
Disposition: proved by slice 6: `e2e/stories/story-dependencies.spec.ts:167-172` (the same card's Start execution lacks the "Not assessed as ready" description while its badges show Not ready; run `s6-e2e-2`)

## Proof ownership

| Promise | Owner |
| --- | --- |
| Example 1 | Slice 1 |
| Example 1, Checked time | Slices 2 (display) and 3 (wire) |
| Example 2 | Slice 4 |
| Example 3 | Slice 5 |
| Examples 4 and 5 | Slice 6 |
| Wording kept consistent for the moved kept-Start message | Slice 6 |

## Local verification

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Select MakeMe and, for E2E, page objects with the installed test-entry
selector before authoring. Keep default timeouts and never use `test.slow()`.
A delegated focused proof command starts with
`npm run --silent lint -- --authored &&`. Run Dashboard specs as
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend|test:dashboard:backend|test:e2e -- <specs>`.
Run the consumer trace for every removal and give each reader a disposition.
Long macOS checks run from a fully awake machine on AC power under
`caffeinate -s -i`. Full suites are left to CI; slice 3's shared wire change
runs the whole backend observation directory locally because the stream and
read answers have readers outside the named specs.

## Plan concerns

Refinement not needed: six slices, each one outcome with its own proof loop
and under 15 active minutes on the observed spec times. No remaining
slice-specific concern identified in this review.
