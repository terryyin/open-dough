# Declare Intent source and story-change histories through MakeMe

**Identity:** SEED-353#declare-intent-review-repository-state
**Source:** [Declare Intent source and story-change histories through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-intent-review-repository-state)

## Goal and scope

Make the repository state behind Intent's pinned source and selected-story
file changes readable at the point of arrangement. The seed owns the three
key examples and scope. Move starting state into the shared MakeMe
description. Preserve the independent reads of exact source, selected paths,
comparison identity, diffs, and follow-up input. Keep the operation and its
ordering explicit when a case proves that operation. Intent CI evidence,
Review-specific states, readiness and Recently done each have a mapped sibling.

## Architecture and current decisions

- PFE found `RepositoryBuilder`, `repository-history.mjs` and
  `startOrigin` already own named revisions, authored facts, ordered parents,
  reusable preparation and private worktrees. The published materializer
  consumes `branches`; the start origin's installed clone currently does
  not. Use the existing description in both. Assign declared refs while the
  corresponding objects are reachable in each materialization path. Keep
  the existing default trunk, fetched and worktree semantics for other
  descriptions. Use the existing `takeRevision`, `intentTrunkRevision`
  and `intentTrunkCompletionOntoTip` for their domain facts.
- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
  Use the existing repository and installation owners. Remove setup from
  the affected journeys and retire replaced helpers with their last callers.
  Use the production typed entry when unrelated server setup is exposed.
  Add no setup wrapper. The builder itself needs no new public fact.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows).
  Authenticated read and harness proofs stay on Node Vitest. Retain the
  browser observations at Intent and Review page objects with retrying checks.
- [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  informs the pin and cold/warm proof. Keep the Git observation and the
  independently counted refresh operations at the real read boundary.
- [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  maps fixtures to repository facts. [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  keeps local workspaces distinct from published trees. [ADR 0010, Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
  requires the before/after comparison here. Assess readable construction and
  setup cost alongside unchanged observation and isolation. Claim a speed
  improvement only with comparable measurements.

## Decisive premises

Observed in the preparation worktree at `0fde63aa7` on 2 December 2026.
The following focused commands used Node 24.21.0 on AC power with
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES`,
the appropriate proof-record variable and `caffeinate -s -i`.

| Consumer | Observation and result |
| --- | --- |
| Authenticated Intent pin and source in slice 1 | `npm run --silent test:dashboard:backend -- intent/authenticated-read-intent-candidates.spec.ts intent/authenticated-read-intent-file-at.spec.ts intent/authenticated-read-intent-locations-problems.spec.ts intent/authenticated-read-project-browse.spec.ts intent/published-story-history-semantics.spec.ts --workers=2`. 29 of 29 passed strictly in 17.0 s. The older file-at pin returned exact text in one cold fetch and no further warm fetch. The maintained suite also observed excluded pins, corruption and recovery, and concurrent tree reads. |
| Named fork heads at the installed start origin in slice 2 | Temporary start-origin materialization of two diverging named heads and an earlier `main`: the shared prefix published named refs after building its suffix, and the private path installed local refs before the bare clone packed their objects. The five-file backend command in slice 2 passed 10 of 10 strictly, including both scratch variants. Git read both fork blobs, the declared parents, the origin's `main` and the checkout's matching HEAD and tracking ref. The private assertion used the first revision from its own materialization after an initial comparison to the separate shared prefix showed that their SHAs differ. Scratch was reverted. |
| Taken Intent compare and rename semantics in slice 3 | Scratch declared the locations, claim, changes and additions as named commits. The start origin published its declared main and story heads. `npm run --silent test:e2e -- intent/intent-story-changes.spec.ts intent/intent-story-changes-moves.spec.ts --workers=2` passed all 5 strictly in 21.6 s. The baseline and head assertions, destination and deletion rows, tree order and Review selection ran unchanged. Scratch was reverted. |
| Done comparison and follow-up in slices 4 and 5 | `npm run --silent test:e2e -- intent/intent-story-changes.spec.ts intent/intent-story-changes-moves.spec.ts intent/intent-story-completed.spec.ts intent/intent-story-result-inventory.spec.ts intent/intent-story-follow-up.spec.ts intent/intent-taken-branch-contributions.spec.ts intent/intent-done-branch-contributions.spec.ts --workers=2` passed all 11 strictly in 42.8 s. The Done cases reached the named completion and source reads including absent locations and the real follow-up handoff. The comparison's declared history and test entry already exist. |

The Done source, refresh and Taken-to-Done variants also passed all 4
strictly in 24.6 s with the same profile and
`npm run --silent test:e2e -- intent/intent-story-completed-source.spec.ts intent/intent-done-project-refresh.spec.ts intent/intent-story-becomes-done.spec.ts --workers=2`.

The timing figures describe the recorded runs. The selections and system load
differ, so they support no before/after speed claim.

## Ordered slices

Budget for each slice is 15 active minutes, excluding commands.

Execution continues in Story Branch Mode on
`origin/codex/declare-intent-source-and-story-change-histories`, starting from
the accepted Take `bd24b20162f176bf1451e596289cd36432aefba9`. GitHub Actions
`ci.yml` observes the execution branch through the coordinator's Codex stream.

### 1. Published Intent reads name their starting revisions

Type: Behavior
Status: done

Behavior: declared older and newer trees with distinct settings and exact
text → authenticated Intent reads the intended pin, distinguishes excluded
or missing inputs, and preserves the independent cold, warm and shared-read
observations.

- Use named revisions, exact bytes and existing publication facts for
  setup-only operations in the source-pin specs above. The first four
  build real histories and the reader consumes those trees. Retain the
  explicit private object fault, restoration, transport hold and ref move
  where the reader's behavior depends on the mutation or ordering.
- Keep independent `ls-tree`, proof of pin exclusion and the request
  count expectations. Audit sibling Intent source and affected frontend
  readers through the changed setup imports. Keep in-process collaborators
  limited to the controlled provider, repository and transport the read needs.

Proof: the 29-case backend command above plus any additional paths reached
through changed source fixture consumers. Capture a comparable exact file-at
case and setup reading for ADR 0010.

Execution proof: authored lint and all 29 focused backend cases passed. The
matched file-at suite passed 5 of 5 before and after with two workers. The
older pin returned its exact text with one cold fetch, no additional warm
fetch and no GitHub calls in both runs. The published origin now uses one
source of bytes. The exclusion cases declare a private descendant, and
Project Browse describes its two trees directly. The single matched run per
version supports the readability comparison. Timing remains inconclusive.

### 2. Installed start origins honor declared branch heads

Type: Structure
Status: done

Structure: consume the existing branch facts in start-origin materialization
for slice 3. Use `startOriginInitialization.ts` for a copied prepared prefix
and `startOriginPreparation.ts` for a privately prepared history. Keep root
and later revisions in their current lifetime, and keep copies private.
Place the private branch refs while all named objects are reachable before
packing the prepared bare origin. Apply the shared suffix's declared refs
before exposing its private origin. Keep `main` tracking the declared trunk
subject to the existing explicit unfetched-trunk fixture. Reuse the canonical
ref semantics from `repository-history.mjs`. Do not change the public builder
or route real publication through the setup path. Keep the currently
248-line preparation module within the ceiling by removing obsolete
mechanics or putting ref placement with the existing fixture's materialization
responsibility.

Proof: extend the existing backend start-origin proof to observe bare refs,
ordered parents, private-only objects, earlier trunk checkout and tracking
and default behavior. Run
`npm run --silent test:dashboard:backend -- launches/start-origin-declared-parent.spec.ts launches/start-origin-isolation.spec.ts launches/start-origin-private.spec.ts launches/start-origin-default.spec.ts launches/start-origin-concurrent-copies.spec.ts --workers=2`
and the demand proof if the preparation path is implicated. Run dashboard
typecheck because both Playwright and Vitest consume the typed fixture.

Execution proof: all 13 focused backend cases, including demand, and all 9
Distribution repository fixture cases passed. Dashboard typecheck passed. The
shared and private cases independently read bare refs and fork blobs, ordered
merge parents, local and tracking trunk refs, and the workspace-only commit.
Moving common preparation outside the concurrent-copy case and shrinking the
source-marker fixture kept both isolation cases within the default timeout.
The declared-parent spec passed all 5 cases after the refactor separated the
shared and private paths. Dashboard typecheck passed again.

### 3. Taken story changes come from a declared claim and branch

Type: Behavior
Status: done

Behavior: an installed origin starts with the authored claim and story
branch head, including the case's exact changes and rename pairs → Intent's
selected Taken story shows the same scope, baseline, head, diff and
navigation.

- Replace the setup script in `selectTakenStoryInIntent` and its
  `intentStoryWorktree` editing path with named repository facts and a
  declared start origin. Keep raw tree checks where they independently
  verify which comparison the UI displays. Retain the existing page-object
  owners for each open or selection. Do not generalize this fixture for
  ordinary worktree actions in other stories.

Proof: both Taken browser specs in the scratch command above, plus
`intent-taken-branch-contributions.spec.ts` where the changed starting
origin reaches it. Compare arrangement and browser results for the
representative cross-location rename case at a matched selection.

Execution proof: all 5 matched Chromium cases passed before and after with
the same two-worker selection. The cross-location rename retained one row at
its destination and the same added diff line. The older setup prepared the
claim, worktree, changes and push at runtime. The new description names the
authored revisions, file bytes and published refs together. The header test
still reads comparison endpoints directly from bare Git. The contribution
case uses its own history and refresh action. Dashboard typecheck passed.

### 4. Done story files read the declared completion and current trunk

Type: Behavior
Status: done

Behavior: declared locations, completion, and later trunk with distinct
tree facts → Done Intent shows the same comparison and selected source.
Unconfigured locations still allow unchanged-source and changed-diff
inventory reads.

- Move pre-observation construction from `intentCompletedStory` into
  the existing completion builder and named origin revisions. Express
  the no-locations and later-trunk variants by facts. Keep cases that
  create shallow history, mutate after selection or move the public
  pointer while observed as explicit actions. Do not change how
  `publishCommittedOrigin` routes the observed repository.

Proof: `intent-story-completed`, `intent-story-completed-source`,
`intent-story-result-inventory`, `intent-done-project-refresh` when its
imported setup changes, `intent-story-becomes-done` where a starting
condition changes, and affected Done story readers traced from
`selectCompletedStoryInIntent`. Keep both comparison and source revision
assertions.

Execution proof: all 8 focused Chromium cases passed, including both callers
of the reduced selector in the follow-up spec. A separate run passed all 4
cases using the completion builder without a locations prefix. The source
reader requested the completion revision while the later trunk held different
bytes. The no-locations case read the unchanged guide and the changed diff.
The shallow boundary and the live ref advance remained explicit actions.
Dashboard typecheck passed.

### 5. Intent follow-up targets still refer to the displayed result

Type: Behavior
Status: done

Behavior: a declared changed file or completed comparison → the same
reviewed line or comparison/file target is handed to the actual
follow-up launch. Keep the new publication or session step wherever
it is the trigger.

Proof: the existing `intent-story-follow-up` E2E cases verify the first
input and the selected revision, range and file independently. Check
remaining setup-only call sites and remove replaced Intent source and
comparison helpers when their last caller is gone. Sibling CI and session
callers retain their own fixture purposes. Record the story's ADR 0010
comparison as part of proof.

Execution proof: both Chromium cases passed on their first attempt, with
authored lint and dashboard typecheck green. The old-line launch retained its
path, side and line 85. The whole-comparison and selected-file launches
carried the exact baseline and completion tree read independently. The two
histories now name their changes before launch. The matched file-at and Taken
runs support the improvement in arrangement readability with equivalent
observations. Timing remains inconclusive. The delivery review found the
single changed spec cohesive with its existing page and Git boundaries.

## Execution complete

Product advice: Continue with the mapped Intent CI, Review, readiness and
Recently done stories. The delivered work makes source and comparison fixtures
readable and keeps their independent assertions. The sibling stories address
distinct repository histories and observations.

## Concern review

Slice plan refinement placed the shared harness change immediately before its
Taken browser consumer so each has a bounded proof loop. Published pin reads,
Done overlays and handoff inputs have independent consumers and checks. Each
slice works from the same named revision facts with the same Git distinctions.
No slice-specific concern remains after the shared and private origin replay.

## Local verification

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Select MakeMe and, for E2E, page objects with the installed test-entry selector
before authoring. Keep default timeouts and never use `test.slow()`.
Run long local gates from a fully awake macOS machine on AC power under
`caffeinate -s -i`. Keep focused backend and frontend proofs on Vitest and
browser journeys on Playwright. Put
`npm run --silent lint -- --authored &&` before a delegated focused proof
runner. Use the consumer trace before changing a shared contract and give its
observers a proof disposition. Record a matched before/after representative
fixture reading and independent result under ADR 0010.
