---
id: SEED-353
status: active
planted: 2026-11-14
planted_during: Terry reviewed Git setup in the file-diff follow-up admission test
trigger_when: selected from the product backlog
scope: fourteen original stories and an Intent CI correction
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
| 11 | [Declare active Review repository histories through MakeMe](#declare-active-review-repository-histories) | Local and published active Review, including shared refresh. |

Active Review carries the remaining December 1 residue from the runtime and
observation story.
Shared materializers and fixture imports do not create a start dependency.

The December 1 scan at `f08a8e945` identified about 75 candidate files across
the original set of families. Some candidates already declare their facts,
and some Git calls are observations or actions. Each receiving story audits
remaining direct and indirect setup by the purpose of the observer. The root
test directories and the earlier runtime, launch and retained landing work
establish that boundary.
Keep existing assertions and close each family independently. Stop and reassess
a story whose discovered residue exceeds its slice budget.

## Existing solution and evidence

Extend the [repository builder](../../Distribution/tests/support/repositoryTestData.mjs) and its [materializer](../../Distribution/tests/support/repository-fixture.mjs) directly as MakeMe data builders rather than adding or expanding wrappers in `dashboard/test-support/`. Another framework, renamed imperative helpers or doing nothing retains the duplication.

The 2026-11-15 scan at `d25751dd51970273d7e5622b21cb66209a14e083` found 104 candidate specs (50 backend, 44 E2E, 10 integrated), matching `git`, `commitAll`, `commitAllAs`, `writeAt` calls or `randomUUID`. Actions/observations are included; differently named indirect setup is omitted. Eight repository checks passed. Neither establishes a full migration or speedup.

<a id="declare-active-review-repository-histories"></a>

### Declare active Review repository histories through MakeMe

**Identity:** SEED-353#declare-active-review-repository-histories
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/940-declare-active-review-repository-histories/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"e0b0945f37f3a2775cfa8047a6331d88538c69a88e014b6ca6dc5289982b0142","plan":"4c208014c776dd2c6a58a227bc1b40c765efa65392d7235638d6032a18cb6b4e"}}
```

**Goal.** Developers maintaining open or Taken Review tests can tell which
changes a review should show by reading the fixture's commits, authors,
branch heads, worktree state and comparison points. They can change a case's
starting history without reconstructing the sequence of Git operations.

**Scope.** Audit direct and indirect Git arrangement for open and Taken
Review, its file and result reads, pending and offline reads, shared Board
and Review refresh, and sessions reviewed without a story completion. Use
MakeMe for starting facts and keep the independent assertions and the events
they observe, including first publication, concurrent writers and origin
failure or recovery. Keep local and published state distinct. The migration
can stand on its own while the sibling stories wait. Completed Review owns
Done and kept comparisons, including file follow-up from Done. Intent CI and
Board-only readiness and Recently done fixtures have their own stories.

**Key examples**

- A declared Trunk claim and a worktree-only first commit open to an empty
  published review. Pushing that commit and refreshing reveals its file. In
  an interleaved published history, Review attributes the agent's changes
  and identifies lines another writer rewrote.
- A selected open story's comparison has a declared base and candidate.
  Opening Review shows the renamed path and exact file text. Changing cards
  while an answer is held still opens the selected story's comparison.
- A published Taken branch has a declared head, and Board and Review refresh
  together. When the branch moves mid-transfer, Review keeps the former
  readable comparison with its sync notice. A file read at a verified pair
  stays pinned even when origin advances or becomes unreachable.
- A cold Taken Review requests initial sync. After a successful sync, an
  offline reopen shows the last readable comparison and confirmation time.
  A fresh check after reconnection can advance the comparison and clear the
  notice.
- A published session record on the confirmed trunk names a comparison
  independently of current trunk. Review opens that recorded range. A file
  read for a session published after the confirmation refuses without a
  remote read.

[Slice plan](../slice-plans/940-declare-active-review-repository-histories/PLAN.md).

<a id="use-intent-ci-fixtures-directly"></a>

### Use Intent CI fixtures directly

**Identity:** SEED-353#use-intent-ci-fixtures-directly
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/949-use-intent-ci-fixtures-directly/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"5fb3192b464a58fe892bd4c9a882587daef4a2bbd6ff3992c74c601fa66fb4a0","plan":"77230bc8520a20e23588458a17568e0c6576c80b63a4520e7f3630cc88b8ff52"}}
```

**Goal.** Developers reading the collected-scope and Taken comparisons can
follow named revisions and the workspace directly to their existing fixture
entry points.

**Scope.** Remove the scoped serving and Taken workspace pass-through helpers.
Preserve the declared histories, collection and publication actions, and the
independent service and browser observations.

[Slice plan](../slice-plans/949-use-intent-ci-fixtures-directly/PLAN.md).
