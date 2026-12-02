---
id: SEED-353
status: active
planted: 2026-11-14
planted_during: Terry reviewed Git setup in the file-diff follow-up admission test
trigger_when: selected from the product backlog
scope: fourteen stories (five remaining)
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
| 10 | [Declare Intent CI repository histories through MakeMe](#declare-intent-ci-repository-histories) | Intent CI endpoints, runs and scope timing. |
| 11 | [Declare active Review repository histories through MakeMe](#declare-active-review-repository-histories) | Local and published active Review, including shared refresh. |
| 12 | [Declare completed Review repository histories through MakeMe](#declare-completed-review-repository-histories) | Completed, kept and recorded Review histories and their session links. |
| 13 | [Declare Board readiness repository state through MakeMe](#declare-board-readiness-repository-state) | Board story readiness, plan navigation and supplier agreements. |
| 14 | [Declare Recently done repository state through MakeMe](#declare-recently-done-repository-state) | Recently done records, catalog and progressive Board reads. |

The remaining stories carry the December 1 residue from the runtime and
observation story. Intent CI covers the proof side of Intent's published
source and changes journey. Active Review precedes completed Review to learn
from branch and worktree histories before more complex merge attribution.
Board readiness and Recently done retain independent proof and can wait.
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

<a id="declare-completed-review-repository-histories"></a>

### Declare completed Review repository histories through MakeMe

**Identity:** SEED-353#declare-completed-review-repository-histories
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/941-declare-completed-review-repository-histories/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"8a23802ef4a26aeddab6d7b2fe4529b7be5e51d4aad621946e5f3a362a84d02a","plan":"4423f8a21720f6977b8f0f9e852dd66cca5ae924d438a246071e5b7b45cd6bd2"}}
```

**Goal.** A developer reading a completed Review test can identify the story
commits, incoming trunk, ordered merge parents and the source Review compares,
published or retained. The declared history explains which changes Review
attributes to the story, and the case's session links show their relationship
in its construction.

**Scope.**

- Declare starting state for Done and kept Review: owning merges and their
  resolutions, merge edits and gaps, contribution and attribution against
  later foreign trunk changes, published completions, retained local
  comparisons, missing execution checkouts and last-sync reads. Include
  completion-specific session Review, such as ad-hoc and manual landings,
  kept commits, and session comparisons.
- Migrate setup by the purpose of the observer across backend, browser,
  affected frontend and shared support. Audit `completedStoryVisibleActions`,
  `storyBranchLandedReview`, `admittedSessionCompletion`, `adHocCompletedStory`
  and `keptPublishedStory` per call site. Retain declared builder-based
  histories such as `completedForeignMergeHistory`, and their boundaries.
- Keep capture, recovery, retirement, migration and CLI operations under proof
  as actions. Keep a landing, merge or push the dashboard observes after it
  opens, and Git reads that independently confirm parents, trees or the
  workspace. Real `git merge-tree` output a decomposition consumes remains an
  observation of the declared parents.
- Builders relate session, launch and review references. Explicitly conflicting
  or malformed IDs and real reporting IDs returned by a launch remain visible.
- Active Review, Intent CI, Board readiness and Recently done have separate
  stories. A shared-helper change reaching their callers reverifies those
  callers' existing observations. Changes to Review attribution, capture or
  session behavior are outside this increment.

**Key examples.**

1. Each parent of an owning merge holds story commits the other lacks, and a
   directory rename collides with a trunk profile. The declared base, story
   move, trunk commits and resolved merge show why the conflict stays mixed.
   The known-story-side variant still dismisses the untouched trunk path. A
   later foreign trunk change stays outside the attributed contribution.
2. A Done story's checkout is gone, but its retained capture and published
   completion are both declared. Review selects the comparison it reports
   from those facts. A trunk advance after completion and an offline reopen
   past the last sync keep their current answers. A real landing capture
   remains the action its browser case observes.
3. An ad-hoc session lands manually through a merge, fast-forward or squash.
   The session, launch and review references agree through the fixture,
   without specs generating UUIDs to link them. A landing the dashboard
   observes after the session remains a visible push.

**Safe stopping point.** The merge, retained and published comparison, and
completion-session cases show the history explaining their Review answer, with
their independent observations intact. Compare representative setup before
and after under ADR 0010 before accepting each family.

[Slice plan](../slice-plans/941-declare-completed-review-repository-histories/PLAN.md).

<a id="declare-board-readiness-repository-state"></a>

### Declare Board readiness repository state through MakeMe

**Identity:** SEED-353#declare-board-readiness-repository-state
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/942-declare-board-readiness-repository-state/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"3d97a3f6f4a2e92280d37f5d6b75aec4e7d741b8f009a3931d2822d9cef455dd","plan":"707594bf9c76bc5c7f669e3cac75d5838caef1db8962019426bb5dbcae9f9178"}}
```

**Goal**

A developer maintaining a Board or Start test can read its published backlog,
canonical seed and plan, assessment and supplier agreements directly in the
fixture. The named revisions explain the result that the Board or Start observes
without reconstructing routine file writes, Git commands or setup-only CLI calls.

**Scope**

- Cover Board backlog inspection, readiness and plan progress, queued plan
  navigation, and supplier agreements through Board detail and Start eligibility.
  Keep the assertions on rendered, fetched and startup results independent of
  fixture construction.
- Declare starting membership, files, assessments, agreements and revision
  relationships through existing MakeMe repository data. Preserve exact malformed
  and legacy bytes and the difference between unpublished and published content.
  Keep post-observation publications, real writer behavior under proof and
  independent observations visible at their original boundaries.
- Include the starting supplier data used by story-reference catalog retry.
  The Recently done catalog, runtime transport and Review histories have their
  own stories. This migration carries the existing product behavior and runner
  boundaries.

**Key examples**

1. A published seed and plan hold a Ready assessment and zero recorded complete
   slices. The Board shows that judgment from the pinned revision. Publishing a
   plan with two completed slices updates progress, while changing assessed seed
   content without a fresh review retains the recorded judgment and shows the
   change. A later review clears that indication.
2. A queued story's canonical plan supplies a revision-pinned detail link. A
   subsequent consistent association moves that link, while a conflicting or
   invalid association exposes only supported evidence. Planless, malformed and
   legacy records retain their own outcomes. Keyboard focus follows the supported
   link or returns to the card when the association disappears.
3. A Ready consumer with a waiting supplier cannot Start execution from its
   Backlog card. A published resolution with evidence restores eligibility while
   leaving the recorded assessment intact. A decision-needed agreement remains
   visible with its rationale. If a blocker is published after the card rendered,
   real startup reads the new revision and refuses before claim or native launch.

[Slice plan](../slice-plans/942-declare-board-readiness-repository-state/PLAN.md)

<a id="declare-recently-done-repository-state"></a>

### Declare Recently done repository state through MakeMe

**Identity:** SEED-353#declare-recently-done-repository-state
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/943-declare-recently-done-repository-state/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"e44451fa4942e8f3003dd821058ba1ef83ab99544a1abb7e4e5c42728c75e1a1","plan":"5d98c1a18948d518dfa2f74931648c3aea123443a983d02671fae79874bd1f68"}}
```

**Goal.** A developer reading a Recently done test can trace each card, page
entry or session selection to the declared done records, completion times and
published revision the Board reads. A case that depends on a completion
outside the Board window declares that time instead of rewriting a real
record through Git and the backlog CLI.

**Scope.**

- Audit Done-catalog, progressive Board, review-state, record-gap, latency,
  session, frontend and backend readers by the purpose of the observer. The
  audit at `d5f0ef77a` found these cases already declare done records,
  catalogs and named revisions through MakeMe. Later publications, held
  reads, the unwritable review-state file, real one-shot execution and its
  Git observations remain actions and observations. They keep their current
  arrangement.
- The remaining residue is in the two ad hoc session journeys. The selection
  journey publishes Intent locations and backdates the Done completion past
  the Board window by writing, cataloguing, committing and pushing, then
  reads `main` through `rev-parse`. The review-cue journey also reads the
  revision it serves through `rev-parse`. Declare those publications through
  the existing declared-revision path and take the served revisions from the
  fixture.
- The real ad hoc completion stays. Its record facts, including saved Intent
  coverage, come from that completion. [Completed Review](#declare-completed-review-repository-histories)
  owns how the shared ad hoc completion fixture builds its history.
- Recently done behavior and the shared completion-time helper's other
  callers are outside this increment.

**Key examples.**

1. A retained ad hoc session's Done story is declared on the published trunk
   as completed 40 days ago, with the catalog rebuilt beside it. In
   Development, selecting an older execution session leaves the card hidden.
   Selecting the ad hoc session reveals and selects the card beyond the
   window. Intent still shows the saved coverage and the story's own baseline
   and completion.
2. Confirmed ad hoc and repeated story sessions share Review changes. The page
   is served the trunk revision that the fixture names after completion,
   without reading `main` through Git.
3. A progressive refresh already names revisions A to E and moves trunk after
   each observation. It keeps that arrangement and its held reads.

**Safe stopping point.** Both ad hoc journeys pass with their observations
unchanged. A before/after reading of the selection journey's arrangement
under ADR 0010 accepts the change.

[Slice plan](../slice-plans/943-declare-recently-done-repository-state/PLAN.md).
