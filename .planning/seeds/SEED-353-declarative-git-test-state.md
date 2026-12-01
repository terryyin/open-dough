---
id: SEED-353
status: active
planted: 2026-11-14
planted_during: Terry reviewed Git setup in the file-diff follow-up admission test
trigger_when: selected from the product backlog
scope: nine stories
---

# SEED-353 — Declarative Git test state

## Parent goal and retained scope

Developers should read the repository facts and relationships explaining
dashboard tests without reconstructing routine Git, files, configuration or
incidental identifiers. Terry approved smaller stories preserving the full
migration on 2026-11-15. The remaining scope is allocated below.

Delivered work covers landed-file admission with named start-origin revisions,
launch reporting and file follow-up builders, and the Intent comparison,
source selection, build provenance and timing-history arrangement.
[Landed-file admission](../../dashboard/backend-tests/launches/agent-launch-follow-up-file-admission.spec.ts) ·
[Intent comparison](../../dashboard/backend-tests/intent/ci-comparison-published-endpoints.spec.ts) ·
[Source identity](../../dashboard/frontend-tests/intent/intent-project-scope-history-source-identity.spec.ts) ·
[Timing history](../../dashboard/frontend-tests/intent/intent-scope-timing-history-reading.spec.ts)

Shared scope and correctness requirements:

- Audit direct and indirect arrangement throughout `dashboard/backend-tests/`, `e2e/`, affected `dashboard/frontend-tests/` and `dashboard/test-support/`, which took over the retired integrated tier and shared support. A scan is a starting point, not the boundary; preserve purposes and independent assertions.
- Use the one shared `makeMe` entry and existing repository/launch/landing builders for meaningful files, refs, authorship, ordered parents, exact bytes and workspace state. Extend current owners for demonstrated needs; no imperative scripts in builder spelling or second representation of those facts.
- For a unit test, build the repository state its production entry needs. If
  removing a setup wrapper exposes unrelated required data or services,
  [review the production contract](../../Distribution/src/skills/dough-post-change-refactor/references/refactor-checks.md#design-production-code-for-testability) before adding builder defaults.
- Harnesses retain filesystem, Git, installation, environment and cleanup. Materialize only on demand; preserve prepared-prefix/template reuse and private mutable refs, objects, config, index and files. Expose named revision/workspace results instead of incidental `rev-parse` setup.
- Builders derive related incidental IDs, preferring fixed defaults where isolation permits and internal uniqueness when needed. Specs neither import `randomUUID` for defaults nor create, extract or pass an incidental UUID just to relate construction steps. Explicit meaningful differences, malformed IDs and real launch-returned reporting contexts remain intact.
- Keep actions under proof and independent observations visible: post-observation publication, competing writers, failed pushes, ref movement and destructive operations remain actions. Preserve staging, dirty state, authorship, topology and byte distinctions explaining each case.
- Apply selected MakeMe conventions, the installed [test boundary rule](../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary), the [Architectural North Star](../NORTH-STAR.md), [ADR 0002's direct domain mapping](../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution) and [ADR 0008's published/local distinction](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state). Test support holds only MakeMe data builders and `e2e/` page objects: add zero new wrappers to `test-support`, remove indirect `dashboard/test-support/` setup wrappers, HTTP boundary helpers and re-export shims (`startOriginPreparation.ts` re-exports, `withCapturedLanding`, scoped runtime/observation wrappers), and sequence after [`SEED-413`](SEED-413-renovate-dashboard-unit-tests.md) so plain-Vitest unit specs are not rewritten twice.

Under [ADR 0010](../../docs/adrs/0010-definition-of-improvement-accepted.md), compare representative cases before/after. Keep readable construction only when its benefit justifies builder complexity without weaker proof, lost isolation or eager preparation. No speedup is promised; claim one only if measured. Each plan carries the shared [failure policy](../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Allocation, order and preparation

| Order | Receiving story | Original promises and scenario ownership |
| --- | --- | --- |
| 6 | [Declare retained landing and recovery state through MakeMe](#declare-retained-landing-recovery-state) | Story-branch/one-shot authority, captures, binding/refusal and recovery arrangement. |
| 7 | [Declare launch and session repository state through MakeMe](#declare-launch-session-repository-state) | Other launch/start/continuation/follow-up and session-association histories and incidental identities. |
| 8 | [Declare runtime and observation repository state through MakeMe](#declare-runtime-observation-repository-state) | Runtime/publication/source fixtures, Git-file/process observations, private-copy isolation and cleanup. |
| 9 | [Declare Intent and review repository state through MakeMe](#declare-intent-review-repository-state) | Intent, review, readiness, done-catalog and board residue split from story 8 on 2026-12-01. |

Queue order: Intent aligns with the backlog's Purpose/proof direction; review increases topology risk; delivery, launches and runtime follow. Preserve unrelated order and Taken ownership. Shared code creates no blocking dependency; each outcome remains useful if later work is cancelled.

Each story resumes through story refinement; no mapped original slices require provisional plans. Indirect setup and defaults belong to the receiving scenario purpose, including newly discovered candidates. No general S/M/L bands are established (SEED-345's concern host workflows), so none are invented. Completed histories and runtime isolation have broader setup risk.

## Existing solution and evidence

Extend the [repository builder](../../Distribution/tests/support/repositoryTestData.mjs) and its [materializer](../../Distribution/tests/support/repository-fixture.mjs) directly as MakeMe data builders rather than adding or expanding wrappers in `dashboard/test-support/` (retiring `startOriginPreparation.ts` wrapper re-exports as callers migrate). Another framework, renamed imperative helpers or doing nothing retains the duplication.

The 2026-11-15 scan at `d25751dd51970273d7e5622b21cb66209a14e083` found 104 candidate specs (50 backend, 44 E2E, 10 integrated), matching `git`, `commitAll`, `commitAllAs`, `writeAt` calls or `randomUUID`. Actions/observations are included; differently named indirect setup is omitted. Eight repository checks passed. Neither establishes a full migration or speedup.

<a id="declare-retained-landing-recovery-state"></a>

### Declare retained landing and recovery state through MakeMe

**Identity:** SEED-353#declare-retained-landing-recovery-state
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/929-declare-retained-landing-recovery-state/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"8b6ea76c88dc995442e83d8f11dd5e81974c851a6659bfd3c15832754d91cd80","plan":"4e6bb6ba8ab621c3e9bf76f101ccfb3301643f907050d9f23cd126b37715116f"}}
```

**Goal.** A developer reads a retained landing case from the launch, landing
authority and comparison it belongs to: which story, worktree, branch, remote
and target the launch may land, its base and revision as named revisions, and
which later trunk writer or story-branch push moved the repository. Today a
real start replayed through `attemptRun`, `commit`/`ls-remote` calls and
`storyWork`/`trunkWork`/`localWork` callbacks hide those facts. Capture,
binding, refusal and recovery cases then explain themselves and stay easy to
change with the landing behavior they prove.

**Scope.**

- *Backend retained launches.* Replace `retainedLandingExpiryLaunch.ts`
  (`settleRetainedLaunch`, `recordLaterLaunch`, `prepareRetainedOrigin`) with
  a declared settled launch: an isolated launch record and its accepted,
  published, settled attempt with its landing authority, composed through
  `aDoneCaptureCase` and the launch MakeMe builders as
  `backend-tests/server/landingRecordPersistence.spec.ts` already does. Migrate
  its consumers `retained-landing-capture-refusals`, `-expiry-refusal`,
  `-deletion` and `-expiry-receipt`, plus `retained-landing-after-expiry`,
  `pending-landing-binding` and the landing-owner case of
  `story-bound-landing-capture`: base and revision become named revisions of
  the declared workspace instead of `ls-remote` and `commit`. Related reporting
  references derive from the builders; the deliberate other and later launches
  stay explicit.
- *One-shot E2E captures.* In `one-shot-landing-capture`,
  `-capture-cli` and `-recovery`, the launched worktree's own result commits
  and the other writer's trunk commit are declared checkout work on the real
  launch's workspace and the project checkout.
- *Story Branch Mode E2E.* `storyBranchIntegration.ts`'s
  `claimedLaunchWithStoryCommit` takes declared story, local and trunk work
  instead of callbacks and imperative commits; `conflictedLaunch`,
  `storyChangesShared` and `trunkCommitFromAnotherWriter` become declared
  work. Migrate every caller, including the Intent, session and automatic-start
  specs that reuse it, since one owner must remain.
- Extend `CheckoutWorkBuilder`/`performCheckoutWork` and the launch builders
  only for demonstrated needs (such as pushing a story branch). Preserve
  private mutable checkouts and the prepared-origin reuse the specs have.

Real launches whose returned reporting context is under proof stay real
(`story-bound-landing-capture`'s first case, every E2E launch). Pushes to
trunk after a prepare, refused and lost pushes, ref and reflog deletion, GC,
worktree retirement, conflict resolution with `resolveMerge`, record
deletion and attempt-file corruption remain visible actions. Compare
representative construction before and after under ADR 0010. No production
behavior change or speedup promise.

Excluded: `withCapturedLanding` and the `startOriginPreparation.ts` re-exports
(launch and session sibling); the shared `git`/`commit` exports of
`launchLanding.ts` while other families import them; installed-CLI action
helpers such as `publishLanding`, `resumeLanding` and `retireLaunchWorkspace`,
which run the operation under proof rather than arrange state.

**Key examples.**

- Given a declared settled launch with published story identity, its worktree
  authority and a declared result revision, a landing record before any
  prepare is refused 409 “This comparison was not retained for this launch
  before publication.” and the record, attempt and checkout are unchanged.
- Given that launch prepared, pushed and recorded, and a declared later launch
  on the same authority that recorded its own landing, deleting the first
  launch's record refuses its capture typed and through the installed retry,
  while the later launch's record and pins stay as they were.
- Given the launch prepared inside its attempt lifetime, a missing, unreadable
  or only-unrelated attempt file refuses 404 and leaves the record bytes
  unchanged; an aged record keeps its original receipt after workspace
  removal.
- Given a declared workspace on `claude/tidy-the-readme-wording` with base and
  `later.txt` revision, the landing owner still refuses another story, remote,
  target, host or dashboard, then pins and records the story's own pair
  `pending-native-session` after the visible push.
- Given a real one-shot launch whose worktree declares `own-1.txt` and
  `own-2.txt` and another writer's trunk commit, a lost push response still
  recovers the exact original pair once after retirement.
- Given a real Story Branch Mode launch with a declared story commit pushed to
  its branch and another writer advancing trunk, integration records the
  accepted merge; given both sides declaring `shared.txt`, the integration
  still stops on a real conflict that the spec resolves visibly.

**Safe stopping point.** Readable landing and recovery setup with unchanged
refusal and retained-evidence assertions; launch and session setup outside
these families stays for its sibling.

<a id="declare-launch-session-repository-state"></a>

### Declare launch and session repository state through MakeMe

**Identity:** SEED-353#declare-launch-session-repository-state
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/933-declare-launch-session-repository-state/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"448ad5417b5c940508e3667bac30ad5abc7ed29c701c15c209b883cbb214f979","plan":"ad8b658de97da9a132c94b302f7f15e41b1b0a4c1419635c5aa3e04617cdb8e6"}}
```

**Goal.** A developer reads a launch, start, continuation, follow-up or
session case from the named revision it starts on and the records it relates,
instead of a `rev-parse main` lookup fed back as the launch's revision, a
`randomUUID()` that only ties one builder step to the next, or a throwaway
repository built from `git init`/`commit --allow-empty` calls. Each case then
shows which revision, launch and session its result is about, and the shared
launch builders offer one way to state a launch's landing.

**Scope.**

- *Named starting revisions.* Where a recorded launch, attempt or expected
  start takes the origin's trunk revision as an input
  (`revision: (await origin.originGit("rev-parse", "main")).trim()`, a
  `before`/`original` kept only to state that input), use the description's
  named revision (`origin.revision("base")` or the name the case declares).
  Covers `dashboard/backend-tests/launches/` and `sessions/` and the launch,
  session and terminal specs under `e2e/launches/`, `e2e/sessions/` and
  `e2e/terminals/`.
- *Incidental identities.* Drop `.withId(randomUUID())`, invented session
  ids, reporting references and delivery ids used only to relate builder
  steps (for example `agent-completion-*`, `heldClaudeCompletion.ts`,
  `admittedCodexLaunch.ts`, `recently-done-sessions-select-ad-hoc`): the
  builders' fixed defaults serve where each case already has its own machine
  home, and builder-internal uniqueness where cases share one. Deliberately
  different, malformed or absent identities stay explicit
  (`follow-up-published-session-admission`'s absent publications).
- *Throwaway repositories.* Cases that build a repository with local `git`
  calls to give a production function its input (`launch-workspace`'s
  taken branches and folders, `execution-start-result`'s lost start,
  `released-installation-tag`'s origin and clone) declare it with
  `makeMe.aRepository` and the shared materializer. Setup commits in
  continuation, competing-claim and start-lost cases that arrange history
  before the action become declared revisions or checkout work.
- *One way to state a landing.* `withCapturedLanding` and `withLanding` set
  the same launch-record landing. Keep one `withLanding` on the launch outcome
  builder that takes a finished landing or its builder, and migrate every
  `withCapturedLanding` caller, including the Intent, review and session
  support that use it.
- *No re-export shim.* `startOriginPreparation.ts` stops re-exporting
  `dashboardDeveloper` and `installedStartSkills`; their importers name
  `startOriginInstallation.ts`.

Stay visible: observations after an action (trunk unchanged after a refusal,
the published claim revision a real start returned, `worktree list`,
`branch --show-current`, the preparation-assignment ref), real starts and
returned reporting contexts under proof, pushes, held pushes, hooks installed
to make a write fail, and commits that happen during the action (another
writer's competing claim, unrelated work after a lost start). No production
change; no speedup promise. Compare representative construction before and
after under ADR 0010.

Excluded: the retained-landing, one-shot and Story Branch Mode families and
`storyBranchIntegration.ts` callers (retained-landing sibling); the
`start-origin-*` private fixture contracts (owned by
[SEED-413's runner retirement](SEED-413-renovate-dashboard-unit-tests.md#retire-legacy-dashboard-backend-runner));
runtime, observation, publication and source fixtures and Intent or review
cases outside launch and session behavior (runtime and observation sibling).

**Key examples.**

- Given the default origin description, a recorded Cursor execution launch
  whose model verification fails states `revision: origin.revision("base")`;
  the card still shows the sign-in failure, Cursor is never called and no
  profile is Taken.
- Given an accepted ad hoc attempt with no `withId`, two completion cases in
  their own reporting homes each report through the builder's default id and
  get their own receipts; a case proving a mismatched or unknown launch still
  names that other id.
- Given a declared repository with trunk revision `base` and a workspace on
  `claude/x` holding unpublished `claim`, the lost-start arguments are
  `--starting-revision` = `base` and `--candidate-sha` = `claim`, read from
  the named revisions rather than `rev-parse HEAD^`/`HEAD`; on
  `claude/other` they are empty.
- Given a declared repository with `codex/fix-it`, `claude/fix-it-2` and
  `cursor/fix-it-3` branches and a `.worktrees/fix-it-4` folder, a Codex
  launch still chooses `.worktrees/fix-it-5` on `codex/fix-it-5`.
- Given a done launch stated with `withLanding(<captured landing>)`, the
  Intent CI comparison finality and landed history cases read the same
  comparison they read through `withCapturedLanding`; no caller of
  `withCapturedLanding` remains.
- Given a real preparation start interrupted by a failing `pre-commit` hook,
  then foreign work declared as staged in its workspace, Continue still
  refuses because the retained preparation cannot be verified and the staged
  diff is unchanged; the failing hook stays the case's visible action.
- Given a real start that published its claim, the claim revision a test
  compares against is still read from the origin after the start: an
  observation of the result, not a declared input.

**Safe stopping point.** Each migrated family keeps its assertions and
isolation; unmigrated launch and session cases keep working with the
builders' existing API until the landing spelling is unified, which lands
together with all its callers.

<a id="declare-runtime-observation-repository-state"></a>

### Declare runtime and observation repository state through MakeMe

**Identity:** SEED-353#declare-runtime-observation-repository-state
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/935-declare-runtime-observation-repository-state/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"82f0614461747cd7132ae61d867824d75246650c669926da4e73a285cb93a471","plan":"dae5d62ff1d468bd3375fabd349fb78b14ebf041dd4b1767e723e32994a01875"}}
```

**Goal.** A developer reads a runtime, publication, Git-file identity or
private-copy case from the repository it starts with: the named revisions on
trunk, which branches point at which of them, and the checkout and worktree
the production code reads. Today a second file publisher
(`publishCommittedFiles`), `publishBranch` calls placed before the first read, and
`rev-parse`/`get-url` answers fed back as inputs hide those facts. These cases
then explain themselves through the shared repository builder.

**Scope.**

- *One file publisher.* Every `publishCommittedFiles` caller (support
  modules and the E2E stories, sessions, terminals, navigation, Intent and
  observation specs) states its files, ancestors and committer as a
  repository description through the existing `publishCommittedFileHistory`,
  and `publishCommittedFiles` goes. Served-answer routing stays.
- *Declared branch heads.* Where a case points `main` or a story branch at a
  named revision before the first read (`publishBranch`/`publishMain`,
  `update-ref`, or a push of a declared revision), the description states it.
  Extend the repository builder for that demonstrated need. Covers the
  plain-Vitest `observation/` board-claim, branch-read-boundary,
  pin-retention and read-http cases and the `runtime/` committed-origin cases.
  `authenticated-read-verified-branches` still runs on the legacy backend
  runner and belongs to
  [SEED-413's shared GitHub reads story](SEED-413-renovate-dashboard-unit-tests.md#shared-github-reads-and-revision-stream-via-vitest),
  so under the sequencing rule above it waits for that conversion.
- *Git-file identity.* `git-files-identity`'s checkout with a worktree on
  `claude/a` becomes a declared repository and workspace; the worktree's own
  identity, which lets a case write worktree configuration, is declared.
  The `git init` whose recency one case observes stays its action.
- *Fed-back inputs.* `installedCatalogPublication`'s `remote get-url` and
  `rev-parse refs/heads/<ref>`, and `serveOriginBaseCi`'s trunk `rev-parse`,
  read the description's named revision. A locally planted pin fetched into a
  private review copy before a read in the Intent candidates, file-at and
  locations-problems cases is declared when the builder can state it,
  otherwise it stays visible arrangement.

Stay visible: pushes and `publishMain`/`publishBranch` after the server
observed, competing and racing writers, branch deletion, reflog expiry and GC,
loose-object corruption of private copies, `pack-refs`, `switch`, worktree
config writes under proof, the published-main journeys' commits and pushes,
and every read that asserts a result. Run ids that `run-processes` and
`run-process-observation` prove stay explicit. Transport gates
(`heldUploadPack`, `hangingOrigin`), the routing `.gitconfig` of
`fixtureOriginRoute`/`fixtureOriginRefusal`, the recording `git` shim and
`taggedInstallation`'s real release install are harness plumbing, not
described history, and stay. So does the published-main fixture
(`publishedMainFixture.ts`, `publishedMainSource.ts`): almost every caller
publishes a copy of the live product source, an installation the harness
owns, and its `commit`, `publish` and `push` are the journeys' actions. Compare representative construction before and
after under ADR 0010. No production change; no speedup promise.

Excluded: the synchronous published-origin answerer
(`commitPublishedOrigin`, `ancestorRevisions`, `publishes` without a
revision, `publishCommittedBacklog`, `publishGitOriginFailure`). Its callers
already state branch, backlog, files and ancestry as facts. Materializing a
description is asynchronous, and the 2026-12-01 scratch typecheck showed
that awaiting it reaches `fakeGitHub.serve` and `seededProjectPublications`,
about 236 importers, which outweighs replacing a 40-line commit helper
under ADR 0010. Also excluded: Intent, review, story-readiness, done-catalog and board cases that
build history with workspace commits, `storyReviewTrunkCommits`,
`intentStoryWorktree`, `completedStoryPublication`, `storyDependencyFixture`
and similar support (the
[Intent and review sibling](#declare-intent-review-repository-state)); the
launch, session, retained-landing and `startOrigin*` families, and
`catalogProjectOrigin`, built through the start-origin contract.

**Key examples.**

- Given an Intent CI status publication declared with its two trunk
  ancestors and the published files, the status reads the same ancestry; the
  ancestors' SHAs come from the description's named revisions.
- Given a declared origin with `story/one` and `story/misplaced` at `older`
  and `story/two` at `published`, the Board still verifies the branch each
  valid execution claim names, with no `publishBranch` call before the read.
- Given published Taken records declared with their committer
  `Fixture Committer`, each Taken card still credits that human; the
  committer is a stated fact rather than a wrapper default.
- Given a declared checkout with a worktree on `claude/a` at `one`, a
  worktree author change and a commit `two` in the worktree still change the
  settled Git-file identity, and `pack-refs` and `switch` still do not.
- Given an installed catalog project declared at revision `published`, its
  publication answers that revision without asking Git for its URL or ref.

**Safe stopping point.** Each migrated family keeps its assertions,
isolation and cleanup; `publishCommittedFiles` is removed only together with
its last caller.

<a id="declare-intent-review-repository-state"></a>

### Declare Intent and review repository state through MakeMe

**Identity:** SEED-353#declare-intent-review-repository-state
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**For / why.** A developer reads an Intent, review, story-readiness,
done-catalog or board case from its declared history instead of workspace
commit chains, clones and pushes. On 2026-12-01 Terry split this residue off
the runtime and observation story, which the launch and session sibling's
exclusion had named for it.
**Candidates (2026-12-01 scan at f08a8e945, about 75 files).** About 40
backend `intent/` and `review/` specs (for example
`ci-comparison-mounted-taken-branch`, `story-review-completed-merge-side`,
`shared-origin-trunk-required-branch`), 18 E2E Intent, review and stories
specs, and support such as `storyReviewTrunkCommits` (`commitAllAs`, 26
importers), `intentStoryWorktree` (14), `completedStoryPublication`,
`completedStoryVisibleActions`, `storyDependencyFixture`, `storyReadinessCli`
and `projectScopeHistoryFixture`. Incidental `randomUUID()` ids in review
session cases that are not session behavior belong here too. The runtime and
observation story left `recentlyDoneRecords.publishedFiles(facts)`, whose file
map about six done-catalog specs and `recentlyDoneProgressive` wrap back into
a `withRevision`; declaring the facts directly removes that round trip.
**Evaluation.** Declared history preserves each case's topology, authorship,
merges and observed reads; actions after observation stay visible.
**Safe stopping point.** Each migrated family keeps its assertions. Refine
and split further when one plan cannot hold the residue.
