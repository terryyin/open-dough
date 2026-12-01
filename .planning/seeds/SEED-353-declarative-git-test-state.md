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
- Apply selected MakeMe conventions, the installed [test boundary rule](../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary), the [Architectural North Star](../NORTH-STAR.md), [ADR 0002's direct domain mapping](../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution) and [ADR 0008's published/local distinction](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state). Test support holds only MakeMe data builders and `e2e/` page objects: add zero new wrappers to `test-support`, remove indirect `dashboard/test-support/` setup wrappers, HTTP boundary helpers and re-export shims (scoped runtime/observation wrappers), and sequence after [`SEED-413`](SEED-413-renovate-dashboard-unit-tests.md) so plain-Vitest unit specs are not rewritten twice.

Under [ADR 0010](../../docs/adrs/0010-definition-of-improvement-accepted.md), compare representative cases before/after. Keep readable construction only when its benefit justifies builder complexity without weaker proof, lost isolation or eager preparation. No speedup is promised; claim one only if measured. Each plan carries the shared [failure policy](../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Allocation, order and preparation

| Order | Receiving story | Original promises and scenario ownership |
| --- | --- | --- |
| 9 | [Declare Intent and review repository state through MakeMe](#declare-intent-review-repository-state) | Intent, review, readiness, done-catalog and board residue split from the runtime and observation story on 2026-12-01. |

Queue order: Intent aligns with the backlog's Purpose/proof direction; review increases topology risk; delivery, launches and runtime follow. Preserve unrelated order and Taken ownership. Shared code creates no blocking dependency; each outcome remains useful if later work is cancelled.

Each story resumes through story refinement; no mapped original slices require provisional plans. Indirect setup and defaults belong to the receiving scenario purpose, including newly discovered candidates. No general S/M/L bands are established (SEED-345's concern host workflows), so none are invented. Completed histories and runtime isolation have broader setup risk.

## Existing solution and evidence

Extend the [repository builder](../../Distribution/tests/support/repositoryTestData.mjs) and its [materializer](../../Distribution/tests/support/repository-fixture.mjs) directly as MakeMe data builders rather than adding or expanding wrappers in `dashboard/test-support/`. Another framework, renamed imperative helpers or doing nothing retains the duplication.

The 2026-11-15 scan at `d25751dd51970273d7e5622b21cb66209a14e083` found 104 candidate specs (50 backend, 44 E2E, 10 integrated), matching `git`, `commitAll`, `commitAllAs`, `writeAt` calls or `randomUUID`. Actions/observations are included; differently named indirect setup is omitted. Eight repository checks passed. Neither establishes a full migration or speedup.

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
