# Declare active Review repository histories through MakeMe

**Identity:** SEED-353#declare-active-review-repository-histories
**Source:** [Declare active Review repository histories through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-active-review-repository-histories)

## Goal and scope

Make the starting Git state of active Review tests readable and changeable
from their declared facts. Keep the product results and their independent
proof through the migrations below. Audit direct and indirect arrangement in
backend, E2E and any mounted frontend readers. Group shared setup by what
its consumers observe. The Done opens in `story-review-shared-board-trunk`
and both Done journeys in `story-review-follow-up` belong to completed Review.
Other sibling scopes remain as recorded in the seed.

## Current decisions

- Reuse [the repository builder](../../../Distribution/tests/support/repositoryTestData.mjs),
  [the materializer](../../../Distribution/tests/support/repository-fixture.mjs),
  [local state](../../../Distribution/tests/support/repository-local-state.mjs),
  [Take facts](../../../Distribution/tests/support/queued-repository.mjs) and
  the launch, landing and session record builders reached from
  [MakeMe](../../../Distribution/tests/support/makeMe.mjs). The current
  Trunk and Taken branch fixtures already declare interleaved authors and
  merge parents. Move remaining preconditions to the same model and keep
  actual changes visible where a test observes their effect. Reuse named
  materialized revisions when supplying a record that requires commit IDs.
- [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
  calls for direct domain mapping. The same graph and workspace facts
  explain the cases across runners. [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
  puts published comparisons on origin and launch/worktree state on the
  machine. Preserve unreachable, locally readable and published as distinct
  states for admission and file reads.
- North Star [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  governs the request-count, branch confirmation and pinned-read assertions.
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  keeps data building in MakeMe and retires setup-only wrappers with their
  last caller. Keep the actual mounted boundary where it proves a shared
  coordinator. [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  fixes the test boundary. [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  governs browser actions and retrying observations, including delayed
  Review answers in the selection journey.
- Keep the prepared-prefix and private fixture-copy behavior. Avoid a new
  history representation or harness. The current builder supports the
  observed graph without expanding its API. Reassess any later proposal to
  edit the 269-line `repositoryTestData.mjs` under the file-size rule before
  implementation. For `publishedSessionCase.ts` (250 lines), remove the
  superseded checkout setup as its consumers move. If the replacement needs
  more space, keep record/range facts with the data builder and leave only
  the read entry and its assertions with the consuming backend cases.
- Under [ADR 0010, Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md),
  compare the first-publication browser case and the unwatched-branch backend
  case before and after. A reader should find the initial published pin,
  unpublished or unwatched work and the first observed transition from the
  case inputs, with fewer setup-only Git steps to trace. Carry the same
  assertions and check private-copy isolation if materialization changes.
  Compare the cost of any added builder logic to the setup removed. Runtime
  is evidence only if measured under the same profile.

## Execution context

- Story Branch Mode in `.worktrees/declare-active-review-repository-histories-throu`
  within the Open Dough integration checkout. The branch is
  `codex/declare-active-review-repository-histories-throu` and the integration
  target is `origin/main`.
- Established publisher `dashboard-territory.local-open-dough`, assigned agent
  `Aino-chan`, starting revision `18efe107fe175a2c596240fd9548de125a064961`.
  The accepted claim and initial branch base are
  `983927cb92935113865844aedaf7225a5a42cff0`.
- GitHub Actions `ci.yml` on the story branch, coordinator
  `codex-9f356252-76e8-4b6a-a25c-452e15c80096`, mailbox
  `/tmp/dough-ci-501/watch-dABvTW`, PID `28349`, Codex cell `g33:8` and
  command session `62754`.
- Slice 1 accepted on the story branch at
  `dcb9bfda588df9f3b075f64d699e3e9424c0b3a0`.
- Slice 2 accepted on the story branch at
  `fec82445707236bf943c3ebb875f8be4ac5669f4`.
- Slice 3 accepted on the story branch at
  `c506477b2480566c2dae02721e78f551e8e4281d`.
- Slice 4 accepted on the story branch at
  `10bf043ba26c2e882ed5042da13f76db6ce254f3`.
- Slice 5 accepted on the story branch at
  `272466204bd039748224520ef8e70909f6a48bda`.
- Slice 6 accepted on the story branch at
  `de28c3c1fce91946c061d2a53376a21d7f4f1cbd`.
- Slice 7 accepted on the story branch at
  `104ef87e6bb92f0099d3324d63b94c0b42b0f1c1`.
- CI repair `79395d04906cf9cf7b0baa4ab864ab4b5ec1491c` removed two earlier
  runtime guards after slice 5 made named revisions part of the reader's
  type. Run `46890264153` reported the obsolete guards in full lint.
  Full lint and all seven admission cases passed after the repair. The
  interrupted slice 7 changes were restored with the same working paths.
  The repair push run `46891880395` superseded the old run, whose final
  inventory listed only the repaired lint failure. Slice 7's push run
  `46892988184` superseded the repair run with no additional failure listed.
- Slice 3's CI run `46886835797` was superseded when slice 4's push run
  `46889080534` entered the same workflow concurrency group. Slice 5's push
  run `46890264153` then superseded `46889080534`. The cancelled runs supply
  no test result.

## Slices

### 1. A Trunk review reveals its first change after publication

Type: Behavior
Status: done

Behavior: A published Trunk claim and worktree-only first commit are fixture
facts. Opening Review shows an empty published comparison. The test pushes
the first commit and refreshes, then independently reads its file and diff.
Reuse the declared Take and worktree suffix. The terminal start creates the
precondition here. Keep the push and the resulting refresh in the journey.

Proof: E2E `story-review-trunk-worktree`. Inspect the checkout and origin
before the push where needed to validate fixture placement. The existing
`story-review-trunk-own-{changes,flagged,older-git}` cases use an already
declared interleaved history. Preserve its own/foreign/rewritten lines and
old-Git notice if a shared fact or owner changes. The push in
`story-review-trunk-own-changes` advances an already observed comparison.

Accepted proof checks the real origin and worktree refs before the browser
opens Review. The empty comparison, first push, refresh and exact added
line remain visible in `story-review-trunk-worktree`. The installed Story
Branch start consumers also passed their focused browser and backend cases.

ADR 0010 comparison. The case previously ran a terminal start and wrote,
staged and committed its first change during setup. The fixture now names
the published Take and unpublished first slice together, including their
author and worktree branch. The test body's only Git write is the observed
push. The comparison used the existing builder and materializer.

### 2. An open story compares its declared file tree

Type: Behavior
Status: done

Behavior: Before opening Review a published pair declares the base, candidate,
renames and exact bytes. The opened tree and selected diff show those facts.
Move the tree-only unstaged setup into the intended candidate bytes while
preserving the collapse tests' declared variant. For fixtures that use
`keepPublishedStoryReview` only to arrange a pair, describe the published
commits and build the launch landing from named revisions. Keep actual
publication where its result is the subject of the case.

Proof: E2E `story-review-{tree,tree-collapse,file-moves,line-counts}` and
`intent-diff-context-expansion`. Check path, exact changed lines, rename
direction, counts, collapse and keyboard navigation at the existing
assertions. Trace `storyLaunchRecord` and `sidePanelReplacement` including
the selection cases below before removing a shared path.

Six Chromium cases passed on the declared comparisons, and eight arrival-race
and side-panel consumer cases passed. The line-count baseline and candidate
have the same Git tree IDs as the previous fixture, including the binary
blobs, rename and executable-only change. The tree fixture supplies its second
TSX line explicitly and shares the one-line default with collapse and moves.
Arrival-race and side-panel replacement still use the Git publication helper.

### 3. Selecting another story shows its own comparison

Type: Behavior
Status: done

Behavior: Cards and their terminals open over declared claim, branch and
file history. Selecting a different card during an in-flight comparison
keeps its own first or chosen file. Use the same declared published-pair
approach for both stories in the arrival-race fixture, with ordered pairs
and both launch records visible. Arrange the Taken card's Intent locations,
claim and files using named revisions and a declared workspace.

Proof: E2E `story-card-review-{intent,arrival-race}`. Keep repository-order
selection, terminal attachment, Back, remembered file, removal of selection,
and the held-response sequence including return to project Home.

Eight Chromium cases passed for the two card specs and the side-panel
replacement consumer. The two-story race keeps the B-then-A merge order
and adjacent published comparisons. The other cases publish only A's
comparison and keep B's local workspace. Side-panel replacement declares
the two distinct file ranges and B's worktree. The SHA-dependent session
record follows the declared changes and both visible range deltas are
preserved. The former Git setup helpers have no remaining callers.

### 4. A Taken branch admits files at its published comparison

Type: Behavior
Status: done

Behavior: Declare the origin branch at the named story head and declare any
local writer suffix separately. Review admits the original literal path and
pair even after origin advances. It rejects unpublished or unverified pairs
and wrong paths. Keep post-open publication, direct object fetch for the
locally readable candidate and remote request recording as actions or
observations. Preserve the branch merge's parent order, mixed edit and
authored merge addition when changing `takenBranchContributionHistory`.

Proof: Backend `story-review-published-taken` reaches `storyReview`, file
diff/text and result inventory. Its independent assertions cover the
published merge, unpublished gap, literal path, stale pin and offline
read without requests. Trace the history to `intent-taken-branch-contributions`
and any other readers if its shared shape changes.

Seven backend cases and the Chromium contribution journey passed. The
declared origin pins trunk and the story merge separately, and the writer
suffix remains outside the published ancestry even after its explicit read
into Review. The literal file and offline cases still advance origin only
after the initial open. The browser's later push still comes from a separate
writer and keeps the widened comparison and selection on refresh.

### 5. Board and Taken Review share the right branch refresh

Type: Behavior
Status: done

Behavior: Declare initial watched and unwatched branch heads and the trunk's
membership/profile facts, including the required branch used by the shared
coordinator cases. Open and refresh with the original held transfer. Keep
branch advance, concurrent rename, branch deletion and the compare/file
reads at their original points. Initial unlisting can be fixture data.
The rename during the held demand changes what the operation is observing.

Proof: Backend `story-review-taken-{shared-boundaries,unwatched-branch}` and
`shared-origin-trunk-required-branch`. Keep the mounted Board and Review
proof of shared request counts, their distinct confirmation behavior when
a required branch cannot be verified, and the zero-request file read.
Use the declared first published tip from the same fixture owner as slice 4.

The shared refresh cases passed with named watched and unwatched origin
heads and the required branch published from its declared revision. Held
transfers, the concurrent rename, branch deletion and request counts remain
under proof, along with the offline consumer of the shared fixture.
The affected backend suites passed 24 cases and dashboard typecheck passed.
The acceptance pass found no additional refactor across the subject specs and
the reader and history paths traced in slice 4's independent review.

ADR 0010 comparison. The unwatched fixture previously built and pushed its
first file from a worktree, then cloned trunk and edited, committed and pushed
the backlog to remove the story. The declared history names the first story
file and the trunk revision without Taken membership. The claim profile
remains visible in its ancestry. The case still observes the named pin and
zero-request file read, and its separate rename remains a real push.

### 6. Active Review reports pending and offline state with its readable pin

Type: Behavior
Status: done

Behavior: A cold or previously read Taken comparison starts from a declared
branch or Trunk history. The reader sees pending or the last readable pair
and its confirmation time as appropriate. Preserve the sync/refusal,
reconnect and publication sequence. In setup that deliberately distinguishes
legacy sync from a shared confirmation, keep the ref observation and
transport conditions visible.

Proof: Backend active cases in `story-review-initial-sync` and
`story-review-offline-sync`, plus E2E `story-review-offline`. Check the
cold/warm distinction, retry, transport timeout and offline notice, pin
retention and advancement after reconnect. Run the Done case in the mixed
initial-sync spec if a shared arrangement or read boundary changes.

The cold and browser Trunk arrangements already declare their starting
history. The offline backend cases use the published head and writer from
slice 5. The legacy-only setup deliberately fetches readable refs after the
initial open and removes the shared confirmation. The reconnecting writer
publication remains an observed transition. No additional code change was
needed. Thirteen backend cases, including Done, and the Chromium offline
journey passed.

### 7. A published session opens its recorded range at the confirmed trunk

Type: Behavior
Status: done

Behavior: Declare each initial session's commit history. Build the session
record from its materialized named revisions and the existing record builder
where the JSON needs SHA values. Retain explicit post-confirmation writes
and required missing or invalid IDs. Opening the session uses the confirmed
record. Its file read accepts only the selected, known pair.

Proof: Backend `published-session-{review,review-request,shared-check,ranges}`.
Keep missing-commit and cross-story rejection, branch-free reads, distinct
range pairs, shared-checkout notice, one check when the session joins Board,
and no remote read for admitted or too-new files. Trace
`publishedSessionCase` helpers to all readers, including the combined cases.
The already declared open `branch-entry-proposal` cases serve as a regression
check if shared checkout/launch inputs change. Keep the real proposal and
foreign/wrong-worktree refusals.

Fifty backend cases passed across the session and reached consumers, and
dashboard typecheck passed. The single-session, disjoint range and expiry
fixtures resolve their IDs from named history. The dated record and the
post-confirmation record and trunk writes retain their order. Existing
branch-entry and launch data contracts were preserved.

### 8. Combined sessions compare their declared ranges in history order

Type: Behavior
Status: done

Behavior: Declare the initial graph with each session's named ranges and
the skipped writes. Reuse the session-data construction from slice 7.
Comparison and file admission use the combined result in ancestry order.
Leave close order, merge parent order, interleaved edits and the needs-left-
out-work scenario visible in the case.

Proof: Backend `published-session-{combined,combined-history-order}`.
Keep exact combined bytes and paths, ordering, missing objects, dependency
on skipped work and rejection of a single session pair for a combined read.

All nine combined-session cases passed and dashboard typecheck passed.
Named ranges resolve from the declared graph while the record-publishing
order, close times, merge parent order and skipped-work dependencies stay
visible. The acceptance pass found no shared fixture contract change or
additional refactor in the two subject specs.

## Premises and verification

- At `84ed37663`, Node 24.21.0, `node --test Distribution/tests/support/repository-fixture.test.mjs`
  passed 9 tests. An inline Node check through `materializeRepository` used
  distinct origin trunk and merge heads, a writer starting at the merge,
  and a draft with different staged, unstaged and untracked bytes. Real Git
  returned both refs, ordered parents and expected authorship and index
  state. Pushing the draft advanced the first copy only. This establishes
  the fixture representation used by slices 1–6 without a new materializer.
- The following baseline commands ran from that same worktree on macOS and
  reached the existing independent observations described in the slices.
  Vitest ran 54 tests across the active story and proposal paths and 27
  across the published-session paths. Playwright ran 7 primary and 9
  additional Chromium cases, including the older-Git notice. All passed.
  These observations establish the current proof route and baseline.
  Implementation still proves the behavior on the replacement arrangements.

```sh
caffeinate -s -i npm run test:dashboard:backend -- review/story-review-published-taken.spec.ts review/story-review-taken-unwatched-branch.spec.ts review/story-review-taken-shared-boundaries.spec.ts review/shared-origin-trunk-required-branch.spec.ts review/story-review-initial-sync.spec.ts review/story-review-offline-sync.spec.ts review/published-session-review-request.spec.ts review/branch-entry-proposal.spec.ts --workers=1
caffeinate -s -i npm run test:dashboard:backend -- review/published-session-review.spec.ts review/published-session-shared-check.spec.ts review/published-session-ranges.spec.ts review/published-session-combined.spec.ts review/published-session-combined-history-order.spec.ts --workers=1
caffeinate -s -i npm run test:e2e -- review/story-review-trunk-worktree.spec.ts review/story-review-trunk-own-flagged.spec.ts review/story-review-trunk-own-changes.spec.ts review/story-review-offline.spec.ts review/story-review-tree.spec.ts review/story-card-review-intent.spec.ts --workers=1
caffeinate -s -i npm run test:e2e -- review/story-card-review-arrival-race.spec.ts review/story-review-tree-collapse.spec.ts review/story-review-file-moves.spec.ts review/story-review-line-counts.spec.ts review/story-review-trunk-own-older-git.spec.ts intent/intent-diff-context-expansion.spec.ts --workers=1
```

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Run the [test-entry selector](../../../.agents/skills/dough-execute-plan/references/test-entry-rules.md)
before writing tests and apply the selected MakeMe and page-object rules.
Use `reviewChangesPage.ts` for Review controls. Keep default timeouts and
never use `test.slow()`. Run long local gates on a fully awake macOS machine
on AC power under `caffeinate -s -i`. Start each delegated focused proof with
`npm run --silent lint -- --authored &&` before its runner. Use the focused
checks above by slice and the
[consumer trace](../../../.agents/skills/dough-story-refinement/references/executable-proof.md)
for changed shared contracts. If changing distribution fixture materialization,
include its direct Node fixture checks and reached dashboard and distribution
consumers because each loads that fixture. Keep representative comparison
evidence under ADR 0010 with the slice where it is observed.

## Plan review

A separate refinement pass was unnecessary after planning replaced the broad
mapped loops with eight bounded slices using one repository model. Each is
sized for 15 active minutes by reusing declared histories and existing proofs.
Review found no remaining slice-specific sizing, design or proof concern.

## Execution complete

Product advice: no change. The migration makes the published and local Git
facts visible in the existing test model while preserving the independent
Review behavior. The first-publication and unwatched-branch comparisons
show fewer setup Git writes to trace. No timing improvement was measured.
The existing sibling boundaries and temporary direction still apply.

All eight slices are delivered. The final implementation revision on the
story branch is `090887eba5116eea30c7beaddf70d83d41adcb9a`. The retrospective
found no correction to queue. Existing E2E workflows supplied the retained
browser proof and the typed backend tests kept the Git state and read
variants. Intent Coverage is selected for the rewritten fixture protection
risk. Process review continues in wrap-up after that check.
