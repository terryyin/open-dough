---
id: SEED-353
status: active
planted: 2026-11-14
planted_during: Terry reviewed Git setup in the file-diff follow-up admission test
trigger_when: selected from the product backlog
scope: fourteen stories (six remaining)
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
| 9 | [Declare Intent source and story-change histories through MakeMe](#declare-intent-review-repository-state) | Authenticated Intent sources and selected-story file changes. |
| 10 | [Declare Intent CI repository histories through MakeMe](#declare-intent-ci-repository-histories) | Intent CI endpoints, runs and scope timing. |
| 11 | [Declare active Review repository histories through MakeMe](#declare-active-review-repository-histories) | Local and published active Review, including shared refresh. |
| 12 | [Declare completed Review repository histories through MakeMe](#declare-completed-review-repository-histories) | Completed, kept and recorded Review histories and their session links. |
| 13 | [Declare Board readiness repository state through MakeMe](#declare-board-readiness-repository-state) | Board story readiness, plan navigation and supplier agreements. |
| 14 | [Declare Recently done repository state through MakeMe](#declare-recently-done-repository-state) | Recently done records, catalog and progressive Board reads. |

The December 1 residue from the runtime and observation story is preserved
across these six stories. Intent source and changes goes first because its
fixtures directly express the Purpose a developer reads. Intent CI follows for
the proof side of that journey. Active Review precedes completed Review to learn
from branch and worktree histories before more complex merge attribution.
Board readiness and Recently done retain independent proof and can wait.
Shared materializers and fixture imports do not create a start dependency.

The December 1 scan at `f08a8e945` identified about 75 candidate files across
these families. The selected story checks the current state at `0fde63aa7`.
Some candidates now already declare their facts, and some Git calls are
observations or actions. Each receiving story audits remaining direct and
indirect setup by the purpose of the observer. The root test directories and
the earlier runtime, launch and retained landing work establish that boundary.
Keep existing assertions and close each family independently. Stop and reassess
a story whose discovered residue exceeds its slice budget.

## Existing solution and evidence

Extend the [repository builder](../../Distribution/tests/support/repositoryTestData.mjs) and its [materializer](../../Distribution/tests/support/repository-fixture.mjs) directly as MakeMe data builders rather than adding or expanding wrappers in `dashboard/test-support/`. Another framework, renamed imperative helpers or doing nothing retains the duplication.

The 2026-11-15 scan at `d25751dd51970273d7e5622b21cb66209a14e083` found 104 candidate specs (50 backend, 44 E2E, 10 integrated), matching `git`, `commitAll`, `commitAllAs`, `writeAt` calls or `randomUUID`. Actions/observations are included; differently named indirect setup is omitted. Eight repository checks passed. Neither establishes a full migration or speedup.

<a id="declare-intent-review-repository-state"></a>

### Declare Intent source and story-change histories through MakeMe

**Identity:** SEED-353#declare-intent-review-repository-state
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/938-declare-intent-review-repository-state/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"704a6ded2be8dec9f0a85179282460db3b8bf868f30079541b9f222a636b25b6","plan":"941cf981adb324dac3eaf4e28294c0f3a34ca34bc9787f0ea697b40fde9026bf"}}
```

**Goal.** A developer reading an Intent source or story-file test can see which
published revision and story change the case exercises, including the author,
locations, removed paths and compared trees. The case explains the Purpose or
diff the dashboard is expected to show.

**Scope.**

- Declare the starting repository for authenticated Intent candidates,
  locations, file-at and inventory reads and their scoped project-browse
  cases. Preserve cold, warm, Board-confirmed, excluded and unreadable pins
  and their independent remote-operation and exact-content checks.
- Declare Taken branch source, claim and authored changes, including moves
  across location boundaries. Declare Done story source, completion and
  later trunk as named revisions where they are starting conditions.
- Keep workspace activity, corruption, shallow boundaries, later
  publications and follow-up launches visible when the case observes them.
  An independent Git read that establishes the expected answer stays an
  observation. Use release, routing and transport fixtures according to the
  case's boundary.
- Migrate affected setup in backend, browser, frontend and shared consumers by
  scenario purpose. Leave CI proof, Review-specific history, Board readiness
  and Recently done state to their linked stories. Retain already declarative
  histories, the runner cutover and synchronous fake GitHub publication contract.

**Key examples.**

1. An older confirmed tree and a newer trunk carry different test text and
   settings. An authenticated Intent read returns the older pin's exact
   bytes and selection. An unpublished pin is refused, and a failed or warm
   read keeps its distinct transport and response observation.
2. A Taken claim and published branch declare a changed spec, an added spec,
   a removal and renames into, out of and between locations. Opening Intent
   shows each renamed file once at its destination, keeps deletions at their
   removed paths and shows the same changed-file diff as Review changes.
3. A Done story's completion and a later trunk revision differ. Selecting
   the Done story shows its completion comparison, and browsing a file
   reads the correct source revision even when locations are absent. A
   follow-up retains its exact reviewed line, file or comparison target.

**Safe stopping point.** The named source, Taken and Done Intent example
families read from declared state with their previous assertions green.
A developer can compare the setup before and after without waiting for
CI, Review or Board fixture work.

<a id="declare-intent-ci-repository-histories"></a>

### Declare Intent CI repository histories through MakeMe

**Identity:** SEED-353#declare-intent-ci-repository-histories
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/939-declare-intent-ci-repository-histories/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"4c7ed13d935a4298e695594cb14457fe89488820d6557f017717edf47878ee16","plan":"3ee10e2ee82f53d4d3411faf95f97439572ca35fa0ee456cab47276851dc97d4"}}
```

**Goal.** A developer reading an Intent CI test can identify the published
revision, claim, comparison range or build the case reads. Named starting
revisions make the requested answer and its proof provenance traceable from
the setup and assertions.

**Scope.**

- Declare starting state for Intent CI status and comparison, build and
  attempt provenance, retained landings and prior executions, and project,
  folder and file timing history. Relate provider results and kept proof to
  named revisions where Git-backed order, ancestry or selected refs explain
  the answer.
- Migrate setup by the purpose of the observer across backend, browser,
  affected frontend and shared support. Retain existing declarative evidence
  and response-only tests at their current boundaries. Keep authenticated
  reads, request counts, independent Git observations and proof assertions.
- Keep starts, build collection, reruns, origin loss, interleaved publication
  and post-read ref changes visible when the case evaluates them. Preserve
  the dashboard's distinction between published refs, local activity and
  collected or pending results.
- Intent source and story-file changes, Review-specific histories, Board
  readiness and Recently done have separate stories. Backend runner cleanup
  and changes to CI selection, collection or display behavior are outside
  this increment.

**Key examples.**

1. A Taken claim names a branch outside the Board's watch. The authenticated
   comparison and selected range use the claim parent and branch head from the
   answering check. The existing move, deletion and rename-during-check cases
   still distinguish their different branch and verification results.
2. A Done comparison has a named completion and a different verified trunk
   head. Status, comparison and retained-history reads identify the correct
   revision, run and attempt, including when the execution checkout is gone.
   Prior-build selection keeps revision order when timestamps tie, and a
   later arrival or rerun retains its distinct provenance.
3. Project timing starts with collected builds for named trunk revisions.
   Opening a scope shows the applicable project, folder or file history.
   When a later trunk head is published and observed without a collected
   result, it shows as unmeasured while the earlier measurements remain.

**Safe stopping point.** The status, endpoint, provenance and scope timing
cases show the revisions that explain their results, with their existing
observations intact. Compare representative setup before and after under ADR
0010 before accepting the change.

[Slice plan](../slice-plans/939-declare-intent-ci-repository-histories/PLAN.md).

<a id="declare-active-review-repository-histories"></a>

### Declare active Review repository histories through MakeMe

**Identity:** SEED-353#declare-active-review-repository-histories
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**For / why.** A developer can tell which local and published work a Review case includes by reading the authored commits, branch heads and worktree state in its fixture.

**Boundary.** Open or Taken Review, pending and offline reads, shared Board and Review refresh, and active session review where a repository precondition is the residue. Completed Review has its own story.

**Evaluation and safe stopping point.** The declared starting state explains
the maintained results this family owns. The checks that observe those results
remain independently evaluable even if the other fixture stories wait.

[Mapped slices](../slice-plans/940-declare-active-review-repository-histories/PLAN.md) await refinement.

<a id="declare-completed-review-repository-histories"></a>

### Declare completed Review repository histories through MakeMe

**Identity:** SEED-353#declare-completed-review-repository-histories
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**For / why.** A developer can read the completed repository's ownership, merges and capture provenance from its declared inputs and see which changes Review attributes to the story.

**Boundary.** Completed or kept Review, published and retained local comparison sources, merged contributions and completion-specific review sessions. Leave capture, migration and CLI operations under proof visible.

**Evaluation and safe stopping point.** The declared starting state explains
the maintained results this family owns. The checks that observe those results
remain independently evaluable even if the other fixture stories wait.

[Mapped slices](../slice-plans/941-declare-completed-review-repository-histories/PLAN.md) await refinement.

<a id="declare-board-readiness-repository-state"></a>

### Declare Board readiness repository state through MakeMe

**Identity:** SEED-353#declare-board-readiness-repository-state
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**For / why.** A developer can read a Board case's seed, plan, recorded readiness basis and supplier agreements from the fixture and see how those facts affect the displayed story.

**Boundary.** Board backlog inspection, queued plan navigation, readiness and dependencies, including start eligibility reads. Recently done catalog and runtime transport have separate ownership.

**Evaluation and safe stopping point.** The declared starting state explains
the maintained results this family owns. The checks that observe those results
remain independently evaluable even if the other fixture stories wait.

[Mapped slices](../slice-plans/942-declare-board-readiness-repository-state/PLAN.md) await refinement.

<a id="declare-recently-done-repository-state"></a>

### Declare Recently done repository state through MakeMe

**Identity:** SEED-353#declare-recently-done-repository-state
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**For / why.** A developer can trace a Recently done card, page or session selection to the declared completion records and timestamps in the repository.

**Boundary.** Done-catalog and progressive Board repository setup, including affected story, navigation, session and frontend readers. Keep malformed bytes, latency boundaries and later publication when the reader observes them.

**Evaluation and safe stopping point.** The declared starting state explains
the maintained results this family owns. The checks that observe those results
remain independently evaluable even if the other fixture stories wait.

[Mapped slices](../slice-plans/943-declare-recently-done-repository-state/PLAN.md) await refinement.
