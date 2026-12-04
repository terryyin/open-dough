# Correct stalled cards reads and history reader seams

**Identity:** SEED-457#correct-stalled-cards-reads-and-history-reader-seams

**Source:** [Correct stalled cards reads and history reader seams](../../seeds/SEED-457-dashboard-traffic-follow-ups.md#correct-stalled-cards-reads-and-history-reader-seams)

## Provenance

Retrospective correction of
SEED-457#answer-ci-follow-up-cards-within-the-read-limit (story and plan 976
recoverable at `0beba027b:.planning/seeds/SEED-457-dashboard-traffic-follow-ups.md`
and `0beba027b:.planning/slice-plans/976-answer-ci-follow-up-cards-within-the-read-limit/PLAN.md`), commits `dd4e201`, `fcdb333`, `f7c81ad`, `2a3f6cb`, `6600890`,
`fc40b2a` and `637ce5d` (range `5c7e5744e..637ce5d`) on
`claude/answer-ci-follow-up-cards-within-the-read-limit`. Findings were
verified at `637ce5d`.

## Goal and scope

A stalled cards read in Recently done reaches the existing read limit, shows
the failure cue and is read again on the next tick. The published story
history exposes one profile-path member, and the mounted refresh owns its
shared completion lookups, so neither grows test-only seams.

Excluded:

- Rename detection in the bulk profile read stays as it is: `.planning/agents`
  history has no renames, and the warm output is identical.
- The one-frame wait in `session-state-pace-followed-attempt.spec.ts` is an
  accepted repair with local precedent in that file.
- Timing headroom below the 30-second limit is a product decision for the
  developer, outside this correction.

## Findings

1. **A stalled cards GET blocks recovery without a cue** (regression from
   `dd4e201`). `dashboard/src/ciFollowUpPage.tsx` `readWhileReleased`
   (lines 68–72) skips every tick while a read for the shown revision is
   pending, and `pending` clears only when the fetch settles (lines 42–59).
   `readCards` (`dashboard/src/ciFollowUpReadSource.ts:30`) goes through
   `dashboard/src/localSettingRequest.ts`, a plain `fetch` with no signal or
   bound. Before `dd4e201` each tick started a fresh read, so a hung fetch
   healed. A stalled connection (a phone over Tailnet after sleep) leaves
   stale or no cards and no cue until a stream answer or a new publication.
2. **Test support grew** against the cited North Star topic.
   `Distribution/tests/support/repositoryHistoryReads.mjs` (lines 140–151)
   gained `profilePathsWithin` and `storyProfilePaths` because
   `PublishedStoryHistory` (`dashboard/server/publishedStoryHistory.ts:22-30`
   with `dashboard/server/publishedProfileHistory.ts:6-22`) publishes three
   overlapping members: `matchingProfilePaths`, `profilePathsWithin` and
   `storyProfilePaths`. The only production caller is
   `storyPublishedEvidence.ts:37` (`storyProfilePaths`), which deduplicates
   agents itself. Other callers are tests: `published-profile-history.spec.ts`
   (`profilePathsWithin`), `published-story-history-semantics.spec.ts:202` and
   `repository-history-reads.test.mjs:172-180` (`matchingProfilePaths`).
3. **The shared-lookup registry has a test-only seam and depends on object
   identity.** `dashboard/server/sharedCompletionLookups.ts:81-94` is a
   module-level `WeakMap` keyed by the refresh object, with an optional
   `lookups` argument used only by `landed-ci-follow-up-shared-lookup.spec.ts`,
   which also monkey-patches `waitFor`. A refresh that is already registered
   silently ignores the injection, and a wrapped refresh silently stops
   sharing. `FollowUpRefresh` is `Pick<ProjectRefresh, "pinned" | "trunks">`
   (`completedCiFollowUps.ts:14`); `ProjectRefresh` already owns per-server
   shared readers (`pinned`, `trunks`).
4. **Redundant and weak shared-lookup assertions.** The second half of
   shared-lookup test 2 (the last departure aborts) repeats the
   `OutstandingReads` contract that `backend-tests/runtime/fake-gh-in-process.spec.ts`
   proves. Test 1's GET side asserts `expect.not.stringMatching(/^Changed/)`
   where a positive match on the retained explanation is stronger.

## Preserved promises and constraints

The reviewed story's promises stand: cards within the 30-second read limit;
the failure cue with confirmed cards kept; clearing by any accepted answer;
the candidate-free answer without verification; unchanged ledger bytes; and
exact landing selection. Also preserve:

- a slow cards GET spans ticks without duplicate reads, and the stale-result
  and stream-takeover rules of `ciFollowUpPage.tsx` hold;
- one in-flight completion lookup per refresh, Review repository, pin and
  identity set; each reader's own ledger; survival after one departure; and
  a fresh lookup after a failure.

Every file stays at 250 lines or fewer.

## Current decisions

- [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  and [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  put shared published reads in the mounted composition: the lookups belong
  to the server's one `ProjectRefresh`, reached through the typed
  `FollowUpRefresh`.
- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  tests inject a typed lookup through the refresh's constructor, and test
  support changes here only remove code.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  the cards read uses the existing `withinReadWait` with `readWaitLimitMs`
  (30 s, `dashboard/src/authenticatedReadRules.ts:91`) and reports a passed
  bound as a failed read, with no new timing rule.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  extend the existing mounted and backend specs. Use MakeMe where their
  entries select it, the existing fake polling clock, and default timeouts;
  never `test.slow()`.

## Decisive premises

| Premise | Observation |
| --- | --- |
| Slice 1's mounted proof discriminates the regression | At `637ce5d`, a scratch edit of the `recently-done-ci-follow-up-stream-mount.spec.ts` case "an opening card read that fails after a tick…" left the opening read unsettled and advanced one more `checkIntervalMs` (30 s after the read started), then expected the cue. `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- recently-done-ci-follow-up-stream-mount.spec.ts` failed only that case (`toBeVisible` on "Automatic CI follow-up evidence could not be read." did not succeed); 4 passed. Reverted. |
| The mounted spec has room for slice 1's case | The spec has 237 lines. Converting the existing opening-failure case to a never-settling read keeps it within 250, where an added case would not. |
| Only `storyProfilePaths` has a production caller | Grep at `637ce5d` across `dashboard`, `Distribution/tests` and `scripts`: production `storyPublishedEvidence.ts:37` only; the other members' callers are specs and the in-memory fake listed in finding 2. `publishedStoryAgents` deduplicates agent names, so duplicate paths do not change its answer. |
| The shared-lookup and history specs pass at the start | At `637ce5d`, `env -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- landed-ci-follow-up-shared-lookup.spec.ts published-profile-history.spec.ts published-story-history-semantics.spec.ts published-story-history.spec.ts` passed 16 of 16, and `bash scripts/test.sh Distribution/tests/support/repository-history-reads.test.mjs` exited 0. |

## Slices

### 1. A stalled cards read shows the cue and reads again

Type: Behavior
Status: done
Estimate: 10–15 active minutes

Behavior: Recently done, with a cards read still unanswered at
`readWaitLimitMs` → the read counts as failed, the failure cue shows beside
any confirmed cards, and the next polling tick starts a new read. Before the
bound, ticks for the same shown revision still share the pending read.

Approach: bound the page's read in `ciFollowUpPage.tsx` with `withinReadWait`
and settle it as a failure when the bound passes, even if the source ignores
the signal. Pass the bound's signal through `CiFollowUpReadSource.readCards`
to an optional `signal` on `localSettingRequest`, so the stalled fetch is
aborted. A late answer after the bound stays stale under the existing
sequence rule.

Proof: in `recently-done-ci-follow-up-stream-mount.spec.ts`, turn the case
"an opening card read that fails after a tick…" into a never-settling
opening read. One tick shares it with one call, the bound shows the cue, and
the next tick reads again and clears the cue. The case uses the fake polling
clock and default timeouts.
`npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR npm run --silent test:dashboard:frontend -- recently-done-ci-follow-up-stream-mount.spec.ts recently-done-ci-follow-up-publication.spec.ts unread-page-reads.spec.ts`

Delivered: that command with `npm run --silent typecheck:dashboard` added
passed 60 of 60 after the refactor pass. The converted case holds the retry
open, because the bound and that tick fall on the same instant. A dashboard
fetch signal parameter is `AbortSignal | null = null`, as
`exactOptionalPropertyTypes` rejects `undefined` in `RequestInit.signal`. No
test observes the real `fetch` abort; the typecheck covers its pass-through.

### 2. The mounted refresh owns its completion lookups

Type: Structure
Status: done
Estimate: 10–15 active minutes

Structure: make `CompletionLookups` a member of `ProjectRefresh`, accepted
through its constructor options, and add it to `FollowUpRefresh`.
`completedFollowUps` calls `refresh.completions.waitFor`. Delete the
`WeakMap` and `completionLookupsOf`. In the shared-lookup spec, build the
refresh with a typed lookups object that counts joins and delegates to a
held `CompletionLookups`, replacing the `waitFor` monkey-patch. Drop test 2's
last-departure half (finding 4), keeping its survival assertion, and match
the GET's retained explanation positively in test 1. This directly owns
retrospective findings 3 and 4.

Proof: `npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && env -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- landed-ci-follow-up-shared-lookup.spec.ts authenticated-read-revision-stream-ci-follow-ups.spec.ts landed-ci-follow-up-project-cards.spec.ts`

Delivered: that command, adding `landed-ci-follow-up-checkout-gone.spec.ts`
and `project-refresh-close.spec.ts`, passed 13 of 13. `ProjectRefresh` takes
`completions` as a `Pick<CompletionLookups, "waitFor">`, so a typed counting
object goes in without a cast. The refactor pass was skipped: the diff stays in
the named owners, the subject spec and one `FollowUpRefresh` fake, with no
candidate found.

### 3. One public profile-path member

Type: Structure
Status: done
Estimate: 10–15 active minutes

Structure: `PublishedStoryHistory` exposes `storyProfilePaths` as its only
profile-path member, choosing internally between the pin's bulk read and the
head's `-G` query. `matchingProfilePaths` and `profilePathsWithin` become
private to `publishedProfileHistory.ts`. Specs reach both paths through
`publishedStoryHistory` built with and without a pin.
`repositoryHistoryReads.mjs` keeps one `storyProfilePaths`, and its parity
test compares that member. This directly owns retrospective finding 2.

Proof: `npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && env -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- published-profile-history.spec.ts published-story-history-semantics.spec.ts published-story-history.spec.ts && bash scripts/test.sh Distribution/tests/support/repository-history-reads.test.mjs`

Delivered: that command, adding `ci-comparison-published-endpoints.spec.ts`
and `ci-comparison-history-integration.spec.ts` for the production caller,
passed 18 of 18 after the refactor pass. The pin moved into
`ProfileHistorySources`, typed `string | undefined` under
`exactOptionalPropertyTypes`. A hosted `dashboard-frontend` failure on slice 1
(`system-settings-page-sources.spec.ts` expected exact request settings) was
repaired by sending a signal only when one is given.

## Local verification

Use an awake Mac on AC for long local gates under `caffeinate -s -i` as
required by [AGENTS.md](../../../AGENTS.md). Run each slice's proof and
follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for every failure. No broader local suite is planned: each slice changes
only the owners and specs named here, and hosted CI runs the rest.

## Readiness review

Refinement was not needed. The Behavior slice owns the only user-visible
regression and its discriminating mounted proof. The two Structure slices
each directly own one retrospective finding on separate files and need no
ordering between them. This review found no slice-specific concern.

## Execution complete

Product advice: no change. A stalled cards read now heals at the existing
read limit, and both seams are gone. Timing headroom below the 30-second
limit stays the developer's product decision, as the plan excludes it.
