# Browse published Intent and attribution from local Git

**Source:** [SEED-434](../../seeds/SEED-434-browse-published-intent-from-local-git.md#browse-published-intent-from-local-git)

**Identity:** SEED-434#browse-published-intent-from-local-git

## Execution context

Story Branch Mode in worktree `browse-published-intent-and-attribution-from-loc`, branch `codex/browse-published-intent-and-attribution-from-loc`.
Take `2160207e7e079fc2b4b707715cf0024ef2531f8d` on `origin/main` and the execution branch, starting from `64af03b6e3c5cd5e559954784c50a3681ac8d57c`.
Publisher `dashboard-territory.local-open-dough`, agent Yua-chan. Locked install, authored lint and native prerequisites passed.
Slices 1–3 accepted on the execution branch at `15f74530777980b9815f40fe7564babd650f3b09`, `635e7b933ba2a1cc4fc9ad917a752efd667cabad`, and `dd2ea5d10c406ce373840c58c9505ff7193bb6bc`. The adding-commit [CI repair](diagnosis-duplicate-adding-commit.md) was accepted at `fe25b99ce6d8cbcde33e63333bc3fc0c465d0170`. Slice 4 accepted at `c2198f69b704207b84db6a7ce50d0ec650b49692`.
Slice 5 accepted at `d94c45d75bc5359feb627011b89bd88b8303e6ba`. Its [fixture and Vitest teardown repair](diagnosis-intent-locations-ci-shard.md) was accepted at `cb89976b82416e390692ed39bf9e2ff08f419758`.
Slice 6 accepted at `df14e5acd99614a8cabdae01f593a4077ccbc833`. Before slice 7, `4456b8680f4ab37e741bf180b2de9b6a731b5c46` incorporated published trunk `103bd7dbba714d74b065621ac57b6eb11f85b15a`, including SEED-436's readable-local-file rule for launches.

CI watches the execution branch in `terryyin/open-dough` via GitHub Actions `ci.yml` (CI).
Codex coordinator `seed434-yua-92be397d`, directory `/tmp/dough-ci-501/watch-BFd1wJ`, PID `30061`, stream session `14637`, cell `g75:6`.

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
  Intent reads share. A warm read can use immutable durable Board confirmation as target ancestry because the Board leaves Review’s tracking ref untouched. A cold miss still syncs and rechecks Review’s tracking target. Reuse `localRecordGitCall` (`GIT_NO_LAZY_FETCH`) and
  `PinnedRecordFailure` from
  [localPinnedRecords.ts](../../../dashboard/server/localPinnedRecords.ts) for
  absent versus unavailable objects, and the shared
  [commit lookup](../../../dashboard/server/commitRecordRead.ts) for the one
  remembered `commits/<sha>` request.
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
  replaces. Slice 7 removes the last provider consumer, so it also deletes
  `providerReader`, the provider record mode and injected readers of
  `PinnedTexts`, `recalledOrUnchanged`/`touchedSince` reuse and the former `PinnedMemo`,
  `commitsBetween.ts` if no other caller remains, and the specs whose only
  subject is that reuse. SEED-436 landed by `a4b2511f5`: its local feedback and launch reads require readable bytes even at retained pins. Incorporate that sibling before slice 7 retires the provider reader and preserve `reader({ requireReadable: true })`. The tracking and default reader behavior used by slices 5–6 are unchanged.
  `pinnedTexts.ts` is at 250 lines, the limit; no slice may grow it.

## Premises

Observed in this workspace at `611adb5a7`, Node 24.21.0, on AC power with load
~3.

| Premise (consuming operation) | Observation | Result |
| --- | --- | --- |
| The existing Intent backend fixtures (`publishes()` + `server.github.serve`) let a Review-repository read answer locations at the published revision, cold | Scratch: `intentLocationsRead.ts` read settings via `textAtTree` and listings via `trackedFiles` behind `publishedTree`/`syncedReviewRepository`; ran `npm run test:dashboard:backend -- authenticated-read-intent-locations.spec.ts authenticated-read-intent-locations-problems.spec.ts --workers=1 --reporter=line`; reverted | 5 of 6 passed. The failure is "answers malformed and unreadable settings distinctly from not-configured": its unreadable half faults GitHub's content call. Slice 5 re-expresses it as a corrupted local blob, following `authenticated-read-record-failures.spec.ts`. The passing "unmarked settings refusal / classified listing failure" case also faults GitHub, so slice 5 rechecks that it discriminates |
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
| Attribution names the adding commit, committer and date from local Git; account and avatar from GitHub for that commit only | Slice 1: `authenticated-read-profile-addition.spec.ts` over real origins asserts the answer and that the only `gh` calls are `commit` for the adding SHA; rename, removal and >10 modifications cases; `e2e/stories/agent-roster-avatar.spec.ts` through real allocation commits |
| GitHub-held boundary contracts keep their proof | Slices 2–3: the backend and browser observation specs stay green on retained provider requests, preserving sharing, bounds, ownership, diagnostics and timing |
| Path history from local Git on trunk and verified branch heads | Slice 4: `authenticated-read-boundary.spec.ts` and `authenticated-read-verified-branches.spec.ts` cases assert `committedAt` with zero `gh` calls; no-commit and unreadable outcomes |
| Intent locations at an admitted revision; unpublished refused; absent, malformed and unreadable settings distinct | Slice 5: Intent locations specs over real origins; zero `content`/`tree` calls asserted in `e2e/intent/intent-code-browse.spec.ts` via `github.calls` |
| Candidates absent, unreadable, or text, locally | Slice 6: `authenticated-read-intent-candidates.spec.ts`; `e2e/intent/intent-candidates-read-recovery.spec.ts` asserts no `content` call |
| Intent-selected file text locally; non-selected path unreachable; GitHub reuse machinery gone | Slice 7: `authenticated-read-intent-locations.spec.ts` file-at case and `authenticated-read-intent-selection.spec.ts` with zero `gh` calls; backend Board-record groups (`authenticated-read-record-failures`, `retained-answers-{heard,store}`) green after deletion |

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

The removed constructor dependency reaches the 467-line `revision-reuse-compared.spec.ts`. Slice 1 moves the shared provider fixture beside the four cases. Their comparison, concurrency and rename assertions remain through slice 7.

Real routed origins proved eleven modifications, rename and merge termination, classified corrupt history, and exact adding-SHA reuse. The typed read measured 386.37 ms cold with one GitHub request and zero remote Git operations, then 0.13 ms warm with zero calls to either boundary. The six backend specs passed 44 tests, browser journeys passed 50, and the affected refactor proof passed 17 backend tests and the restart journey. Checkout evidence: `slice-1-backend-return.md`, `slice-1-e2e-consumers`, `slice-1-retained-reload`, and `slice-1-refactor-return.md`.

### 2. Hold boundary contracts on the GitHub read this story keeps
Type: Structure
Status: done
Proof: the backend observation specs in Premises and reached ownership and incident specs, green before and after, preserving the contract assertions.

Internal change: those specs hold, fault or count the adding commit's
`commits/<sha>` lookup (`committed=added`) instead of `committed=last` and the
Intent read. That lookup stays on GitHub permanently in this story's scope.
Where a case needs two distinct reads, use two profiles with different adding
commits. The baseline passed 62 tests across 20 backend specs on published
`15f74530777980b9815f40fe7564babd650f3b09`. See `slice-2-before-backend` in the
checkout evidence. The after selection exercised 66 cases. All 26 Playwright cases and 39 Vitest cases passed initially. The four sharing cases passed after correcting the fake avatar origin. Authored lint and typecheck passed. See `slice-2-after-lint-correction`, `slice-2-shared-avatar-origin-retry`, `slice-2-types`, and `slice-2-consumer-trace.md`. Independent consolidation of the owner test fixture passed all six selected owner and timing cases.

### 3. Hold browser provider controls on retained GitHub reads
Type: Structure
Status: done
Proof: browser observation specs `limit-recovery-{check,detail,tabs}`, `limited-reading-{check,detail}`, `owner-replacement-recovery`, `authenticated-read-owner-failures`, `read-turns-across-tabs`, `shared-observer-reads`, `auto-refresh-rate-limit`, and `revision-stream-lost` before and after. Include directly reached browser consumers.

Keep the browser observations for limits, owner replacement, concurrency and
shared reads. Their fixture controls currently hold or fault path-specific
`commit-list` requests. Move those controls to actual adding-SHA lookups
and keep the outcomes at the browser boundary. Any distinct remaining
provider vehicle must survive the local Git migration. This prepares slice 4
with independent browser proof. All 20 baseline cases passed. The after selection passed 18 initially and two after moving pre-cached triggers to an uncached source under the same request owner. Authored lint and typecheck passed. Checkout evidence: `slice-3-before-e2e`, `slice-3-after-e2e`, `slice-3-rate-limit-source-retry`, `slice-3-types`, `slice-3-consumer-trace.md`. Shared matcher refactoring passed all 15 cases in the six affected browser specs.

### 4. Read path history from local Git
Type: Behavior
Status: done
Proof: `authenticated-read-boundary.spec.ts` last-commit-time cases and a verified story-branch case in `authenticated-read-verified-branches.spec.ts`, each asserting zero `gh` calls; `revision-reuse-bounds.spec.ts` "story branch plan read at a moved head" rewritten or removed with its subject.

Behavior: a Board record or Intent path at pin R, or a plan at a verified
branch head H → `committed=last` → answers the committer date of the newest
commit touching it, from the Review repository. A path with no commit keeps
the `no-commit` failure, and a missing object is `unavailable`. Remove
`lastCommitTimeViaGh`, the `\0committed` route through `recalledOrUnchanged`,
and the `commitTime` constructor parameter. Extract the shared
`publishedTree` admission here so this slice can enforce it for Intent paths.
Keep Project browse, retained Board pins and verified branch admission intact.
Materialize actual plan timestamps in the affected clock fixtures.

The 459-line `revision-reuse-bounds.spec.ts` combines provider fixtures and five cases. Retire its synthetic branch-time case when the real verified-head case replaces it, and move the reusable provider fixture beside the four surviving comparison cases. Preserve their observations until slice 7.

The combined candidate passed 29 backend and 68 browser cases plus authored lint and dashboard typecheck. Cold Intent path history took 454.87 ms with zero GitHub calls and one shared Git fetch. Its repeat took 66.76 ms with neither. Verified Board history took 360.57 ms on first read and 15.52 ms warm, with zero calls to either boundary. Checkout evidence: `slice-4-backend`, `slice-4-confirmed-board-retry`, `slice-4-after-ci-repair`, and `slice-4-consumer-trace.md`. Consolidating the terminal-clock browser control passed all seven affected journeys.

### 5. Read Intent locations from the Review repository
Type: Behavior
Status: done
Proof: `authenticated-read-intent-locations.spec.ts`, `authenticated-read-intent-locations-problems.spec.ts`, `intent-shared-reads.spec.ts`, `authenticated-read-project-browse.spec.ts` (shared admission unchanged), `e2e/intent/intent-code-browse.spec.ts` with a `github.calls` assertion of no `content` or `tree` call.

Behavior: a published revision R whose settings declare locations →
`intent=locations` → the same locations and selected files, read from R's tree
locally. Absent settings → `locations: null`; malformed → `malformed`; a
corrupted local settings blob → `unreadable` with recovery. A revision the
target does not contain after the cold sync is refused as unpublished.
Reuse the shared published-target admission and remove `treeLister` and
`ghTrees.ts` when no caller remains. Retarget
`e2e/intent/intent-read-boundary-recovery.spec.ts` to local read failures and
verify locations still answer during a standing GitHub limit.

Intent locations took 494.55 ms cold with zero GitHub calls and one shared Git fetch, then 34.59 ms warm with no calls to either boundary. The Board-confirmed case also made zero calls to both. The backend selection proved 31 distinct cases across the initial run and fixture-order correction. All eight browser cases, authored lint and dashboard typecheck passed. See checkout evidence `slice-5-proof`, `slice-5-order-retry-and-browser`, and `slice-5-consumer-trace.md`. Reusing the common repository-path membership rule passed 14 backend and five browser cases.

### 6. Read Test Optimization Candidates from the Review repository
Type: Behavior
Status: done
Proof: `authenticated-read-intent-candidates.spec.ts` (absent, unreadable via corrupted blob, text, unpublished); `e2e/intent/intent-candidates-read-recovery.spec.ts` retains browser recovery from local unreadability and asserts no `content` call.

Behavior: published revision R → `intent=test-optimization-candidates` → the
record's text, `candidates: null` when R lacks it, or `candidatesProblem:
"unreadable"` when the local object cannot be read. All come from local Git
through shared published-target admission.

At an older admitted pin the exact record took 105.15 ms cold with one shared Git fetch and zero GitHub calls, then 30.17 ms warm with zero calls to both boundaries. A Board-confirmed pin also needed neither. The focused selection passed 29 backend and five browser cases, authored lint and dashboard typecheck. It exercised missing and corrupt Candidates objects, deliberate transport cancellation during recovery, and the eventual exact answer at the same pin. Checkout evidence: `slice-6-backend`, `slice-6-e2e`, `slice-6-types` and the two slice 6 consumer traces.

The independent refactor centralized the transient admission failure mapping used by the two Intent record reads. All 19 affected backend and both browser recovery cases passed again.

### 7. Read Intent-selected files locally and retire GitHub revision reuse
Type: Behavior
Status: done
Proof: the file-at case in `authenticated-read-intent-locations.spec.ts` and `authenticated-read-intent-selection.spec.ts`, asserting text and zero `gh` calls; Board-record groups `authenticated-read-record-failures.spec.ts`, `authenticated-read-containment.spec.ts`, `retained-answers-heard.spec.ts`, `retained-answers-store.spec.ts` stay green; consumer trace on the deleted exports shows no remaining caller.

Behavior: a path R's Intent locations select → `file-at` at R → its text from
the Review repository; selection is decided on R's local settings; a path no
location selects stays unreachable; a Board-record path keeps its local-record
read. Remove `providerReader`, the provider record mode and injected readers,
`recalledOrUnchanged`/`touchedSince`, and specs whose only subject is GitHub
revision reuse (`revision-reuse*.spec.ts`, `retained-answers-moved.spec.ts`,
their harnesses), since no production read uses them any more.

The current selection spec is 245 lines and the retained-answer browser fixture is 250. Keep existing patterned-location scenarios in the selection spec. Put additional cold/warm, excluded-target, and corrupt-object proof in a distinct real-origin file-at spec if these cases would overgrow it. Trim the browser fixture to the surviving restart contract, including the on-disk answer and adding-commit reuse, and retire its comparison-only helpers. Preserve the sibling's local readable check and its Board, feedback and launch observations.

The generic file-at endpoint returned the exact selected text at an older published pin without a Board backlog. The cold read took 98.74 ms with one shared Git fetch and zero GitHub calls. The warm read took 46.84 ms and called neither boundary. A Board-confirmed pin also needed neither. The cold/warm check exposed a warm-only 502 caused by missing Board backlog text. A missing backlog now authorizes no Board paths and leaves the Intent decision to that pin's settings. An unreadable backlog remains a local read failure. Focused cases verified 409 for an unpublished pin, separate 404 answers for an unselected path and a missing selected file, and 502 then recovery for damaged settings or file objects.

The initial backend selection passed 77 tests. After the sparse-pin correction, 29 affected backend and three browser cases passed, with authored lint and dashboard typecheck. Backend proof reaches the generic file-at endpoint directly. The browser proofs cover Project Intent's distinct file endpoint, retained Board answers and adding-commit reuse after process restart, and the sibling's feedback launch. The retained memo keys and readable-local-file option are unchanged. GitHub now supplies only the adding commit's login and avatar for this story. Checkout evidence: `slice-7-backend-corrected`, `slice-7-no-backlog-{baseline,after}`, `slice-7-e2e`, `slice-7-types`, and `slice-7-consumer-trace.md`.

The independent refactor folded heard-pin eligibility and local memo keys into `PinnedTexts`. The bounded store and shared account lookup retain their separate responsibilities. All 85 affected backend cases, the restart and feedback launch journeys, the roster avatar journey, authored lint and dashboard typecheck passed. Checkout evidence: `slice-7-refactor-return.md` and its terminal run records.

Hosted CI exposed a native Node loading failure in two CI history checks. The [repair](diagnosis-intent-native-ci-history.md) keeps the shared path parser independent of local storage while preserving typed absence at the file-at caller. Both native checks and 38 affected backend cases passed.

## Concern evidence

The execution consumer trace found browser journeys that held, timed or
faulted path-specific `commit-list` calls. Browser provider controls have
their own Structure slice and proof before the history reader changes. The
plan retains seven slices and the original product scope. Path history
extracts shared published-target admission when first needed.

## Execution complete

Product advice: Keep the current priorities. The remaining CI input and Review opening migrations have their own active work. The local Intent reads and allocation attribution are delivered with their accepted proof.
