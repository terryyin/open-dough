# Browse published Intent and attribution from local Git

**Source:** [SEED-434](../../seeds/SEED-434-browse-published-intent-from-local-git.md#browse-published-intent-from-local-git)

**Identity:** SEED-434#browse-published-intent-from-local-git

## Execution context

Story Branch Mode in the established
`browse-published-intent-and-attribution-from-loc` worktree on
`codex/browse-published-intent-and-attribution-from-loc`. The Take
`2160207e7e079fc2b4b707715cf0024ef2531f8d` was accepted on
`origin/main` and published to the execution branch. Starting revision
`64af03b6e3c5cd5e559954784c50a3681ac8d57c`, publisher
`dashboard-territory.local-open-dough`, agent Yua-chan. The checkout's
locked install, authored lint and native prerequisite check passed.

CI observes the published execution branch in `terryyin/open-dough` using
GitHub Actions workflow `ci.yml` (CI). Codex coordinator
`seed434-yua-92be397d`, directory `/tmp/dough-ci-501/watch-BFd1wJ`,
PID `30061`, stream session `14637`, cell `g75:6`.

## Goal and scope

A developer browses Intent at a published revision and inspects the history
behind its source and agent assignment from the project's Review repository,
the same local history the Board reads. Intent locations, Test Optimization
Candidates, Intent-selected file text, path history, and the allocation walk
make no GitHub API call or remote Git operation for Git data. GitHub supplies
only the account and avatar of the exact adding commit.

Excluded: presentation changes, moving account or avatar facts off GitHub,
the shared refresh's Review opens (plan 900), CI reads (SEED-435, which owns
the pathless trunk commit list `baseCiGitHubReads.ts` asks), and feedback
maintenance's `namedRevisionText` (SEED-436).

## Current decisions

- [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  keeps origin authoritative for published records: local reads answer only
  for an admitted revision whose objects the Review repository holds.
  [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  guides incremental external proof.
- Follow the North Star on
  [one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads):
  this story is one of the readers it lists. After this story, retire nothing
  from the topic; CI and feedback maintenance still remain.
- Follow the North Star on
  [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [test boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  backend cases mount the production read with real locally routed origins
  (`publishes()`, `opened()` in `verifiedOriginTrunkCase.ts`); browser
  journeys stay in E2E.
- **PFE.** Reuse Project Intent's admission in
  [projectBrowseRead.ts](../../../dashboard/server/projectBrowseRead.ts)
  (`publishedTree`: the fetched target contains the revision; a cold read joins
  `syncedReviewRepository`'s shared fetch; a warm read fetches nothing) and its
  tree readers in [gitTreeFiles.ts](../../../dashboard/server/gitTreeFiles.ts).
  Slice 4 moves `publishedTree` to one module that Project browse and the
  Intent reads share. Reuse `localRecordGitCall` (`GIT_NO_LAZY_FETCH`) and
  `PinnedRecordFailure` from
  [localPinnedRecords.ts](../../../dashboard/server/localPinnedRecords.ts) for
  absent versus unavailable objects, and `commitRecorder` in
  [pinnedMemo.ts](../../../dashboard/server/pinnedMemo.ts) for the one
  remembered `commits/<sha>` lookup.
- **Admission.** Intent-only reads (locations, candidates, Intent-selected
  file text and its path history) use the published-target admission above;
  a revision the target does not contain after the cold sync is refused 409
  as unpublished, with no GitHub fallback. Board-record paths and agent
  profiles keep the Board's existing local-record admission
  (`usesLocalRecords`, `pathReachableFromRevision`, `isListedAgentProfile`),
  so a retained Board pin stays readable after a trunk rewrite. Story-branch
  history keeps the verified-head admission in `performOnBranch`.
- **Allocation walk.** Walk `git log -M --full-diff --name-status` from the
  pin, limited to the profile path, newest first. `A` is the addition, `M`
  continues, and anything else ends without an addition. That includes a
  rename (`R…`) and a commit naming no status for the path, such as a merge.
  The walk keeps its rule but drops the ten-commit limit, which existed only
  to bound GitHub requests. The committer name (blank → null) and committer
  date come from Git. Login and avatar come from the remembered GitHub record
  of the adding commit only, and that lookup keeps its current failure
  outcomes.
- **Path history.** `git log -1 --format=%cI <pin> -- <path>` in the Review
  repository with local objects only; no commit keeps today's `no-commit`
  failure, and an unreadable object is `unavailable`.
- **Retirement.** Each slice deletes the GitHub route and memo entry it
  replaces. Slice 6 removes the last provider consumer, so it also deletes
  `providerReader`, the provider record mode and injected readers of
  `PinnedTexts`, `recalledOrUnchanged`/`touchedSince` reuse in `PinnedMemo`,
  `commitsBetween.ts` if no other caller remains, and the specs whose only
  subject is that reuse. `readFile` stays for `namedRevisionText`.
  `pinnedTexts.ts` is at 250 lines, the limit; no slice may grow it.

## Premises

Observed in this workspace at `611adb5a7`, Node 24.21.0, on AC power with load
~3.

| Premise (consuming operation) | Observation | Result |
| --- | --- | --- |
| The existing Intent backend fixtures (`publishes()` + `server.github.serve`) let a Review-repository read answer locations at the published revision, cold | Scratch: `intentLocationsRead.ts` read settings via `textAtTree` and listings via `trackedFiles` behind `publishedTree`/`syncedReviewRepository`; ran `npm run test:dashboard:backend -- authenticated-read-intent-locations.spec.ts authenticated-read-intent-locations-problems.spec.ts --workers=1 --reporter=line`; reverted | 5 of 6 passed. The failure is "answers malformed and unreadable settings distinctly from not-configured": its unreadable half faults GitHub's content call. Slice 4 re-expresses it as a corrupted local blob, following `authenticated-read-record-failures.spec.ts`. The passing "unmarked settings refusal / classified listing failure" case also faults GitHub, so slice 4 rechecks that it discriminates |
| Local path history reaches the shared-read, ownership and diagnostics contracts that use `committed=last` and an Intent read as their GitHub-held vehicle | Scratch: `PinnedTexts.committer` ran `git log -1 --format=%cI` locally; ran the 14 listed observation specs (backend runner, `--workers=1 --reporter=line`); reverted | 14 Vitest + 6 Playwright cases failed across `authenticated-read-{boundary,http,owned-bound,owned-lifetime,server-timing,shared-requests,diagnostics,diagnostics-bounds,incident-record,shared-failures,shared-waiters,verified-branches}` and `revision-reuse-{bounds,history}`; 23 Vitest + 4 Playwright passed. Slice 2 owns the move to a GitHub read |
| Local Git classifies a rename into the profile path as a rename, not an addition | `git log --name-status -M -- agents/y.json` vs `… -M --full-diff …` on a scratch repository: add x, modify, `git mv x y`, modify | Pathspec-only reported the rename as `A agents/y.json`; `--full-diff -M` reported `R100 agents/x.json agents/y.json`. Slice 1 uses `--full-diff -M` |
| The Intent journey's GitHub calls are observable in E2E | Scratch: logged `github.calls` at the end of `e2e/intent/intent-code-browse.spec.ts`; `npm run test:e2e -- e2e/intent/intent-code-browse.spec.ts --workers=1 --reporter=line`; reverted | Passed; calls: `content:.planning/open-dough.json`, `commit-list:` (pathless, CI), `tree:` ×4 (one per location). The opened source file already reads through `intent=project-file` |
| `committed=added` is held, shared, bounded and diagnosed by the same boundary as `committed=last` (slice 2 vehicle) | `performedRead.ts` dispatches `addition-at` and `commit-time-at` inside the same wrapper (lines ~100–190), so the shared, owned-bound, diagnostics and Server-Timing layers apply to both. The baseline run of `authenticated-read-profile-addition.spec.ts` reached `performAdditionRead` with a verified pin and a held `commit` call per adding SHA | Settled for the boundary. An addition read first needs the profile listed at a locally verified pin, so HTTP specs issue a `ref` read before it. That read goes through the same `performVerifiedTrunkRead` the passing spec used, so the transport difference cannot change the outcome |
| Baseline green | `npm run test:dashboard:backend -- authenticated-read-intent-locations.spec.ts authenticated-read-intent-locations-problems.spec.ts authenticated-read-intent-candidates.spec.ts authenticated-read-intent-selection.spec.ts authenticated-read-project-browse.spec.ts authenticated-read-profile-addition.spec.ts intent-shared-reads.spec.ts --workers=1 --reporter=line` | 15 Playwright + 20 Vitest passed |

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Per [AGENTS.md](../../../AGENTS.md), run long checks under `caffeinate -s -i`
on a fully awake Mac on AC power. Apply MakeMe, and Page Objects for E2E,
before editing tests; keep default timeouts. Run backend specs through
`npm run test:dashboard:backend -- <specs> --workers=1 --reporter=line` and
E2E through `npm run test:e2e -- <specs> --workers=1 --reporter=line`, with
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES`. Run the
consumer trace on each slice's changed contract, with `--term` for the
retired `gh` request kinds (`content`, `tree`, `commit-list`) and
`github.calls`. Apply post-change refactor and the project's delivery
workflow per slice.

Each Behavior slice records its cold read (first read at a newly published
revision) and warm read (repeat at the same revision): GitHub calls, remote Git
operations, and wall time for its entry point. Record them as retained proof
in its slice entry; together they answer the story's evaluation.

| Final promise | Owner and observable proof |
| --- | --- |
| Attribution names the adding commit, committer and date from local Git; account and avatar from GitHub for that commit only | Slice 1: `authenticated-read-profile-addition.spec.ts` over real origins asserts the answer and that the only `gh` calls are `commit` for the adding SHA; rename, removal and >10 modifications cases; `e2e/stories/agent-roster-avatar.spec.ts` unchanged |
| GitHub-held boundary contracts keep their proof | Slice 2: the 12 observation specs above green on the new vehicle with their original assertions on sharing, bounds, ownership, diagnostics and timing |
| Path history from local Git on trunk and verified branch heads | Slice 3: `authenticated-read-boundary.spec.ts` and `authenticated-read-verified-branches.spec.ts` cases assert `committedAt` with zero `gh` calls; no-commit and unreadable outcomes |
| Intent locations at an admitted revision; unpublished refused; absent, malformed and unreadable settings distinct | Slice 4: Intent locations specs over real origins; zero `content`/`tree` calls asserted in `e2e/intent/intent-code-browse.spec.ts` via `github.calls` |
| Candidates absent, unreadable, or text, locally | Slice 5: `authenticated-read-intent-candidates.spec.ts`; `e2e/intent/intent-test-optimization-candidates.spec.ts` asserts no `content` call |
| Intent-selected file text locally; non-selected path unreachable; GitHub reuse machinery gone | Slice 6: `authenticated-read-intent-locations.spec.ts` file-at case and `authenticated-read-intent-selection.spec.ts` with zero `gh` calls; backend Board-record groups (`authenticated-read-record-failures`, `retained-answers-{heard,store}`) green after deletion |

## Slices

### 1. Attribute an allocation from local Git history
Type: Behavior
Status: done
Proof: `authenticated-read-profile-addition.spec.ts` and `revision-reuse-history.spec.ts` adder cases, rewritten to real-origin history; `e2e/stories/agent-roster-avatar.spec.ts`; `e2e/observation/unchanged-assignment-credit.spec.ts`.

Behavior: a profile listed at pin R whose allocation was added in A and
modified later → `committed=added` at R → answers A, its Git committer name
and date, and the login GitHub's `commits/A` names, asking GitHub only for A.
A rename or removal before R yields `added: null`; an addition beyond ten
modifications is found; a second profile added in A reuses the remembered
record. The avatar read follows the same addition. Remove
`listPathCommitsViaGh`, the `\0history` memo entry and the provider-status
cases that GitHub alone produced (`changed`, omitted file).

The removed constructor dependency also reaches the 467-line
`revision-reuse-compared.spec.ts`. Keep its four comparison outcomes together
in the spec and move the shared fixture for synthetic provider replies and
recorded pins beside it. Slice 1 owns that split and preserves the same
comparison, concurrency, and rename assertions until their retirement in
slice 6.

Execution proof over verified, routed Git origins found the original
allocation after eleven modifications, stopped at rename and no-status merge,
and rejected unreadable local history without falling back. The post-admission
entry point took 407.10 ms cold with one adding-SHA GitHub request and no remote
Git operations, then 0.18 ms warm with zero requests to either boundary.
The six focused backend specs passed 44 tests. The affected browser journeys
passed 50 tests, including roster avatars, reallocation, clock and recovery
behavior, and reuse across server restart. Commands and observations are in
the checkout evidence records `slice-1-final-backend-ancestry`,
`slice-1-final-types`, `slice-1-e2e-consumers`, and
`slice-1-retained-reload`.

Independent refactoring consolidated comparison fixtures and extracted the
allocation graph. Three affected backend specs (17 tests), the restart
journey, and the dashboard typecheck passed after the refactor. Its typed
read sample measured 386.37 ms cold and 0.13 ms warm with the same request
counts. See `slice-1-refactor-return.md` in the checkout evidence.

### 2. Hold boundary contracts on the GitHub read this story keeps
Type: Structure
Status: planned
Proof: the 12 observation specs listed under Premises, green before and after, with unchanged assertions on what each contract promises.

Internal change: those specs hold, fault or count the adding commit's
`commits/<sha>` lookup (`committed=added`) instead of `committed=last` and the
Intent read. That lookup stays on GitHub permanently in this story's scope.
Where a case needs two distinct reads, use two profiles with different adding
commits. External behavior is unchanged. It enables slice 3, which moves
`committed=last` off GitHub.

### 3. Read path history from local Git
Type: Behavior
Status: planned
Proof: `authenticated-read-boundary.spec.ts` last-commit-time cases and a verified story-branch case in `authenticated-read-verified-branches.spec.ts`, each asserting zero `gh` calls; `revision-reuse-bounds.spec.ts` "story branch plan read at a moved head" rewritten or removed with its subject.

Behavior: a Board record or Intent path at pin R, or a plan at a verified
branch head H → `committed=last` → answers the committer date of the newest
commit touching it, from the Review repository. A path with no commit keeps
the `no-commit` failure, and a missing object is `unavailable`. Remove
`lastCommitTimeViaGh`, the `\0committed` route through `recalledOrUnchanged`,
and the `commitTime` constructor parameter.

### 4. Read Intent locations from the Review repository
Type: Behavior
Status: planned
Proof: `authenticated-read-intent-locations.spec.ts`, `authenticated-read-intent-locations-problems.spec.ts`, `intent-shared-reads.spec.ts`, `authenticated-read-project-browse.spec.ts` (shared admission unchanged), `e2e/intent/intent-code-browse.spec.ts` with a `github.calls` assertion of no `content` or `tree` call.

Behavior: a published revision R whose settings declare locations →
`intent=locations` → the same locations and selected files, read from R's tree
locally. Absent settings → `locations: null`; malformed → `malformed`; a
corrupted local settings blob → `unreadable` with recovery. A revision the
target does not contain after the cold sync is refused as unpublished.
Extract `publishedTree` for shared use with Project browse; remove
`treeLister` and `ghTrees.ts` when no caller remains.

### 5. Read Test Optimization Candidates from the Review repository
Type: Behavior
Status: planned
Proof: `authenticated-read-intent-candidates.spec.ts` (absent, unreadable via corrupted blob, text, unpublished); `e2e/intent/intent-test-optimization-candidates.spec.ts` with no `content` call.

Behavior: published revision R → `intent=test-optimization-candidates` → the
record's text, `candidates: null` when R lacks it, or `candidatesProblem:
"unreadable"` when the local object cannot be read. All come from local Git
under the slice 4 admission.

### 6. Read Intent-selected files locally and retire GitHub revision reuse
Type: Behavior
Status: planned
Proof: the file-at case in `authenticated-read-intent-locations.spec.ts` and `authenticated-read-intent-selection.spec.ts`, asserting text and zero `gh` calls; Board-record groups `authenticated-read-record-failures.spec.ts`, `authenticated-read-containment.spec.ts`, `retained-answers-heard.spec.ts`, `retained-answers-store.spec.ts` stay green; consumer trace on the deleted exports shows no remaining caller.

Behavior: a path R's Intent locations select → `file-at` at R → its text from
the Review repository; selection is decided on R's local settings; a path no
location selects stays unreachable; a Board-record path keeps its local-record
read. Remove `providerReader`, the provider record mode and injected readers,
`recalledOrUnchanged`/`touchedSince`, and specs whose only subject is GitHub
revision reuse (`revision-reuse*.spec.ts`, `retained-answers-moved.spec.ts`,
their harnesses), since no production read uses them any more.

## Concern evidence

Refinement: not needed. Each slice holds one outcome and proof loop. Slice 2
is the only Structure slice, and it enables slice 3. Slice 6's deletions are
the cleanup of its own change, the last provider consumer.

No remaining slice-specific concern was identified in this review. The slice 2
vehicle (the adding commit's account lookup) is a plan decision whose fitness
execution observes. If a contract cannot be held on it, execution reassesses
under the execution-decision rules before slice 3.
