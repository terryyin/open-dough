# Choose review scope in one dropdown

**Identity:** SEED-456#unify-review-scope-selection
**Source:** [Choose review scope in one dropdown](../../seeds/SEED-456-streamline-review-changes.md#unify-review-scope-selection)

## Goal and scope

Developers reviewing a story choose what to review from the one Review scope
dropdown. It holds Whole story, the scope's landed runs, the sessions, a
single chosen session's published ranges, and the Include merged changes
setting. The seed's Scope and Key examples are the complete promise. In
summary:

- Whole story is the story's default comparison, its published completion when
  one exists. The dropdown has no separate Published completion entry.
- Landed runs and published ranges are single choices. Sessions toggle and can
  be selected together.
- The closed dropdown names the one selected scope or comparison. With several
  sessions selected, it reads “Multiple selected”. Include merged changes does
  not change that name.
- The Comparison and Published ranges radio groups and the Include merged
  changes checkbox leave Review changes.

Exclusions: other radio groups (CI Chosen ranges, launch options, project
choice), the comparison summary and header layout that
[plan 945](../945-give-reviewers-more-room-to-inspect-changes/PLAN.md) owns,
and any change to what each comparison reads or shows.

## Architectural direction

- [Dashboard UX/UI North Star › Review in Intent](../../../docs/dashboard-ux-ui-north-star.md#review-in-intent),
  “Sessions and Compare”: the slices keep every choice the topic names
  (sessions together, the published comparison, Landed runs, Include merged
  changes where supported). Only the control that offers them changes.
- [Architectural North Star › Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  scenario steps keep naming the comparison they choose. Only the page objects
  learn that it now sits in Review scope: `reviewChangesComparison.ts`,
  `support/reviewControls.ts`, `reviewChangesLandedRun.ts`, and
  `frontend-tests/intent/intent-story-compare-page.ts` with
  `intent-review-scope-page.ts`. Add no new wrapper.
- [Architectural North Star › Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  new and changed cases act directly.
- PFE: reuse `CompactSelect` (`dashboard/src/CompactSelect.tsx`), which is
  already a multiselectable listbox combobox whose owner supplies options,
  the closed name (`current`), and commit meaning. `IntentScopeSelect` grows to
  own every entry. `ComparisonChoices` stays for `IntentCiChosenRanges`.
  `ComparisonInclusion` and `PublishedRangeSwitch` are deleted once nothing
  else renders them.

## Outside-in proof

| Promise (key example) | Owner | Observation |
| --- | --- | --- |
| Done story with published completion and landed runs: closed “Whole story”, open lists Whole story then the runs; no Comparison radio group | Slice 1 | Changed case in `dashboard/frontend-tests/intent/intent-story-comparison-bar.spec.ts` (fixture `openWithLandedRun`, no sessions) through `intentReviewScope` |
| Choosing a landed run shows it and names it closed; Whole story returns to the published completion | Slice 1 | Same spec's “details follow the chosen comparison” case, choosing through the dropdown; e2e `story-review-one-shot-choice*.spec.ts` and `recently-done-one-shot-review.spec.ts` through `reviewChangesLandedRun.ts` |
| A story with nothing to choose offers no dropdown choice beyond Whole story | Slice 1 | `expectNoSwitch` consumers: `e2e/intent/intent-done-retained-workspace.spec.ts`, `e2e/review/story-review-one-shot-unavailable.spec.ts` |
| Two sessions selected read “Multiple selected”; both stay selected when opened; unselecting one names the other | Slice 2 | Changed cases in `intent-story-compare-sessions.spec.ts`; `expectSessionChosen` in `reviewChangesComparison.ts` and `sidePanelPages.ts`, with e2e `intent-session-scope.spec.ts` |
| One session with two published ranges offers “Published range 1 of 2” and “2 of 2” in the dropdown; choosing one shows it; no Published ranges radio group | Slice 3 | Changed cases in `intent-story-compare-session-runs.spec.ts`; `choosePublishedRange` consumers `e2e/intent/intent-published-range-source.spec.ts`, `e2e/sessions/recently-done-published-sessions.spec.ts`, `e2e/sessions/admitted-session-completion.spec.ts` |
| Include merged changes toggles in the dropdown, updates the comparison, keeps the closed name; absent where unsupported; no checkbox | Slice 4 | `intent-story-comparison-bar.spec.ts` merged step and row-layout case; `includeMerged`/`expectMergedIncluded` consumers `e2e/intent/intent-done-branch-contributions.spec.ts`, `e2e/intent/intent-taken-branch-contributions.spec.ts` |

Each slice also runs the consumer trace over its diff and adds every reached
spec to its focused command.

## Slices

### 1. Whole story and landed runs are chosen from Review scope

Type: Behavior
Status: done

Behavior: A Done story has a published completion and landed runs. Its Review
scope dropdown reads “Whole story”. Opened, it lists Whole story, each landed
run by its existing name (launch kind, time, and revision or “No published
comparison”), and then any sessions. Choosing a run shows that run's
comparison, and the closed dropdown names the run. Choosing Whole story again
shows the published completion. Today's reselect of the shown run (a re-read)
still works by choosing it again. The Comparison radio group is gone. The
dropdown renders whenever it offers more than Whole story, including for
stories without sessions. With a session selected, the runs listed are that
session's runs, as the Comparison radios listed them before.

Approach: `IntentStoryCompare.tsx` passes the run choices to
`IntentScopeSelect`, which gives them single-choice commit meaning: a run calls
`onRun`, and Whole story clears sessions and the run. The page objects
`choose`, `expectChosen`, `expectOffered`, `expectOnly`, `expectListed`,
`expectNoSwitch`, and the landed-run object read the dropdown. Steps that named
“Published completion” as the choice now name “Whole story”. Follow-up and
summary texts that say “Published completion” stay.

Proof: the cases in rows 1–3 of the proof table and the consumer trace with
terms `Comparison`, `radiogroup`, `Published completion`, `Landed runs`,
`comparisonChoice`, `expectNoSwitch`, `landedRun`.

Accepted proof uses `openWithLandedRun` in `intent-story-comparison-bar.spec.ts`
to check the ordered entries, closed value, local reread, default return and row
bounds. The session-evidence case checks the active session’s comparison sources
and available choices. The E2E cases check actual retained-run selection,
Refresh, the no-choice case, and narrow-screen persistence with the drawer closed.
The frontend cohorts passed 72 and 5 tests. E2E passed 29 cases, and the final
narrow-drawer case passed after correcting its attempt to click through the drawer.

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-comparison-bar.spec.ts frontend-tests/intent/intent-story-compare-done.spec.ts frontend-tests/intent/intent-story-compare-evidence.spec.ts frontend-tests/intent/intent-story-compare-gaps.spec.ts frontend-tests/intent/intent-story-compare-selected-counts.spec.ts frontend-tests/intent/intent-story-compare-session-evidence.spec.ts frontend-tests/intent/intent-story-compare-fixed.spec.ts frontend-tests/intent/intent-story-compare-reading.spec.ts frontend-tests/intent/intent-story-result-browser.spec.ts frontend-tests/intent/intent-story-compare-sessions.spec.ts frontend-tests/intent/intent-story-compare-session-runs.spec.ts frontend-tests/intent/intent-session-review-opening.spec.ts frontend-tests/intent/intent-session-scope-titles.spec.ts frontend-tests/intent/intent-story-session-details.spec.ts frontend-tests/intent/intent-story-session-details-kept.spec.ts frontend-tests/intent/intent-test-optimization-candidates.spec.ts frontend-tests/intent/intent-summary-story-comparison-sort.spec.ts frontend-tests/intent/intent-story-views-narrow.spec.ts frontend-tests/intent/intent-files-drawer.spec.ts frontend-tests/intent/intent-sidebar-toggle.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-compare-session-evidence.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=/Users/terryyin/git/open-dough/.git/worktrees/choose-review-scope-in-one-dropdown/open-dough/evidence/slice-1-e2e-proof.json npm run --silent test:e2e -- --workers=2 e2e/intent/intent-done-retained-workspace.spec.ts e2e/intent/intent-published-range-source.spec.ts e2e/intent/intent-session-scope.spec.ts e2e/navigation/side-panel-content-replacement.spec.ts e2e/navigation/side-panel-content-switching.spec.ts e2e/review/recently-done-one-shot-review.spec.ts e2e/review/story-review-completed-merge-edits.spec.ts e2e/review/story-review-completed.spec.ts e2e/review/story-review-follow-up.spec.ts e2e/review/story-review-one-shot-choice-races.spec.ts e2e/review/story-review-one-shot-choice-refresh.spec.ts e2e/review/story-review-one-shot-choice.spec.ts e2e/review/story-review-one-shot-unavailable.spec.ts e2e/review/story-review-one-shot.spec.ts e2e/review/story-review-recorded-landing.spec.ts e2e/review/story-review-story-branch-landed.spec.ts e2e/sessions/recently-done-published-sessions.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=/Users/terryyin/git/open-dough/.git/worktrees/choose-review-scope-in-one-dropdown/open-dough/evidence/slice-1-e2e-drawer-proof.json npm run --silent test:e2e -- e2e/review/story-review-one-shot-choice-races.spec.ts
```

The independent refactor removed the unused radio default and reselect callback. The two surviving radio groups passed 9 focused checks in the session-runs and session-evidence specs.

Published slice 1 at `7fb744ab658ac3cb4adda534b6f961f9d046c42b`. The [Board CI repair](diagnosis-accessible-board.md) substantiated the stale pointer target and passed both focused frontend cases.

### 2. Several selected sessions read “Multiple selected”

Type: Behavior
Status: done

Behavior: A story has several sessions. The reviewer selects two. The changes
are their combined comparison, as today, and the closed dropdown reads
“Multiple selected”. Reopened, both sessions show as selected. Unselecting one
names the remaining session.

Approach: `IntentScopeSelect`'s `current` names the one chosen entry or
“Multiple selected”. `expectSessionChosen` checks the selected options and the
closed name under that rule.

Proof: row 4, with consumer-trace terms `expectSessionChosen`, `Review scope`,
`, ` (the old joined name), and `intent-scope-select`.

Accepted proof uses `intent-story-compare-sessions.spec.ts` and its published session fixtures to observe the exact two marked options, both UUIDs, the combined file and the remaining session name and file. The broad mounted cohort had 50 passes before the trimmed-name assertion was corrected. The subject spec then passed 9/9, and the four reached E2E specs passed 8/8 on the final candidate.

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-compare-sessions.spec.ts frontend-tests/intent/intent-story-compare-session-evidence.spec.ts frontend-tests/intent/intent-story-compare-session-runs.spec.ts frontend-tests/intent/intent-session-scope-titles.spec.ts frontend-tests/intent/intent-session-review-opening.spec.ts frontend-tests/intent/intent-story-session-details.spec.ts frontend-tests/intent/intent-story-session-details-kept.spec.ts frontend-tests/intent/intent-story-comparison-bar.spec.ts frontend-tests/intent/intent-story-compare-done.spec.ts frontend-tests/intent/intent-story-compare-evidence.spec.ts frontend-tests/intent/intent-story-compare-gaps.spec.ts frontend-tests/intent/intent-story-compare-selected-counts.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-compare-sessions.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=/Users/terryyin/git/open-dough/.git/worktrees/choose-review-scope-in-one-dropdown/open-dough/evidence/slice-2-e2e-proof.json npm run --silent test:e2e -- --workers=2 e2e/intent/intent-session-scope.spec.ts e2e/navigation/side-panel-content-replacement.spec.ts e2e/navigation/side-panel-content-switching.spec.ts e2e/sessions/recently-done-published-sessions.spec.ts
```

### 3. A chosen session's published ranges are chosen from Review scope

Type: Behavior
Status: planned

Behavior: With exactly one session selected whose published close record names
two ranges, the dropdown lists “Published range 1 of 2” and “Published range 2
of 2” after that session. Choosing one shows that range's changes and names it
closed. The choice survives Refresh, as today. The Published ranges radio group
is gone.

Approach: `IntentStoryCompare` passes `ranges` and `runKey` to
`IntentScopeSelect` as single-choice entries that call `onRun`. Delete
`PublishedRangeSwitch` and keep `publishedRangeWords` for
`IntentCiChosenRanges`. `choosePublishedRange` opens the dropdown.

Proof: row 5, with consumer-trace terms `Published ranges`,
`PublishedRangeSwitch`, `choosePublishedRange`, `Published range`.

### 4. Include merged changes is toggled in Review scope

Type: Behavior
Status: planned

Behavior: On a published comparison that can include merged changes, the
dropdown's last entry is Include merged changes, marked selected when included.
Choosing it toggles the setting. The comparison updates, and the closed
dropdown keeps the scope's name. The entry is disabled while a read is in
progress, as the checkbox was. On a comparison that cannot include merged
changes, such as a landed run, the entry is absent. No checkbox remains.

Approach: `IntentScopeSelect` takes the optional setting and toggles it through
`onIncludeMergedChanges`. Delete `ComparisonInclusion`. The comparison-bar row
case measures the dropdown instead of the radio and the checkbox, at 1280 and
375 px. `includeMerged` and `expectMergedIncluded` read the entry's selected
state.

Proof: row 6, with consumer-trace terms `Include merged changes`,
`ComparisonInclusion`, `includeMerged`, `expectMergedIncluded`,
`story-review-inclusion`.

## Decisive premises

| Premise | Consuming operation | Observation (form and profile) | When | Result |
| --- | --- | --- | --- | --- |
| Whole story with no run chosen shows the published completion, so one entry is enough | Slice 1 | `useStoryComparison.ts` sets `shown` to `"published"` unless a run is selected. The baseline run below opens `openWithLandedRun` without choosing and asserts the summary “Published completion” | `1d6002653`, 2026-12-02 | Confirmed |
| Today the scope dropdown renders only when the story has sessions | Slice 1 | `IntentStoryCompare.tsx` guards `IntentScopeSelect` on `sessions.length > 0`. `openWithLandedRun` has no sessions, and its row case measures the radio, not the dropdown | `1d6002653` | Confirmed: slice 1 changes the guard |
| Frontend proof route runs here | Slices 1–4 | `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-comparison-bar.spec.ts frontend-tests/intent/intent-story-compare-sessions.spec.ts frontend-tests/intent/intent-story-compare-session-runs.spec.ts frontend-tests/intent/intent-story-compare-fixed.spec.ts` | `1d6002653`, 2026-12-02, load ≈ 5 | 4 files, 20 tests passed |
| E2E proof route runs here | Slices 1, 3, 4 | `OPEN_DOUGH_E2E_PROOF_RECORD=<tmp>/e2e-proof.json env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- e2e/intent/intent-done-branch-contributions.spec.ts e2e/intent/intent-published-range-source.spec.ts` | `1d6002653`, 2026-12-02 | Exit 0; the proof record lists 4 passed tests |
| `CompactSelect` supports per-entry toggling and an owner-chosen closed name | Slices 1, 2, 4 | `CompactSelect.tsx`: with `chosen`, every commit calls `onCommit`; `current` is the closed content. The shipped session multi-select passes in the baseline `intent-story-compare-sessions.spec.ts` | `1d6002653` | Confirmed |

Unverified remainder: the exact e2e set each slice reaches. Each slice's
consumer trace settles it, and this does not change sizing.

## Current decisions

- Whole story and Published completion are one entry (developer decision,
  2026-12-02).
- A single chosen session's runs and published ranges also move into the
  dropdown (developer decision, 2026-12-02).
- Choosing any entry closes the dropdown, as `CompactSelect` does today.
  Changing several sessions takes one opening each.
- Plan 945 changes the same header row (`IntentComparisonBar.tsx`,
  `IntentHeader.tsx`, `reviewChangesComparison.ts`). Whichever plan executes
  second starts from trunk with the other's landed changes and adapts the
  row-layout case. Neither waits for the other.
- Four Behavior slices. Each removes one control and has its own proof loop,
  and each can land alone.

## Execution context

- Owned worktree: `/Users/terryyin/git/open-dough/.worktrees/choose-review-scope-in-one-dropdown`
  on `codex/choose-review-scope-in-one-dropdown`, starting from `c1ede564c`.
- Story Branch Mode, publisher `dashboard-territory.local-open-dough`, agent
  Mana-chan. Execution publishes to `origin/codex/choose-review-scope-in-one-dropdown`.
  Integration target: `origin/main`. Default checkout: `/Users/terryyin/git/open-dough`.
- Accepted Take `eb517b09f94e1acd062f7d0c4957fa6c85c57ad8` was confirmed on the
  story branch. The worktree passed the locked npm install and native Chromium check.
- Codex observer for `terryyin/open-dough`, workflow `ci.yml`, coordinator
  `09d029ec-957b-41fd-a206-ee25b0b042b6`, mailbox `/tmp/dough-ci-501/watch-NLbZlS`,
  PID `19063`, session `94223`, cell `g2:10`.

## Local verification

Follow the
[shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) and
[`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
selection before authoring the browser tests. Keep the default timeout, and
never use `test.slow()`. Delegated focused proof starts with
`npm run --silent lint -- --authored &&` (AGENTS.md). Frontend focused command
form (from the workspace root):

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- <spec files>
```

E2E specs the consumer trace reaches run through:

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- <spec files>
```

No broader local suite is required. The change covers Dashboard frontend
components and their page objects, and hosted CI runs the full frontend and
e2e groups.

## Concern evidence

Refinement not needed: four independent Behavior slices, each with mapped
proof and observed premises. This review identified no remaining
slice-specific concern.
