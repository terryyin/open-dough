---
id: SEED-456
status: active
planted: 2026-12-02
planted_during: Terry marked up the Dashboard Review changes page and requested two UI improvements
trigger_when: selected from the product backlog
scope: Review changes layout and scope selection
---

# SEED-456 — Streamline Review changes

<a id="streamline-review-changes"></a>

### Give reviewers more room to inspect changes

**Identity:** SEED-456#streamline-review-changes
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/945-give-reviewers-more-room-to-inspect-changes/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"5cefd570573403c1227060589dae7c463f03370030bad040397ae026b47f1fba","plan":"1930d6b7795be1f4abff3f9dad0fed440d8a1251aff2b914e59d22cbe08977e5"}}
```

**Goal:** Developers reviewing a story on the Dashboard's Review changes page
see more of its changed files and diffs at a glance, with story actions and
navigation in one predictable place: the toolbar. This makes reviewing
delivered stories, the developer's main check on agent work, quicker.

**Scope:** On the Review changes page, for the whole project or a selected
story (story context, story actions, comparison and agent information apply
only to a selected story):

- **Story context.** Remove the “Selected story” label above the story's
  status and identifier, and the story title the Recent stories button repeats
  beside its name. Keep the page's main story title.
- **Review changes.** Hide the toolbar's Review changes button while the
  reviewer is on that page. It shows again where available once they leave,
  such as back on the Board.
- **Story actions.** Remove the Notes and Follow up buttons beside the story
  title. The toolbar's Notes and Follow up remain the story's actions.
- **Mark as reviewed.** The toolbar's Mark as reviewed keeps the red
  treatment the session block's Mark as reviewed has, and takes the same height,
  icon-above-label layout, and alignment as the other toolbar buttons. Reviewed
  matches the toolbar the same way.
- **Back to Board.** Move Back to Board to the left end of the toolbar.
- **Panel headers.** Match the height of the file sidebar's Home, Intent
  only, and Changes only row to the Purpose and Proof tab row, so their bottom
  edges align.
- **Comparison information.** Remove the comparison summary's name (such as
  “Published completion” or the chosen sessions) and its changed-file count
  from the review header. The Review changes Home summary shows the changed-file
  count for the current comparison.
- **Agent information.** Move the agent attribution, the comparison's reading
  or failure state with Retry, and the details eye onto the row with the gray
  story status and identifier, after them.

Scope limits: the Board keeps its toolbar arrangement and Recent stories
wording; only Mark as reviewed's size and alignment, which is the same
toolbar control there, follow. The whole-project review keeps its “Whole
project” wording and heading. Scope and comparison choices stay as they are;
[Choose review scope in one dropdown](#unify-review-scope-selection) owns them.

**Key examples:**

- A reviewer opens Review changes for Done story “Tidy the Board toolbar and
  its cues” → the toolbar reads Back to Board, Recent stories, Notes, Follow
  up, Mark as reviewed, then Start session at the right end; no Review changes
  button; Recent stories names no story; the header shows “Done
  SEED-455#tidy-the-board-toolbar”, the agent Koharu-chan and the details eye
  on one row, then the title with no Notes or Follow up beside it, then the
  scope and comparison choices; no “Published completion — 113 changed files”.
- On that page the reviewer selects Home → the Home summary states 113 changed
  files. Choosing a single session comparison changes the count to that
  comparison's.
- The reviewer presses Back to Board → the Board's toolbar shows Review
  changes again, which takes the keyboard as it does today.
- Mark as reviewed in the toolbar is red, as high as Notes, with its icon above
  its label; after marking, Reviewed sits the same way.
- The file sidebar's Home row and the Purpose/Proof tab row end at the same
  height on the page.

<a id="unify-review-scope-selection"></a>

### Choose review scope in one dropdown

**Identity:** SEED-456#unify-review-scope-selection
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/946-choose-review-scope-in-one-dropdown/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"9452d57632c259596b9bdf8fd08d74d8017bf17b32d1fd49cbcd7aca582553ea","plan":"adfb436154290c656708d8be190ce49f3c66b16abee7ae08070c60375aa6f6d2"}}
```

**Goal:** Developers reviewing a story choose what to review from one Review
scope dropdown instead of reading a dropdown, radio groups, and a checkbox
that overlap, so the review header stays compact and the current choice is
clear at a glance.

**Scope:**

- The Review scope dropdown becomes the only scope and comparison control on
  Review changes. It offers, where each applies:
  - **Whole story** — the story's default comparison, which is its published
    completion when one exists. No separate Published completion entry.
  - The story's **landed runs**, each a single comparison.
  - The story's **sessions**, which the reviewer may select together.
  - With exactly one session selected, that session's **runs or published
    ranges** (“Published range N of M”), each a single comparison.
  - **Include merged changes**, a setting toggled in place, offered only when
    the shown comparison supports it, as today.
- Choosing Whole story, a landed run, or a session's run or range is a single
  choice that replaces the current scope; sessions toggle individually as
  today.
- The closed dropdown names the single selected scope or comparison, and
  reads “Multiple selected” when several sessions are selected. Include
  merged changes is a setting, not a scope, and does not change that name.
  The open dropdown marks every selected entry and the setting's state.
- Remove the Comparison and Published ranges radio groups and the separate
  Include merged changes checkbox from Review changes.
- The shown changes, opening behavior (for example a session card opening its
  session), Refresh, and read-in-progress handling stay as they are.
- **Scope limits:** other radio groups on the dashboard, such as CI chosen
  ranges and launch options, are outside this story.

**Key examples:**

- A Done story with a published completion and two landed runs opens with the
  closed dropdown reading “Whole story” and its published completion shown.
  Opening the dropdown lists Whole story, both landed runs, the sessions, and
  Include merged changes; no radio buttons or checkbox appear beside it.
- Choosing a landed run shows that run's changes and the closed dropdown names
  the run. Choosing Whole story again returns to the published completion.
- Selecting two sessions shows their combined changes and the closed dropdown
  reads “Multiple selected”; reopening shows both checked, and unchecking one
  names the remaining session.
- With one session selected whose published close record names two ranges,
  the dropdown offers “Published range 1 of 2” and “Published range 2 of 2”;
  choosing one shows that range's changes.
- On a published comparison that can include merged changes, toggling Include
  merged changes in the dropdown updates the comparison and keeps the closed
  name unchanged. On a comparison that cannot, the entry is absent.
