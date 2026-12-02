# Prove Notes' note on a phone without hover

**Identity:** SEED-455#prove-notes-phone-note
**Source:** [Prove Notes' note on a phone without hover](../../seeds/SEED-455-tidy-the-board-toolbar.md#prove-notes-phone-note)

## Goal and scope

A developer on a phone, where nothing hovers, reads why the selected story's
Notes waits beneath its Notes button in Dashboard actions. A maintained check
keeps this behavior. On a narrow page with hover, the note stays in Notes'
tooltip. The noted Dashboard action's no-hover rules move to the action row's
stylesheet.

Exclusions: no change to Notes' wording, to when it has a note, or to wide
pages, where the note always shows beneath the button from 48 rem up. The
unreadable note takes the same path; the checks prove only the waiting note.

## Outside-in proof

| Promise (key example) | Owner | Observation |
| --- | --- | --- |
| 375 px, no hover: icon, note beneath and wholly in view, button described by it | Slice 1 | New case in `dashboard/frontend-tests/stories/selected-story-inspection.spec.ts` (touch `chromium` instance) |
| 375 px, hover: note hidden until Notes' tooltip opens, button still described by it | Slice 1 | New desktop spec in the `chromium-desktop` instance |
| Wide page and existing row Notes behavior unchanged after the move | Slice 1 | Existing cases in `selected-story-inspection.spec.ts` and consumers from the consumer trace |

## Slices

### 1. A phone row Notes shows its note beneath it only where nothing hovers

Type: Behavior
Status: done

Behavior: A selected story has a waiting note, and the page is 375 px wide.
Without hover, the row's Notes is its icon, and its note ("N notes waiting")
shows beneath the button, wholly in view. The note describes the button. With
hover, the note is hidden until the developer hovers Notes; it still describes
the button.

This is existing behavior; the checks establish its regression proof. In the
same slice, move the `.dashboard-action-noted` `@media (hover: none)` rules from
`dashboard/src/agent-launch.css` into `dashboard/src/dashboard-actions.css`.
`DashboardActions.tsx` imports that stylesheet. `agent-launch.css` keeps
only its story-card reason rules. Update the comments that point between the
two stylesheets: `dashboard-actions.css` "(./agent-launch.css)" and the
`agent-launch.css` block comment.

Proof:

- No hover: add a case beside the existing row Notes cases. It applies
  `emulateMedia([{ name: "hover", value: "none" }])`
  (`../review/browser-session.ts`), which states the condition: this
  touch-context instance already reports `(hover: none)`. It mounts
  `boardWithStages({ width: 375, height: 700 })`, selects the Taken story, and
  asserts the following:
  - the waiting note is visible and wholly in view (`toBeInViewport({ ratio: 1 })`);
  - its top is at or below Notes' bottom (`box` from `../launches/launch-layout-page.ts`);
  - Notes' accessible description is that note.
- With hover: add a desktop spec, for example
  `dashboard/frontend-tests/stories/selected-story-notes-hover-desktop.spec.ts`,
  to `desktopSpecs` in `dashboard/frontend.vitest.config.mts`. It asserts
  `matchMedia("(hover: hover)")` and builds its own minimal Board through
  MakeMe: one Taken story with one waiting note, matching the key example. At
  375 px it asserts that the button is described by the note and that the note
  is hidden. After `userEvent.hover` on Notes, it asserts that the note is
  visible. Compose the state directly; do not copy `boardWithStages`.
- Run the consumer trace over the CSS move with terms
  `dashboard-action-noted`, `frame-tooltip`, `hover: none` and
  `notes waiting`. Give each consumer a disposition, including the Board-look
  and Notes control specs it finds.

Focused command (from the workspace root):

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/stories/selected-story-inspection.spec.ts frontend-tests/stories/selected-story-notes-hover-desktop.spec.ts
```

Add any spec files the consumer trace reaches to the same command.

Accepted proof (2026-12-02, on `5636968f2` plus the slice's change): the
focused command passed (2 files, 10 tests), and the same command with the
consumer-trace specs `story-notes-control`, `frame-board-look`,
`frame-sessions-look`, `accessible-board-touch`, `board-reading-keys`,
`review-changes-current-scope`, `intent-story-notes`,
`story-card-launch-offers` and `story-card-startup` passed (11 files, 41
tests). Renaming the moved selectors in `dashboard-actions.css` failed the new
no-hover case at `toBeInViewport` and the existing wide case, then the file
was restored. The moved rules keep their specificity and still win over
`.tooltip-control { display: inline-flex }`, so the wide-page cascade remainder
is settled.

Learnings:

- The touch `chromium` instance applies the no-hover rules at every width, so
  the existing wide row Notes case also depends on the moved rules.
- Refactor follow-up for wrap-up: about seven frontend test sources type the
  Notes read response (`{ kind: "notes", notes: … }`) inline. A MakeMe builder
  beside `aStoredStoryNotesDocument` in
  `Distribution/tests/support/storyNoteTestData.mjs` would serve them all.

## Execution complete

Product advice: no change. The phone and hover Notes behavior is now held by
maintained checks, and nothing learned shifts the queued Board toolbar work.
For wrap-up: a MakeMe builder for the Notes read response would replace the
inline copies in about seven frontend test sources (see Learnings).

## Decisive premises

| Premise | Consuming operation | Observation (form and profile) | When | Result |
| --- | --- | --- | --- | --- |
| Without hover at 375 px, the note shows beneath Notes, wholly in view, and describes it | Slice 1 no-hover case | Scratch case with the assertions above in `selected-story-inspection.spec.ts`, run through the focused `test:dashboard:frontend` command (touch `chromium` instance), then reverted | `fd84ee0c1`, 2026-12-02 | Passed: "2 notes waiting" is beneath and in view, and describes the button |
| The no-hover case discriminates | Slice 1 no-hover case | The same scratch case with the three `.dashboard-action-noted` no-hover selectors in `agent-launch.css` renamed, then reverted | `fd84ee0c1`, 2026-12-02 | Failed at `toBeVisible`, as required |
| The default frontend instance cannot show the with-hover case | Slice 1 hover case placement | Scratch case with `emulateMedia([{ name: "hover", value: "hover" }])` in the touch instance logged `matchMedia("(hover: none)")` as true; `frontend.vitest.config.mts` gives that instance `hasTouch: true` | `fd84ee0c1`, 2026-12-02 | Confirmed: the with-hover case must live in `desktopSpecs` |
| With hover at 375 px, the note is hidden until Notes is hovered | Slice 1 hover case | Scratch desktop spec added to `desktopSpecs`, run through the focused command (`chromium-desktop` instance), then reverted | `fd84ee0c1`, 2026-12-02 | Passed: hover matched, the button was described, the note was hidden, then visible on hover |

Unverified remainder: whether moving the rules after the action row's own
rules changes the cascade on wide pages. The slice's existing wide-page row
Notes cases and the consumer trace observe this; it does not affect sizing.

## Current decisions

- One slice: the checks and the stylesheet move form one cohesive change. Its
  only effect is to keep the move's behavior proven.
- The hover check owns its fixture in the desktop spec. Desktop specs run in a
  separate instance, and the touch spec's fixture carries unrelated stages.

## Local verification

Follow the
[shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) and
[`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
selection before authoring the browser tests. Keep the default timeout, and
never use `test.slow()`. Delegated focused proof starts with
`npm run --silent lint -- --authored &&` (AGENTS.md). No broader local suite
is required: the change touches two Dashboard stylesheets and frontend specs,
and hosted CI runs the full frontend group.

## Concern evidence

Refinement not needed: one slice with mapped proof and observed premises. This
review identified no remaining slice-specific concern.
