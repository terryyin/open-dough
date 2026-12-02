# Declare completed Review repository histories through MakeMe

**Identity:** SEED-353#declare-completed-review-repository-histories
**Source:** [Declare completed Review repository histories through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-completed-review-repository-histories)

## Goal and scope

Make the history behind a completed Review answer readable from the declared
story commits, incoming trunk, ordered merge parents, retained or published
comparison source and session links. Cover owning-merge attribution, retained
and published Done comparisons, story-branch and one-shot landed Review, and
completion-session Review. Preserve the current answers, failure and recovery
cases, and independent assertions. The source defines the three key examples
and the scope limits.

Audit by scenario purpose and trace shared consumers across backend, E2E,
affected frontend and test support. Direct Git calls and `randomUUID` are a
starting inventory. Many Git calls in the landing capture and retained landing
specs are assertions on the accepted parents, trees and workspace, and remain
observations. Active Review owns open and Taken Review and the active
`published-session-*` cases. This plan owns a published-session case only
when it reviews a completed story's session. Intent CI, Board readiness and
Recently done keep their own delivery and proof. Reverify their callers if a
shared fixture change reaches them.

## Current decisions

- Reuse [RepositoryBuilder](../../../Distribution/tests/support/repositoryTestData.mjs)
  and the [repository materializer](../../../Distribution/tests/support/repository-fixture.mjs)
  for named revisions, files, removals, authors and ordered parents. A merge
  revision states its parents and the resolved files it differs by from its
  first parent; the builder does not invent resolutions. Keep private mutable
  copies and on-demand prepared origins. Return named revisions instead of
  `rev-parse` setup.
- [completedForeignMergeHistory](../../../dashboard/test-support/support/completedForeignMergeHistory.ts)
  and [keptPublishedStory](../../../dashboard/test-support/support/keptPublishedStory.ts)
  already declare their histories; keep them, and move only remaining
  procedural steps of their callers. Audit
  [completedStoryVisibleActions](../../../dashboard/test-support/support/completedStoryVisibleActions.ts),
  [storyBranchLandedReview](../../../dashboard/test-support/support/storyBranchLandedReview.ts),
  [admittedSessionCompletion](../../../dashboard/test-support/support/admittedSessionCompletion.ts)
  and [adHocCompletedStory](../../../dashboard/test-support/support/adHocCompletedStory.ts)
  per call site. Move declarable history into the description and leave
  actions under proof at the case. Retire a setup-only operation with its last
  caller; add no new wrapper to `dashboard/test-support/`.
- Keep a merge, push, capture, retirement or recovery that the dashboard or
  CLI observes after it opens as an action. Keep `git merge-tree` output that
  a merge decomposition consumes as an observation of the declared parents.
  Keep explicitly absent, foreign, malformed or conflicting UUIDs.
- [North Star: Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  keeps setup declarative and effects observable through existing entry
  points. [North Star: Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  keeps the shared fetch, last-sync and offline cases on the shared published
  boundary. [North Star: Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  keeps Node Vitest and browser proof in their current tiers. Where affected
  browser cases act through retrying UI observations, preserve
  [North Star: Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows).
- [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
  maps repository and session facts directly into test input. [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
  keeps published completions separate from retained local comparisons and
  workspaces. [ADR 0010, Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md#decision)
  supplies the comparison against the pre-change cases. After each family,
  compare representative setup and its independent result at matching
  selection. Check whether the attributed history takes fewer steps to
  reconstruct, where complexity moved, and whether isolation and proof stayed
  intact. Make a speed claim only with comparable measurements.

## Decisive premises

These observations establish the current proof routes and results in this
preparation checkout at `34fc7e96d` with lockfile-installed runners on Node
24.21.0, load average about 6. They do not establish that a future fixture
change works. Run changed consumers and their still-independent observations
during execution.

- **Backend completed Review routes (slices 1, 2 and 5).** The command below
  passed 59 cases across 15 specs in 27.1 s. It reached the owning-merge
  decomposition with both story sides, merge edits and gaps, contribution and
  attribution, the Done comparison with retained and published sources, agent
  recovery, file reuse, last sync, shared fetch, kept commits, and ad-hoc
  manual landing, branch entry and session comparisons.

  ```sh
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:backend -- review/story-review-completed-merge-side.spec.ts review/story-review-completed-merge-edits.spec.ts review/story-review-completed-merge-gaps.spec.ts review/story-review-completed-attribution.spec.ts review/story-review-completed-contribution.spec.ts review/story-review-completed.spec.ts review/story-review-completed-agent-recovery.spec.ts review/story-review-completed-file-reuse.spec.ts review/story-review-completed-last-sync.spec.ts review/story-review-completed-shared-fetch.spec.ts review/kept-commits-release.spec.ts review/done-kept-session-commits.spec.ts review/ad-hoc-manual-landing.spec.ts review/ad-hoc-session-branch-entry.spec.ts review/ad-hoc-session-comparisons.spec.ts --workers=2
  ```

- **Browser completed and landed Review (slices 1, 3 and 4).** The Chromium
  proof record reported 9 selected cases, all passed, in 35 s. It reached
  completed Review, completed merge edits, story-branch landed Review,
  retained landing, story-branch landing capture and one-shot landing capture
  through retirement and GC.

  ```sh
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=<job-tmp>/e2e.json caffeinate -s -i npm run --silent test:e2e -- review/story-review-completed.spec.ts review/story-review-completed-merge-edits.spec.ts review/story-review-story-branch-landed.spec.ts review/story-branch-retained-landing.spec.ts review/story-branch-landing-capture.spec.ts review/one-shot-landing-capture.spec.ts --workers=2
  ```

- **Declared merges (slices 1–4).** `node --test Distribution/tests/support/repository-fixture.test.mjs Distribution/tests/support/repository-history-reads.test.mjs`
  passed 11 checks in 2.5 s at the same revision. Independent Git reads
  confirmed declared ordered parents, merge revisions, authors and ancestry
  in materialized copies. `completedForeignMergeHistory` already serves the
  passing attribution cases from such a declaration.

## Ordered slices

### 1. Completed review attributes declared merge content

Type: Behavior
Status: done
Estimate: 15 active minutes

Declare base, story commits, incoming trunk, the owning merge with its ordered
parents and resolved files, and any later foreign change. Replace the
procedural `init`, `checkout`, `mv`, `merge` and `rm` setup that builds those
facts. Compute the automatic merge tree from the declared parents where the
case consumes it. Review keeps reporting the same contribution, conflict
edit, mixed conflict or gap over the existing selected range.

Proof: Backend [merge side](../../../dashboard/backend-tests/review/story-review-completed-merge-side.spec.ts),
merge edits, merge gaps, attribution and contribution, and E2E
[completed merge edits](../../../e2e/review/story-review-completed-merge-edits.spec.ts).
Key example 1 is the merge-side and attribution reading. Keep the known and
unknown story-side variants and the unreadable-object gap discriminating.

Learning: only the merge-side spec still built history procedurally; it now
declares five revisions, including the merge with ordered parents and resolved
files. Merge edits, gaps, attribution, contribution and the E2E spec already
declared theirs through `completedOwnMergeHistory`,
`completedForeignMergeHistory` and `completedStoryHistory`. Their remaining
Git calls read declared revisions. Backend 20/20 and E2E 1/1 passed. ADR 0010:
about 21 procedural steps became one declaration plus two observations of the
declared parents; the resolution is now stated rather than replayed.

### 2. Backend Done review selects declared retained and published sources

Type: Behavior
Status: done
Estimate: 15 active minutes

Declare the published completion, retained capture, missing checkout and
later trunk advance in the backend Done Review cases. Move declarable history
out of `completedStoryVisibleActions` and leave the competing completion,
recovery, fetch and offline steps at the case. Keep local dirty state and
status checks that show Done leaves the checkout as it was.

Proof: Backend [completed review](../../../dashboard/backend-tests/review/story-review-completed.spec.ts),
agent recovery, file reuse, last sync, shared fetch and
[Done kept session commits](../../../dashboard/backend-tests/review/done-kept-session-commits.spec.ts).
Key example 2's backend reading. Trace `completedStoryVisibleActions`
callers, including active follow-up E2E, and run each reached caller.

Learning: the tracked-trunk case now declares the later trunk as a
`fetched: false` revision, which `buildRepository` applies before workspaces
and local state. The start-origin path shares the same rule
(`lastFetchedRevision`, `keepCheckoutAt`). `trunkAdvancedPastCheckout` and the
dead `admissionRepository` are retired, and snapshots refuse unfetched
revisions. The later-developer case reads the declared landing revision
instead of `rev-parse`. Agent recovery, file reuse, last sync, shared fetch
and Done kept session commits already declared their history; the
post-open trunk advance and competing claims stay as actions. The full backend
suite (2299), seven E2E consumers and 15 fixture node tests passed. ADR 0010:
four procedural Git steps in a helper became one declared revision.

### 3. Browser landed review reads the declared story branch

Type: Behavior
Status: done
Estimate: 15 active minutes

Declare the trunk tip, story tip and reviewed tip in the story-branch landed
and retained landing journeys, through `storyBranchLandedReview` where it
remains their shared description. Keep the landing, capture and recovery
actions and the accepted-parent, tree and workspace assertions.

Proof: E2E [story-branch landed review](../../../e2e/review/story-review-story-branch-landed.spec.ts),
[retained landing](../../../e2e/review/story-branch-retained-landing.spec.ts),
completed Review and the `story-branch-landing-*` capture, context, later
publication and recovery journeys that consume changed setup. Key example 2's
browser reading.

Learning: `claimedLaunchWithStoryCommit` already declared the retained landing
and `story-branch-landing-*` tips. One procedural merge remained in
`storyBranchLandedReview`: publish trunk, fetch, merge the raw SHA and check
`^2`. It is now the declared `mergingTrunkWork` step. The dashboard claim,
backlog completion and trunk integration stay as actions. Twelve E2E cases,
including recorded landing, passed. ADR 0010: four operations became one
declared chain.

### 4. Browser one-shot landing review reads its declared start

Type: Behavior
Status: done
Estimate: 15 active minutes

Declare the starting trunk and one-shot work that the landing capture and
recovery journeys review. Audit `admittedSessionCompletion` per caller. Keep
the real landing, capture CLI, retirement and GC as actions under proof.

Proof: E2E [one-shot landing capture](../../../e2e/review/one-shot-landing-capture.spec.ts),
one-shot landing recovery and capture CLI. Trace `admittedSessionCompletion`
callers into Recently done session journeys and run reached ones.

Learning: capture and capture CLI now compare against the declared `base`
and check that the launch recorded it. Recovery declares its later trunk
through `fastForwardingToTrunkWork`; a trunk step needs `origin` on the
checkout. `admittedSessionCompletion` holds only launch, landing and wrap-up
actions, so it stays. The shared-checkout mismatch case reads the declared
`base` instead of `rev-parse`. Five E2E and five backend cases passed.
ADR 0010: four recovery steps became one declared step.

### 5. Completion session review relates references by construction

Type: Behavior
Status: done
Estimate: 15 active minutes

Relate session, launch and review references in ad-hoc and kept completion
cases through the fixture. Declare the session branch and its delivered
commits. Keep manual merge, fast-forward and squash landings the dashboard
observes after the session, and explicitly foreign or absent IDs.

Proof: Backend [ad-hoc manual landing](../../../dashboard/backend-tests/review/ad-hoc-manual-landing.spec.ts),
manual landing precedence and observation, prepared landing Done, ad-hoc
session branch entry, handoff, comparisons and quiet Done receipts, and
[kept commits release](../../../dashboard/backend-tests/review/kept-commits-release.spec.ts).
Key example 3. Trace `adHocCompletedStory` callers.

Learning: a kept landing now takes its reference from the record's own
reporting, not from a random UUID. `adHocCompletedStory` publishes its trunk
file, reads the claim from `publishTake` and declares the story commit; its
fetch and merge were no-ops. The comparisons case declares its delivered
rename as one step. The manual landings and fixed or foreign IDs remain.
`performCheckoutWork` needs `fixture` on its checkout. 34 backend and 2 E2E
cases passed. ADR 0010: 13 operations became declared steps and a link that
the builder makes itself.

## CI repairs

- Run 46887394831 (`f4e62016f`, after slice 3): the frontend case "a pace
  begins only once the read that a followed attempt's change asks for is
  answered" flaked. Each retried `expect.poll` or `expect.element` check
  advances fake timers by its interval, so the clock passed the fallback
  read. A forced one-frame delay reproduced it. The repair waits on signals
  while the clock stands still, and 10 repeats passed. Other specs that set
  fake time just before a deadline and then poll could share this hazard.

## Proof ownership and sizing

Each slice owns one family's observed Review answer and its ADR 0010
comparison. The five slices fit the plan limit. Slices 3 and 4 separate
story-branch from one-shot landings, whose setup and helpers differ. If a
family's residue exceeds 15 active minutes, stop and reassess under the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and slice sizing, rather than widening a slice.

## Local verification

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and the [executable proof and consumer trace](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md).
Use the installed MakeMe and, for browser tests, page-objects selectors before
editing tests. Keep the default timeout and never use `test.slow()`. Read the
selected specs' setup and assertions before changing them. Check the actual
effect across the repo and give each reached consumer a proof disposition.
Re-run the affected backend or E2E cases with their normal runner. Run the
Distribution repository fixture and history tests when materialization
changes because both installed and dashboard test consumers use those facts.
A delegated focused proof starts with `npm run --silent lint -- --authored &&`.
Run long local gates on a fully awake macOS machine on AC power under
`caffeinate -s -i`.

## Plan concerns

Slice-plan refinement was not needed: the provisional three-slice mapping was
revised during construction, separating story-branch from one-shot landed
Review and moving session references into their own family. Each slice has an
independently observed result over shared repository facts. The review found
no remaining slice-specific concern.

## Execution complete

Product advice: no change to the story's direction. All three key examples
now read from declared history; no correction is needed. Separately,
consider auditing the 19 frontend specs that combine fake timers with
`expect.poll` or `expect.element`. Each retried check advances the fake
clock, which caused this execution's CI flake. Whether a given spec sets its
clock just before a deadline is unverified. Process review is deferred into
wrap-up behind the Intent Coverage check, because the work rewrote existing
assertions.
