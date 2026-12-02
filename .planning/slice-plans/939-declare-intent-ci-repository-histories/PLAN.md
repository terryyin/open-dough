# Declare Intent CI repository histories through MakeMe

**Identity:** SEED-353#declare-intent-ci-repository-histories
**Source:** [Declare Intent CI repository histories through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-intent-ci-repository-histories)

## Goal and scope

Make the repository arrangement behind an Intent CI answer readable from the
named revision, story claim, selected range, run or attempt in the case. Cover
status, Taken and Done comparisons, build and retained-history provenance, and
project, folder and file timing. Preserve the current answers, failure and
recovery cases, and independent assertions. The source defines the three key
examples and the scope limits.

Audit by scenario purpose and trace shared consumers across backend, E2E,
affected frontend and test support. Direct Git calls are a starting inventory.
When a consumer uses only an existing declarative input, fake provider response,
or mounted view, retain its test boundary. Intent source and changed files,
Review, Board readiness and Recently done retain their own delivery and proof.
Reverify their callers if a shared fixture change reaches them.

## Current decisions

- Reuse [RepositoryBuilder](../../../Distribution/tests/support/repositoryTestData.mjs)
  and the [repository materializer](../../../Distribution/tests/support/repository-fixture.mjs)
  for named revisions, files, refs, authors and ancestry. The shared
  [start origin](../../../dashboard/test-support/support/startOrigin.ts) consumes
  repository descriptions and returns revision names. Keep private mutable copies
  and on-demand prepared origins. A live Take can continue to use the returned
  claim and branch. Pre-existing claims can use the current repository revision
  facts and [Take revision](../../../Distribution/tests/support/queued-repository.mjs).
- Reuse the committed-origin and fake GitHub boundaries for provider data.
  Use the existing MakeMe CI run, revision run, proof, launch landing and
  landed history builders where their facts are the input. The starting history
  owns ordering and named Git revisions. Existing cases driven by a real
  publication or collector use its returned revisions and independently observe
  the result. Keep a Git read when it confirms the ref or order under proof.
- The comparable stories and the project timing fixture already have named
  revision and proof data. Move the remaining procedural setup to the consumer
  declaration as each case allows, and remove only the setup layers it displaces.
  Keep the serving and observation at the existing harness, product or page
  boundary. Cross-story callers of the Done/summary fixtures, such as published
  range/source, story-becomes-Done and Recently done sessions, each retain their
  existing observation if reached by a change.
- Keep backend proof on Vitest. At the published Take, `631217f17` had
  completed the backend runner cutover and `b8823f309` had retired the legacy
  landed CI lifetime entry. The Intent source sibling had already declared
  several shared histories. Use the surviving consumers on the current
  checkout for proof selection.
- [North Star: Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  keeps the authenticated routed comparison and status cases on the shared
  published boundary. [North Star: Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  keeps setup declarative and request and provider effects observable through
  existing entry points. [North Star: Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  keeps Node Vitest, mounted frontend Vitest and browser proof in their current
  tiers. Where affected browser or mounted cases already act through retrying
  UI observations, preserve [North Star: Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows).
- [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
  maps repository and CI facts directly into test input. [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
  keeps published revisions separate from workspaces and recorded CI evidence.
  [ADR 0010, Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md#decision)
  supplies the comparison against the pre-change cases. After each affected
  family, compare representative setup and its independent result at matching
  selection. Check whether claim or revision relationships take fewer setup
  steps to reconstruct, where any complexity moved, and whether isolation
  and proof stayed intact. Make a speed claim only with comparable measurements.

## Decisive premises

The approach uses existing declaration and materialization contracts. The
observations below establish the current proof routes and results in this
preparation checkout. They do not establish that a future fixture change works.
Run changed consumers and their still-independent observations during execution.

- **Authenticated backend routes and revision order (slices 1–3 and 5).**
  At `93a2d7466` with the lockfile-installed Vitest on Node 24, the command
  below passed 10 cases across five specs in 17.22 s. It reached the held
  status refresh and refusal, the off-watch Taken endpoint and range with move,
  delete and claim-rename variants, the Done comparison and range with the
  checkout absent, and the retained-history order with offline origin and tied
  or missing revisions. These are current results for those five specs.
  Follow-on adapter and provider variants are covered by the slices that own
  them.

  ```sh
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:backend -- intent/intent-ci-status-shared-refresh.spec.ts intent/ci-comparison-mounted-taken-branch.spec.ts intent/ci-comparison-mounted-review.spec.ts intent/ci-history-mounted-review.spec.ts intent/ci-prior-build-revision-order.spec.ts --workers=2
  ```

- **Browser comparison, provenance and timing (slices 2–7).** At the same
  revision, the Chromium proof record reported 11 selected cases and strict
  pass in 40.63 s. It reached Taken and Done comparisons, an adapter planning-only
  skip, the later build after cancellation, represented landing versus
  measured build, the project bookmark and unmeasured refresh, and collected
  folder/file timing and gaps. Other variants are selected during execution
  by the changed consumers.

  ```sh
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=/tmp/dough-939-proof.B4f6bY/e2e.json caffeinate -s -i npm run --silent test:e2e -- intent/intent-ci-comparison-taken.spec.ts intent/intent-ci-comparison.spec.ts intent/intent-ci-comparison-adapter-planning-skip.spec.ts intent/intent-ci-comparison-cancelled-landing.spec.ts intent/intent-ci-done-prior-provenance.spec.ts intent/intent-project-scope-timing-history.spec.ts intent/intent-project-scope-timing-refresh.spec.ts intent/intent-scope-collected-file-timing-history.spec.ts intent/intent-scope-collected-file-timing-gaps.spec.ts --workers=2
  ```

- **Declared Git facts (shared across the slices).** At the same revision,
  `node --test Distribution/tests/support/repository-fixture.test.mjs Distribution/tests/support/repository-history-reads.test.mjs`
  passed 11 checks in 2.57 s. Independent Git reads confirmed earlier trunk
  and off-trunk heads in materialized copies, and published authors, ordered
  parents, profile bytes and ancestry. The fixture checks also confirmed
  that copied workspaces keep their own operational identities.

## Execution context

- Story Branch Mode, publisher `dashboard-territory.local-open-dough`, agent
  Tsukasa-chan. The owned worktree is
  `/Users/terryyin/git/open-dough/.worktrees/declare-intent-ci-repository-histories-through-m`.
  Its creation record names this story at `67393c3d96e63ad5dac2b7887155d4ac3f6def75`.
  The local integration checkout is `/Users/terryyin/git/open-dough`.
- The Take `53e5e9909e29760124dee18ed4d9dd24fd6bb95f` was confirmed on both
  `origin/main` and `origin/codex/declare-intent-ci-repository-histories-through-m`.
  Increments go to the execution branch. Closure integrates `origin/main`.
  The recorded readiness basis showed changes since review. The selected
  Goal, Scope and key examples still align with the plan.
- Codex coordinator `tsukasa-8dfe5da6` watches `terryyin/open-dough`'s
  execution branch with Actions workflow `ci.yml`. Stream directory
  `/tmp/dough-ci-501/watch-gvVuLa`, cell `g27:9`, session `28912`, PID `88867`.

## Ordered slices

### 1. Read status at the declared published revision

Type: Behavior
Status: done
Estimate: 10–15 active minutes

Declare the routed status case's starting trunk, story branch or recorded
revision when Git determines the answer. Use provider data for the run on that
revision. Retain the held refresh and the kept or malformed requests that
observe fetch and provider calls. Keep a live push or rerun where the status
case exercises its effect.

Proof: Start with [shared status refresh](../../../dashboard/backend-tests/intent/intent-ci-status-shared-refresh.spec.ts)
and check the branch and read-boundary backend cases when their arrangement
is reached. Compare the exact answered revision and the independent
advertisement, transfer and provider request assertions. Trace through
`intent-ci-status*` browser and mounted callers and run the ones consuming a
changed input. Response-only mount data stays local to the view.

Accepted proof: five cases passed across the three authenticated backend
specs. `trunkCiHistory` names the login build, docs revision and published
head in the same fixture. The status and Board assertions still check their
respective revisions and exact transport and provider counts. The off-watch
case retains the real fix push, deletion and offline origin. Browser and
mounted frontend consumers saw the same inputs. Independent refactor review
kept the proof unchanged. The literal command and observations are retained
in the worktree evidence under `status-1-return.md` and `status-1.log.run.json`.

### 2. Compare the claim and branch from the answering check

Type: Behavior
Status: done
Estimate: 15 active minutes

Declare the pre-read claim, trunk and branch heads for Taken comparison.
Reuse the planning-before-claim and Take revision facts where applicable.
Keep publication between checks, held upload-pack release, branch deletion
and rerun arrival at the points the comparison observes. The already
247-line mounted Taken spec can keep its shared setup legible by removing
procedural preconditions. If it needs a cohesive split, keep the static
endpoint and range cases together, and put interleaved or subsequent
branch transitions with their distinct observation.

Proof: [Mounted Taken branch](../../../dashboard/backend-tests/intent/ci-comparison-mounted-taken-branch.spec.ts),
[Actions Taken comparison](../../../e2e/intent/intent-ci-comparison-taken.spec.ts)
and [adapter Taken comparison](../../../e2e/intent/intent-ci-comparison-adapter-taken.spec.ts)
retain the claim-parent and endpoint checks, range, off-watch coverage,
move/delete/rename verdicts and provider identity. Include other consumers of
`storyCiComparisonTakenFixture` whose starting facts change.

Accepted proof: the named graph joins the built baseline, claim parent,
Take, off-watch trunk and actual published branch head. The mounted cases
assert exact endpoints and range, four upload-pack calls, the moved branch's
rerun, published deletion and a rename during the held advertisement. The
Actions and adapter browser cases retain their live pushes and request
assertions. Independent refactoring rechecked those three Chromium cases,
five mounted cases, five start-origin parent and branch cases, and eleven
Distribution repository checks. All passed. Commands and observations are
under `taken-2-return.md` and `taken-2-refactor-*.log.run.json` in the worktree
evidence.

### 3. Read Done endpoints at the verified trunk

Type: Behavior
Status: done
Estimate: 15 active minutes

Declare a Done story's baseline, comparison end, recorded completion and
verified trunk as the named starting facts that apply to each case. Reuse
the existing completion and published-endpoint builders. Preserve distinct
completion versus earlier code landing, selected ranges, absent checkout,
and any subsequent trunk movement under the observation. Keep actual closure
or publication steps where the case drives that transition.

Proof: [Mounted Done comparison](../../../dashboard/backend-tests/intent/ci-comparison-mounted-review.spec.ts),
[Actions Done comparison](../../../e2e/intent/intent-ci-comparison.spec.ts)
and [Done endpoint readiness](../../../e2e/intent/intent-ci-done-endpoint-readiness.spec.ts)
observe the answered range, verified trunk and matching revision. Trace
`completeComparedStoryHistory`, `publishComparedHistory` and the Done/summary
repository helpers to consumers in source, session and Recently done journeys.
Run reached callers to preserve their distinct observations.

Six backend cases and five Chromium cases passed. The mounted Done case
resolves the baseline, branch completion, recorded completion and later main
from one declaration. Its Board reply confirms the later trunk while the
comparison returns the earlier completion, exact range and landed rerun with
two upload-pack calls. The worker keeps the declared history and each private
copy supplies its own revision names. The browser cases retain shallow-history
recovery, the no-checkout comparison, retained prior builds and retries.
Source, session and Recently done callers use separate, unchanged inputs.
The worktree evidence retains the commands and observations in
`done-3-return.md` and the `done-3-refactor` run records.

### 4. Tie comparison build evidence to a named revision and attempt

Type: Behavior
Status: done
Estimate: 15 active minutes

Relate comparison runs and proof to the baseline, branch, or landing
revision named by the case. Only migrate remaining setup. The delivered
[comparison endpoints proof](../../../dashboard/backend-tests/intent/ci-comparison-published-endpoints.spec.ts)
and revision-evidence builders already cover part of this territory. Preserve
the distinction between exact, ancestor, equivalent or later build and
unavailable results. Keep retries, replacement attempts and collection visible
where their arrival changes the outcome.

Proof: Run reached backend comparison cases and the E2E adapter, planning
skip, missing-run, pending-proof, cancelled-landing or retry cases that
consume the changed facts. Keep their run IDs, attempts, selection reasons,
proof units and explicit gaps observable. Keep provider requests where they
discriminate a retry or selection. An E2E comparison can retain a different
starting revision even when its provider result shape matches another case.

Nine Chromium cases passed across seven specs. The earlier, planning-only
and code landing histories name their separate baseline, branch, landing,
completion and verified trunk revisions. The adapter and Actions answers
point to the named builds. Pending proof, missing run arrival, cancellation,
equivalent reuse and prior-build selection keep their independent Git,
request and browser observations. The backend endpoint spec already uses
its own named graph. Commands and observations are in the worktree evidence
under `attempts-4-return.md` and `attempts-4-e2e.log.run.json`.

### 5. Order retained and prior evidence by declared revision history

Type: Behavior
Status: done
Estimate: 15 active minutes

Use named trunk order, comparison base and result revisions for retained
builds, prior-execution references and tied timestamps. Reuse the current
landed history and kept-build builders. In tied and prior reference setup,
only replace Git queries used to reconstruct starting facts. Retain the
independent and production reads of order, missing objects, offline origin
and timings.

Proof: [Mounted retained history](../../../dashboard/backend-tests/intent/ci-history-mounted-review.spec.ts),
[prior-build revision order](../../../dashboard/backend-tests/intent/ci-prior-build-revision-order.spec.ts),
[Done prior provenance](../../../e2e/intent/intent-ci-done-prior-provenance.spec.ts)
and reached Done/Scope prior-reference and wall-time-history callers retain
the selected prior revision and order, including the unavailable newer build
and revision absent from Review where evaluated.

Three backend and ten Chromium cases passed, along with the Dashboard
typecheck. The tied history names both measured revisions in Git while
recording only the landing positions. The returned reference still includes
the earlier measured build and excludes the equally timed future proxy,
including with origin offline and limited Review history. The Done and Scope
fixtures name the measured predecessors, and the wall-time cases retain
collection, provider attempts and the live later trunk advance. The worktree
evidence holds the exact commands and observations in `retained-5-return.md`.

### 6. Read collected project timing through an unmeasured trunk advance

Type: Behavior
Status: done
Estimate: 10–15 active minutes

In the project history arrangement, derive the already built trunk sequence
and known runs from the same declared history. Keep the later unbuilt trunk
advance and page refresh visible after the initial reading. Retain the
distinct Done projection when returning to Intent.

Proof: [Project scope timing refresh](../../../e2e/intent/intent-project-scope-timing-refresh.spec.ts)
observes retained marks and acquisitions, one later unavailable endpoint and
no attributed duration for it. Its bookmark case retains the separate Done
marks and reading position. Trace all users of `projectScopeHistoryFixture`
before changing its setup contract.

Both Chromium cases passed. The retained project history resolves its three
trunk measurements and separate branch build from the summary origin's named
revisions. The existing live advance produces one unavailable endpoint with
the three measured marks and earlier acquisition counts preserved. Returning
to Done retains its own marks, selected file and reading position. The
worktree evidence holds the command and observations in `project-6-return.md`.

### 7. Read collected timing for project, folder and file scopes

Type: Behavior
Status: done
Estimate: 15 active minutes

Use the declared tracked files and built revision sequence for scoped timing
and its missing or pending cases. Preserve production collection, the
later head with no collected proof, historical exact file/scope selection,
and failure and recovery events under observation. Where a frontend reads
only the returned timing series, reuse its mounted proof if the response
contract is unchanged.

Proof: [Project scope timing history](../../../e2e/intent/intent-project-scope-timing-history.spec.ts),
[collected scope history](../../../e2e/intent/intent-scope-collected-timing-history.spec.ts),
[collected file history](../../../e2e/intent/intent-scope-collected-file-timing-history.spec.ts)
and [collected file gaps](../../../e2e/intent/intent-scope-collected-file-timing-gaps.spec.ts).
Retain the observed collection status, root/folder/file marks, measured
and pending or missing results, recovery and independent artifact request
counts that each case owns. Trace `scopeHistoryCollection` and any changed
reader or support helpers to their remaining observers.

Five Chromium cases passed, including the Done prior-build caller. The
private origins start with named tracked paths, built revisions and captured
ranges. The collector still acquires the summaries from the provider. The
project's unmeasured advance and the later same-story publications remain
live actions. The case and file scopes keep separate units, selected zero and
missing measurements, corruption recovery, and independent artifact counts.
The worktree evidence retains the commands and observations in
`scoped-7-return.md` and `scoped-7-e2e.log.run.json`.

## Proof ownership and sizing

| Story example or shared promise | Owner and observation |
| --- | --- |
| 1. Taken claim, range and branch verification | Slice 2, mounted answers and browser comparison. Slice 1 owns the distinct status read and shared-refresh/refusal counts. |
| 2. Done endpoints and selected run/attempt | Slices 3–4, mounted and browser comparisons with revision, range, selection and provenance assertions. Slice 5 owns prior revision order and retained history. |
| 3. Project, folder and file history and later unmeasured revision | Slice 6, project refresh and return to Done. Slice 7, collection and path-scoped marks and gaps. |
| Declarative starting facts and independent proof | Every slice compares a representative before/after arrangement and preserves its independent result. A change to shared materialization also runs the repository fixture and history-read checks. |

Each slice gives a developer a readable family of cases while preserving the
same outside-in answers. The seven estimates are bounded by migrating only
remaining setup. If the consumer trace uncovers a second independent proof
loop that exceeds a slice's budget, reassess before widening the slice.

The plan uses the existing 269-line `repositoryTestData.mjs` builder as a
caller. If a demonstrated need requires editing it, the first needing slice
owns the cohesive separation of workspace/checkout description from the
repository graph, while preserving the public builder methods and both
materializers. Trace `makeMe.aRepository` through the Distribution repository
and dashboard origin callers and run their relevant fixture and boundary
proof before continuing with that change.

## Local verification

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and the [executable proof and consumer trace](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md).
Use the installed MakeMe and, for browser tests, page-objects selectors before
editing tests. Keep the default timeout and never use `test.slow()`. Read the
selected specs' setup and assertions before changing them. Check the actual
effect across the repo and give each reached consumer a proof disposition.
Re-run the affected backend, frontend or E2E cases with their normal runner.
Run the Distribution repository fixture and history tests when materialization
changes because both installed and dashboard test consumers use those facts.
A delegated focused proof starts with `npm run --silent lint -- --authored &&`.
Run long local gates on a fully awake macOS machine on AC power under
`caffeinate -s -i`.

## Plan concerns

The provisional mapping was revised during construction. The main separations
are status versus comparison, answered endpoints versus build selection,
retained prior order versus current collection, and project endpoint refresh
versus scoped collection. Each has an independently observed result and uses
the same repository and CI facts. The seven slices fit the plan limit. The
review found no remaining slice-specific concern requiring a separate
slice-plan refinement.

## Execution complete

Product advice: Keep the remaining Review and Board stories in their current
order. The seven published increments moved starting Git state and CI evidence
to named declarations while the existing cases continued to exercise live
reads, publication, provider requests, collection and recovery. The matched
setup comparison supports improved traceability. No runtime saving was
measured. The existing E2E cases guided test-fixture changes and still prove
interaction across Git, request handling, the provider and the browser.

The review found two unnecessary fixture wrappers. The bounded correction
[Use Intent CI fixtures directly](../../seeds/SEED-353-declarative-git-test-state.md#use-intent-ci-fixtures-directly)
retains their consumers and proof. Process review remains due in wrap-up
after the selected Intent Coverage check.
