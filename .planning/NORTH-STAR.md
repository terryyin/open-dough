# Architectural North Star

Temporary direction for current work; revise when evidence changes it and retire
realized topics after checking affected stories. Accepted ADRs remain
authoritative.

## Share one refresh for published Dashboard Git reads

Extend the Review repository and shared fetch from SEED-428 so every
published Dashboard Git read uses one repository and refresh coordinator per
project. Origin remains authoritative. Open, Refresh, and live observation
share checks of trunk and relevant story branches. Advance the displayed refs
only when their commits are locally readable, and keep detail reads pinned.
When refresh fails, retain the last readable view with its confirmation time
and sync status. Actions that need current state require a successful fresh
check. The
[Board trunk story](https://github.com/terryyin/open-dough/blob/d71b0c6d6dc3c767a80efc93ac03247f467d7881/.planning/seeds/SEED-430-read-published-project-data-from-local-git.md#open-the-board-from-the-verified-git-trunk)
establishes the shared observation, and the
[published-progress](https://github.com/terryyin/open-dough/blob/00f50db1827d870ecd899ba2e3cde097f7c38300/.planning/seeds/SEED-430-read-published-project-data-from-local-git.md#follow-published-progress-from-local-git),
[pinned records](https://github.com/terryyin/open-dough/blob/d87a0a87e63612378a454e378606cb00bd49dcbf/.planning/seeds/SEED-430-read-published-project-data-from-local-git.md#read-board-records-at-published-pins),
[shared Board and Review refresh](https://github.com/terryyin/open-dough/blob/cbf6cd647560f2660b0ec1b185e69f2174d637de/.planning/seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review),
[published Intent](https://github.com/terryyin/open-dough/blob/9131c4e8407c83cd64e0275f2357ff2047c9455a/.planning/seeds/SEED-434-browse-published-intent-from-local-git.md#browse-published-intent-from-local-git), and
[remaining Review opens](https://github.com/terryyin/open-dough/blob/fd4cb4398f0d2d6b0bd8567fbb15a244088abc1d/.planning/seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh)
stories extend it to branches, records, Review, and Intent.
[CI](https://github.com/terryyin/open-dough/blob/b70aee3844af49e2ea72059bf5916f0d3d03eedc/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git)
carries the remaining inventory. Retire this topic once those readers use the
shared Git boundary where their scope requires it.

## Make production code directly testable instead of growing test support

Test support (`dashboard/test-support/` at ~790 files beside ~1,145 production
files, and `Distribution/tests/support/` at ~361 files) may hold **only data
builders (MakeMe) and page objects**, with the rare exception of minimal seam
code strictly forced by a framework limitation. **Adding any new wrapper to test
support is forbidden; every further change outside data builders and page
objects may only remove code from test support** until tests exercise production
code directly. Count setup and support when judging the cost of a test. Keep
the case's inputs and expected outcomes visible.

When a case would need a wrapper or wide helper imports, reshape the production
seam while preserving behavior. Keep wire and command adapters thin over
strongly typed handlers. Give UI components narrow typed inputs and shared
boundary contracts so specs mount the owning component.

## Act as soon as the page allows

UI tests act as the reader does: render and deliver input as soon as the page
allows it, and wait only for what the action changes through retrying
assertions, as
[Which entry a case uses](../dashboard/frontend-tests/README.md#which-entry-a-case-uses)
describes. New cases act directly. Remove the remaining React `act` wrapping
as its test families move.

## Plain Vitest for unit tests; Playwright only for E2E

Keep `@playwright/test` out of `dashboard/frontend-tests/`, reserving Playwright
(`@playwright/test` and its `Given / When / Then` step style) exclusively for
`e2e/`.
`dashboard/frontend-tests/` runs on **plain Vitest with embedded headless Chromium**
(Vitest Browser Mode, as in Doughnut — real Chromium DOM and CSS without
`@playwright/test` imports, `page.route(...)`, `test.step(...)`, or page
objects); move any true multi-service or full-reload straggler to `e2e/` (or
drop duplicates) rather than adding Playwright to `frontend-tests/`.

Applies to all upcoming dashboard (`dashboard/server/`, `dashboard/src/`,
`dashboard/*-tests/`, `dashboard/test-support/`), distribution (`Distribution/`),
test-optimization, and refactoring work, under
[ADR 0002](../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
and the installed
[test boundary rule](../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary).

## Resolve effective CI status in the execution observer

A commit excluded from the selected check inherits its parent's effective CI
status on the same target. The observer verifies the exclusion and identifies
the actual run. Progress reads, completion and recovery consume that result
through the existing mailbox. A closure-only parent lookup left ordinary
handoff and chains of excluded commits waiting for a run.
[CI status for excluded commits](seeds/SEED-469-inherit-ci-status-through-skipped-commits.md#inherit-ci-status-through-skipped-commits).
