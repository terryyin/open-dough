# Accepted proof for Review scope

## Slice 1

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

## Slice 2

Accepted proof uses `intent-story-compare-sessions.spec.ts` and its published session fixtures to observe the exact two marked options, both UUIDs, the combined file and the remaining session name and file. The broad mounted cohort had 50 passes before the trimmed-name assertion was corrected. The subject spec then passed 9/9, and the four reached E2E specs passed 8/8 on the final candidate.

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-compare-sessions.spec.ts frontend-tests/intent/intent-story-compare-session-evidence.spec.ts frontend-tests/intent/intent-story-compare-session-runs.spec.ts frontend-tests/intent/intent-session-scope-titles.spec.ts frontend-tests/intent/intent-session-review-opening.spec.ts frontend-tests/intent/intent-story-session-details.spec.ts frontend-tests/intent/intent-story-session-details-kept.spec.ts frontend-tests/intent/intent-story-comparison-bar.spec.ts frontend-tests/intent/intent-story-compare-done.spec.ts frontend-tests/intent/intent-story-compare-evidence.spec.ts frontend-tests/intent/intent-story-compare-gaps.spec.ts frontend-tests/intent/intent-story-compare-selected-counts.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-compare-sessions.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=/Users/terryyin/git/open-dough/.git/worktrees/choose-review-scope-in-one-dropdown/open-dough/evidence/slice-2-e2e-proof.json npm run --silent test:e2e -- --workers=2 e2e/intent/intent-session-scope.spec.ts e2e/navigation/side-panel-content-replacement.spec.ts e2e/navigation/side-panel-content-switching.spec.ts e2e/sessions/recently-done-published-sessions.spec.ts
```

The Board repair was accepted on the story branch at `4d054f9983c60331fcb563e6acfa5387628e116d`. Its hosted run `46849229472` was cancelled by the same-ref workflow concurrency group after slice 2 triggered run `46850741808`, which contains the repair. Slice 2 was accepted at `8c846da7dd7a73f0b0eac59ddb5ffae523926663`.

## Slice 3

The mounted range and session cases open real Review scope options from a single published-session fixture. They observe exact order, one selected range, selected files and SHA pairs, Refresh, return to the session default, and Whole story. The broad cohort had 46 passes. The session-evidence spec then passed 5/5 after adding the newly visible ranges to the exact option list. The four reached E2E specs passed 8/8, exercising exact published files and Follow up sources after selecting range 2.

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-compare-session-runs.spec.ts frontend-tests/intent/intent-story-compare-session-evidence.spec.ts frontend-tests/intent/intent-story-compare-sessions.spec.ts frontend-tests/intent/intent-session-review-opening.spec.ts frontend-tests/intent/intent-story-compare-reading.spec.ts frontend-tests/intent/intent-story-compare-fixed.spec.ts frontend-tests/intent/intent-story-compare-done.spec.ts frontend-tests/intent/intent-story-comparison-bar.spec.ts frontend-tests/intent/intent-session-scope-titles.spec.ts frontend-tests/intent/intent-story-session-details.spec.ts frontend-tests/intent/intent-story-session-details-kept.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-compare-session-evidence.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=/Users/terryyin/git/open-dough/.git/worktrees/choose-review-scope-in-one-dropdown/open-dough/evidence/slice-3-e2e-proof.json npm run --silent test:e2e -- --workers=1 e2e/intent/intent-published-range-source.spec.ts e2e/sessions/recently-done-published-sessions.spec.ts e2e/sessions/admitted-session-completion.spec.ts e2e/intent/intent-session-scope.spec.ts
```

The independent pass moved the identical helper bytes to `publishedSessionRanges.ts`. All three named imports resolved and authored lint passed, preserving the accepted browser proof.

Slice 3 was accepted at `05688f92501dda619345b0797cdb95b47398ef07`.

## Slice 4

The published completion and captured run in the comparison-bar fixture prove option order, both selected marks, checkbox absence, stable label, widening of the pair, and omission on the landed run. The fixed comparison fixture holds Refresh to verify both mouse and keyboard activation leave the disabled setting unchanged. The row fits at 1280 and 375 px. Frontend passed 58/58 plus the 3/3 mark renewal. The six reached E2E files passed 8/8, including exact real Git comparisons before and after toggling.

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-comparison-bar.spec.ts frontend-tests/intent/intent-story-compare-fixed.spec.ts frontend-tests/intent/intent-home-activation-scope.spec.ts frontend-tests/intent/intent-story-compare-reading.spec.ts frontend-tests/intent/intent-story-compare-done.spec.ts frontend-tests/intent/intent-story-compare-sessions.spec.ts frontend-tests/intent/intent-story-compare-session-runs.spec.ts frontend-tests/intent/intent-story-compare-session-evidence.spec.ts frontend-tests/intent/intent-session-review-opening.spec.ts frontend-tests/intent/intent-session-scope-titles.spec.ts frontend-tests/intent/intent-story-session-details.spec.ts frontend-tests/intent/intent-story-session-details-kept.spec.ts frontend-tests/intent/intent-story-views-narrow.spec.ts frontend-tests/intent/intent-files-drawer.spec.ts frontend-tests/intent/intent-summary-story-comparison-sort.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-comparison-bar.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=/Users/terryyin/git/open-dough/.git/worktrees/choose-review-scope-in-one-dropdown/open-dough/evidence/slice-4-e2e-proof.json npm run --silent test:e2e -- --workers=1 e2e/intent/intent-done-branch-contributions.spec.ts e2e/intent/intent-taken-branch-contributions.spec.ts e2e/intent/intent-done-retained-workspace.spec.ts e2e/review/story-review-completed.spec.ts e2e/review/story-review-completed-merge-edits.spec.ts e2e/intent/intent-session-scope.spec.ts
```

Slice 4 was accepted at `383f27fe680ea0594c0a82ef10e0f6061bb158bb`. The independent pass confirmed the same setting name, availability, selection, and callback after consolidating the representation and removing the unused test-support control. No browser proof changed.

The retrospective reviewed the four feature increments and the separately verified Board test repair. Mounted proof holds the user's menu choices and disabled transitions at the UI boundary. E2E covers Git history, retained sessions, exact comparisons, and file or line follow-up sources. Implementation follows ADR 0008's selected-story and session-opening concepts. The process review remains selected for wrap-up after its one Intent Coverage check on disabled activation.

### Disabled activation proof renewal

The wrap-up probe at `383f27fe680ea0594c0a82ef10e0f6061bb158bb` found that the keyboard step could reopen the menu after an incorrect mouse action dismissed it. The fixed-comparison spec now observes expansion and selected state after each input. Its four tests passed, and a fresh isolated replay failed only at the new mouse assertion when the disabled guard was removed. With the guard restored all four cases passed again. Only the subject test changed, and its two separate assertions follow the existing control and held-read fixture without a new support concept. The retrospective's product and source conclusions remain applicable.

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-compare-fixed.spec.ts
```
