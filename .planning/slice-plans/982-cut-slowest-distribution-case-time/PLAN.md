# Cut the slowest Distribution test cases' time

**Identity:** SEED-470#ad-hoc-work

**Source:** [Cut the slowest Distribution test cases' time](../../seeds/SEED-470-ad-hoc-work.md#ad-hoc-work)

## Goal and scope

Make the slowest fifth of Distribution test cases (by case count) much faster
without losing behavioral protection. Work systematically by shared cause,
not case by case. Remove overlapping and redundant cases, and remove dead
production code together with its tests.

Included: the Node test families that hold the slowest 20% of cases (below),
their test fixtures, and production scripts they exercise when a seam must
become directly testable or code is dead. Excluded:
`execution-increment-managed-delivery*` (plan 978 just cut it), the evaluation
shell checks, the CI matrix and shard patterns (SEED-464's one-job story),
skill prose (plan 981), and any product behavior change.

Gates: the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
applies to every failure. A delegated focused proof command starts with
`npm run --silent lint -- --authored &&` (AGENTS.md). Run
`npm run --silent format` before each commit. Apply
[`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) (the
Distribution entry selects it) and the
[testability North Star](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
test support may grow only MakeMe builders; reshape a production seam instead
of adding wrappers. Files stay at or under 250 lines.

## Evidence and baseline

CI proof (lead reader, run 47437320597 attempt 1 at `4a41a89f6`, an ancestor
of `343a49664` with no in-scope change): 647 Distribution files, 1,824 s
summed. Gap: CI records no per-case durations for the 2,250 Node cases, so the
case ranking comes from a requested local profiling run.

Profiling run (2026-12-05, `343a49664`, all of `scripts/test.sh` with
`OPEN_DOUGH_TEST_JOBS=8`, load 4 → 29, case durations from Node's reporter
events): 2,256 cases summed 5,143 s. The slowest 20% (451 cases, each ≥ 4.06 s
under that load) summed 3,609 s, 70% of all case time:

| Family (top-20% cases) | Cases | Summed s |
| --- | ---: | ---: |
| `dough-story-wrap-up` trunk and story closure | 76 | 734 |
| `dough-execute-plan` workspace publication startup and admission | ~75 | ~640 |
| `dough-story-refinement` preparation, Dough Land, one-shot refinement | 53 | 507 |
| `dough-execute-plan` one-shot, fresh increment, completion recovery, freshness, auto-land | ~50 | ~420 |
| `support` supplier visits and local test suite | 50 | 391 |
| `dough-execute-plan` CI integrated state, GitHub request owner, sessions | ~25 | ~190 |
| `dough-land` | 16 | 92 |

Cause (one `trunk-closure-path-exclusion` case timed with Git and Node
process logs, load 8): no idle waits. A case spends ~0.5 s building its
fixture (template copy, two skill installs at ~90 ms), ~0.6 s in installed
`deliver` and ~1.2 s in installed `finish`, about 80 real Git calls in all.
CPU profiles of `finish` show 71% waiting on Git children. The removable cost
is the number of full installed-command journeys: most files run a variant
table of one decision rule through the whole journey, where the rule has a
module contract (for example `parentValidatedExclusion` in
`trunk-closure-path-exclusion.mjs`) that a small real repository proves in
tens of milliseconds.

Focused family baseline (local, before any edit): see Learnings.

Saving worth keeping: a family's summed case time falls by at least a third
in a relative before/after under the same load; smaller differences are
within run-to-run spread observed for these files (unchanged files moved
±30% between load 8 and load 29).

## Outside-in proof

Each family keeps one or two real installed-command journeys for each
distinct route its skill documents; rule variants are proved at the module
contract that decides them, with a real (minimal) repository where Git is
the subject. Each removed case names its surviving proof in Learnings, and
each new direct case fails under a scratch disable of its rule.

## Ordered slices

### 1. Prove slow journey variants at their rules across six families

Type: Structure
Status: done
Proof: each family's focused run passes; each new direct case fails under a
scratch disable of its rule; the full Distribution suite passes; a relative
before/after over the in-scope files under the same command.

Six parallel family passes, each owning disjoint test files: story wrap-up
closure (`tests/skills/dough-story-wrap-up/`); workspace publication
(`workspace-publication*`); refinement and Dough Land
(`tests/skills/dough-story-refinement/`, `tests/skills/dough-land/`);
one-shot, fresh increment, completion recovery, freshness and auto-land; CI
integrated state, GitHub request owner and sessions; support supplier visits,
local suite and the remaining slow files. A shared-fixture experiment
(installing skills into fixtures once per process) was measured first and
rejected. Then measure and record the remaining live candidates in
`.planning/TEST-OPTIMIZATION-CANDIDATES.md`.

### 2. Prove the remaining journey variants at their rules and cover the unproved guards

Type: Structure
Status: done
Proof: each group's focused run passes; each new direct case fails under a
scratch disable of its rule; a relative before/after over the 24 candidate
files under the same command.

The `distribution-remaining-journey-variants` candidate (developer request,
2026-12-05): admission and agent-race/resume workspace publication;
refinement continuation and wrap-up ended-record recovery; supplier
dependency and reconciliation; `ci-mailbox-await` exception cases. Also add
direct cases for the three guards no case catches: the `|| request.retained`
dependency gate, `excludedCompletion`'s exact-evidence guard, and
`laterRegistered`'s tracking check.

Baseline, 2026-12-05 at `1c2e02c68`, load 2–4, same command and scratch
duration reporter as slice 1 over the 24 files: 69 cases summed 98 s,
runner wall 28 s.

## Current decisions

- Prefer deleting a journey case whose regression a surviving journey or a
  direct module case catches over speeding it up.
- Delete production code that no product caller reaches, with its tests.

## Learnings

- Focused family baseline, 2026-12-05 at `17320565e` (before any edit):
  `env -u NO_COLOR -u FORCE_COLOR PATH="/opt/homebrew/bin:$PATH" caffeinate -s -i bash scripts/test.sh <files>`
  over every `.test.mjs` in `tests/skills/{dough-execute-plan,dough-story-wrap-up,dough-story-refinement,dough-land}`
  and `tests/support/{supplier-,local-test-suite}*` (307 files), four job
  slots, load 16 → 8, case durations from a scratch duration reporter:
  runner wall 331 s, 1,294 cases summed 1,256 s. By family (cases, summed s,
  cases over 1 s): wrap-up 82/206/74; workspace publication 120/169/74;
  refinement and Dough Land 126/150/53; one-shot, fresh and recovery
  122/165/74; CI and GitHub request 492/282/68; support supplier and local
  suite 38/88/33; managed delivery (excluded) 58/102/42; other execute-plan
  256/94/19.

- Shared-fixture experiment rejected (2026-12-05, load ~10–20): two skill installs per fixture
  took 127–295 ms filtering each copy, 99–315 ms from a once-filtered copy,
  and 176–259 ms with `COPYFILE_FICLONE`. Per-file copy work dominates, not
  the filter, so a per-process prepared install saves nothing measurable.
- Refinement and Dough Land: 14 full journeys deleted and further
  CLI/Land runs removed inside surviving cases; 15 direct cases added on the
  already-exported `selectAgent` (new `dough-execute-plan/agent-assignments.test.mjs`),
  `workspaceAssignment` and `addressedAssignment`, each failing under a
  scratch disable of its rule. No production change, no dead code found.
  Kept: one or two journeys per announce, continue, abandon, release, handoff,
  session-record and Land route. Live lead: `continuation` case 1 still runs
  `continue` five times; an exported mismatch predicate would save two runs.
- Workspace publication: 37 real-startup cases deleted (and four
  repeated first deliveries and two startup runs inside kept cases); 34
  direct cases on already-exported `readPublishedExecutionSource`,
  `readAdmissionSource`, `startSource().retainedBasis`, `requireOneShotStart`,
  `reviewChangeReceipt`, `classifyOwnership` and `claimProvenance`
  (`execution-source*.test.mjs`, `workspace-publication-ownership.test.mjs`).
  Inventory compactness now compares 200 entries, not 1,500. Kept: one
  journey per published, refused, existing-claim, resumed, real-race,
  plan-link and owned/reused route. Carried gap: the `|| request.retained`
  clause of the dependency gate is caught by neither the old journey nor the
  new case. Live leads: admission files (continuation, admitted-completion,
  owned-draft, admission-recovery, agent-race/resume) remain journeys; a
  push seam in `publishClaimSha`/`publishExactCandidate` would let
  "second remote race" move to the module.
- One-shot, fresh, recovery, freshness, auto-land: installed-command
  journeys ~121 → 52; direct cases on already-exported
  `commitPreparedExecutionIncrement`, `prepareAndDeliverFreshIncrement`,
  `managedIncrementRequestRefusal`, `compareRecord`, `requireOneShotStart`,
  `parkCarriedEdits`/`finishCarry` and `queuedOwnershipGuard`, each failing
  under a scratch disable. `one-shot-escalation-crash.test.mjs` became rows of
  `execution-start-carry.test.mjs`. New MakeMe builder `aFreshPreparation`.
  No dead production code found; fixture options only deleted cases used
  were removed. Kept as necessary: trunk-moves-after-park escalation, both
  recovery resume routes, SIGINT-then-rerun completion recovery (still polls
  50 ms for the observer), the fresh candidate and recovery journeys.
- CI integrated state, GitHub request owner, sessions: 21
  installed-command journeys removed (integrated state 10, default-checkout
  refusal 5, owned main-worktree refusal 2, established session 4); 12
  direct cases added (`default-checkout-selection.test.mjs`,
  `ci-integrated-state-unproved-basis.test.mjs`, `selectOwnedWorkspace`).
  Seam: the request owner's greeting limit reads
  `DOUGH_GITHUB_REQUEST_OWNER_GREETING_MS` beside the existing idle knob
  (unresponsive case 5 s → 1.5 s, silent endpoint case 5 s → 1 s).
  `ci-mailbox-worker-loss` sets the existing terminal-result deadline
  (5.1 s → 0.5 s); `ci-integrated-state-judge-bounds` shares one read-only
  history across its writer-only cases (2.6–4.5 s → under 70 ms each). No
  dead production code found. Kept as necessary: one integrated-state journey
  per provider, the stalled-fetch stop, three real 1 s rate-limit waits in
  `ci-github-acquisition`, the 3.5 s late-start owned call.
- Wrap-up closure: journey/real-worker cases 82 → 42; 35 direct
  cases (`trunk-closure-path-exclusion-evidence.test.mjs`, rewritten
  `trunk-closure-observer-selection.test.mjs` with MakeMe mailboxes and
  injected liveness, completion-gate `receiptPermitsRetirement` and
  `completionRecovery`). Seams: `parentValidatedExclusion` takes an optional
  GitHub Actions reader, `closureObservers` an optional liveness reader;
  defaults unchanged. Deleted files: observer-ended-selection,
  owner-ambient-rerun, pending-completion, observer-selection fixtures. No
  dead production code found. Carried gap: `excludedCompletion`'s "exact
  evidence wins" guard in `ci-mailbox-complete.mjs` was reached only behind
  `parentValidatedExclusion`'s own listing check, so neither the deleted
  journey nor a direct case catches its removal. Live lead: a direct seam for
  `completeFinalClosure`'s "recover only while the worktree exists".
- Support supplier visits, local suite and the remaining slow
  files: supplier journeys cut to one per Trunk finish, Story Branch
  integrate, Land and recovery route; eight installed admission starts
  removed from supplier dependency and reconciliation cases; direct cases on
  `visitOutcome` (exported from `settledVisit`, behavior unchanged),
  `settledVisit`, `visitCurrentConsumers`, `visitSelectedSupplier` and
  `resolveCommitId`. Publisher × location tables in completed-identity and
  misplaced-profile pair each publisher once; the ambiguous-prefix case uses
  two blobs sharing a prefix instead of 1,500; `dashboard-dev-port` resolves
  the Vite config instead of starting a server; the story-branch CI adapter
  test waits on the fake adapter's log instead of 5.5 s and 1 s fixed waits.
  No dead production code found. Carried gap: `laterRegistered`'s "tracking
  holds the revision" check has no case, before or after. Kept as necessary:
  `local-test-suite*` (real multi-process admission), the locked npm installs
  of `execution-worktree-preparation-reuse`, `publication-transport-bound`.
- Measurement, 2026-12-05, same focused command as the baseline
  (four job slots, scratch duration reporter), two pairs: (1) before
  `17320565e` load 16 → 8, after load 4 → 9: runner wall 331 → 238 s, cases
  1,294 → 1,284, summed 1,256 → 886 s, cases over 1 s 437 → 283; (2)
  interleaved, base worktree at `17320565e` load 13 → 8 then the change load
  7 → 7: wall 302 → 221 s, summed 1,143 → 817 s. The untouched managed
  delivery family moved −9% and −17% (load control). The profile's slowest
  20% present in scope: 402 cases summing 820 s before; 261 survive summing
  479 s, and all 203 new or renamed cases sum 62 s. Full Distribution suite
  (`OPEN_DOUGH_TEST_JOBS=8 bash scripts/test.sh`): exit 0, 766 s wall.
- Dead code: a scan of every `Distribution/src` export and script for a
  non-test reference found none unreached; the families' agents found none
  either.
- Refactor pass (fresh agent, `## REFACTOR COMPLETE`): the duplicated
  `materialized` helpers now use the existing `materializeLocalCheckout`; the
  two `one-shot-ownership` direct files merged into
  `one-shot-ownership.test.mjs` with one declared history; `writeTree` made
  module-private. Proof: the ten affected files, 67/67 cases, exit 0. The
  orphaned `ci-background-slow-claim-fixture.mjs` and two unused re-exports
  of `publication-test-fixtures.mjs` were deleted afterwards (consumers
  `publication.test.mjs`, `preparation-publication.test.mjs` pass).
- Per-family keep rule (a third), summed case seconds before → after in
  pair 1 and pair 2: wrap-up 206 → 120 and 203 → 95 (met); one-shot and
  recovery 165 → 89 and 154 → 81 (met); workspace publication 169 → 114
  and 158 → 123; CI and GitHub request 282 → 193 and 220 → 185; refinement
  and Dough Land 150 → 98 and 125 → 112; support 88 → 87 and 99 → 61. Only
  wrap-up and one-shot met the rule in both pairs; the other four met it in
  at most one, within the spread these files show between loads. Their
  journey removals stand on reduced journeys and code, and the remaining
  variants are the recorded `distribution-remaining-journey-variants`
  candidate.
- Slice 2, continuation, ended record and await: continuation case 1 runs
  installed `continue` three times, not five (mismatch refusals moved to
  direct cases on the new pure `heldAsExpected` in
  `preparation-assignment-ownership.mjs`); the ended-record file keeps one
  journey (lost coverage now a direct `completeFinalClosure` case); await
  exception cases run one CLI process instead of five (in-process
  `awaitRevision`, injected `sleep` for the discovery advisory); one
  duplicate `complete-revision` CLI case deleted. Guards now covered:
  `excludedCompletion`'s exact-evidence guard
  (`ci-mailbox-complete-retain-cases.mjs`) and `laterRegistered`'s tracking
  check (`supplier-trunk-closure-visit-settlement.test.mjs`). Live lead:
  `ci-mailbox-complete-unresolved-cases.mjs` starts real observers only to
  fabricate unreadable or unavailable states.
- Slice 2, supplier dependency and reconciliation: installed-command journeys
  10 → 5 (resolve, planless completion, correction, reconciliation, refusal),
  about 25 resolve/read/record CLI runs removed inside them, and the shared
  fixture writes agreements with the product writer. `resolveDependency` now
  composes two exported parts, `judgedDependency` and `resolvedAgreement`
  (behavior and refusal order unchanged); 22 direct cases
  (`supplier-dependency-agreement.test.mjs`, `supplier-completion-evidence.test.mjs`
  over one shared read-only history). Correction-refusal, correction-satisfied,
  correction-readiness and reconciliation-refusal files deleted, each row
  mapped to a direct case or an existing story-dependencies test. Known
  untested CLI refusals: `--plan` disagreement, unreadable preparation and
  unreadable planless evidence.
- Slice 2, admission and agent journeys: 37 journey cases → 21 journeys plus
  the in-process authority check; the old ten-start refusal loop runs two
  starts; continuation case 1 lost five startup runs. 32 direct cases on
  `reconcileStory`/`reconcilePlan`, `readAdmissionSource`,
  `withdrawPublishedDrafts` (now exported, behavior unchanged),
  `readPublishedExecutionSource`, `creditDeveloper` and `claimReceiptAgent`.
  The `|| request.retained` gate is now caught by the Taken row of
  `execution-source-eligibility.test.mjs`. Kept as necessary: the three real
  push-hold races in `startup-agent-race` (the rename-or-keep decision in
  `reselectClaimAgent` needs workspace and `onto` state), the only
  `--retry-admission` journey, and cross-skill admitted completion.
- Slice 2 measurement, 2026-12-05, base worktree at `1c2e02c68` interleaved
  with the change, same runner and scratch duration reporter, over the 24
  candidate files plus every direct-test file this slice added or extended
  (28 files at base, 32 after), load 3–8: runner wall 27 → 17 s, 33 → 23 s,
  28 → 18 s; in the third pair cases 108 → 141, summed 102.8 → 64.9 s,
  cases over 1 s 46 → 25.

## Execution complete

Product advice: Keep SEED-464 "Run Distribution tests in one fast CI job"
next in the queue as it stands. Across both slices the targeted journeys
moved their rule variants to direct module cases; the full local suite
dropped from 766 s to 695 s at eight jobs, a comparison made under
different load. The live remaining leads are the recorded
`distribution-observer-and-race-journeys` candidate, small enough for a
later optimization pass rather than a queued story. CI keeps no per-case
durations, so every test-time story needs a local profiling run first;
recording case durations in CI proof stays a hypothesis to weigh, not a
queued story.
