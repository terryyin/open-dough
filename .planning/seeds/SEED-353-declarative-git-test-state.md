---
id: SEED-353
status: active
planted: 2026-11-14
planted_during: Terry reviewed Git setup in the file-diff follow-up admission test
trigger_when: selected from the product backlog
scope: eight stories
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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**For / why.** A developer reads other launch/start/continuation/follow-up and
session-association cases from their repository and related-record facts. Include
remaining incidental UUID defaults, ambiguous/competing histories and shared setup.
Two overlaps are left for this story to weigh as it migrates their callers:
`withCapturedLanding` beside `withLanding(builder)`, and the installation
re-exports `startOriginPreparation.ts` keeps for its importers.
**Evaluation.** Named initial history and internally related IDs retain the same
launch, continuation and session-association/refusal results; actual starts and
returned reporting contexts stay the evidence where their behavior is under proof.
**Safe stopping point.** Launch/session setup is declarative with no change to
host, local-session or published-assignment meanings.

<a id="declare-runtime-observation-repository-state"></a>

### Declare runtime and observation repository state through MakeMe

**Identity:** SEED-353#declare-runtime-observation-repository-state
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**For / why.** A developer can read runtime/source/publication, Git-file identity,
process and fixture-isolation scenarios from their starting facts. Include scoped
runtime/observation helpers and differently named indirect repository construction.
**Evaluation.** Declared starting state preserves publication/source selection and
independent identity/process observations. Isolation cases still mutate, publish,
corrupt and clean private copies as their visible actions and observe peers.
**Safe stopping point.** Runtime/observation construction is readable with sharing,
cleanup and mutation proof intact. Check direct and indirect candidates across the
original roots against this allocation; migrate this story's residue and retain
other unfinished stories' obligations rather than claiming them complete.
