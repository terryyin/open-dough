# Declare Intent CI repository histories through MakeMe

**Identity:** SEED-353#declare-intent-ci-repository-histories
**Source:** [Declare Intent CI repository histories through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-intent-ci-repository-histories)

Awaiting story refinement — not ready for slice-plan refinement or execution.

## Mapped outcome

A developer can identify the commit, claim, range or build that an Intent CI case reads from the declared history and trace it to the CI answer.

Intent CI status, comparison, proof provenance and scope timing. Keep start, build collection, rerun and post-read ref changes when they are evaluated.

The common repository description owns files, authored revisions, ordered
parents and named branch heads. Harnesses own copies, installation and I/O.
Trace consumer purpose before migrating shared setup. Existing claims,
comparisons and actual changes stay visible when they are under proof. Check
this provisional mapping against current trunk, relevant ADRs and the North
Star when refining the story. Confirm decisive premises and sizing then.

## Provisional slices

### 1. Compare the claimed branch at the verified ref

Type: Behavior
Status: planned

Behavior: Taken and Done CI comparison cases declare the starting claim, trunk and
branch heads. The routed authenticated read still answers with the selected endpoint
through shared refresh, including off-watch, moved, deleted and renamed-claim
variants.

Proof: Backend ci-comparison-mounted-{review,taken-branch} and the affected
intent-ci-comparison{,-taken,-adapter*} E2E cases. Leave held upload-pack release
and the publication it interleaves visible.

### 2. Build provenance follows declared revision names

Type: Behavior
Status: planned

Behavior: Baseline, branch, exact or fallback build, retained landing and
prior-execution cases name the commits their CI records refer to. A later build or
refresh stays a test action when its arrival explains the answer.

Proof: Backend ci-history-mounted-review and ci-prior-build-revision-order, plus E2E
Intent cases importing storyCiComparisonBaseline, storyCiComparisonTakenFixture or
the affected retained Intent helpers. Review already delivered comparison and
landing builders for reuse and keep request and provenance assertions.

### 3. Scope timing reads the declared built and unbuilt trunk

Type: Behavior
Status: planned

Behavior: Published history declares the known CI revisions and distinguishes a
later trunk head without a collected result. Intent continues to distinguish proved,
pending, missing and refreshed timing.

Proof: E2E intent-project-scope-timing-{history,refresh} and all affected
projectScopeHistoryFixture callers. Keep production timing collection and observed
trunk advances visible.

## Local verification

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Select MakeMe and, for E2E, page objects with the installed test-entry selector
before authoring. Keep default timeouts and never use `test.slow()`.
Run long local gates from a fully awake macOS machine on AC power under
`caffeinate -s -i`. Keep focused backend and frontend proofs on Vitest and
browser journeys on Playwright. Put
`npm run --silent lint -- --authored &&` before a delegated focused proof
runner. Use the consumer trace before changing a shared contract and give its
observers a proof disposition. Record a matched before/after representative
fixture reading and independent result under ADR 0010.
