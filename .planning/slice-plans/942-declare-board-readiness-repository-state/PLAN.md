# Declare Board readiness repository state through MakeMe

**Identity:** SEED-353#declare-board-readiness-repository-state
**Source:** [Declare Board readiness repository state through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-board-readiness-repository-state)

Awaiting story refinement — not ready for slice-plan refinement or execution.

## Mapped outcome

A developer can read a Board case's seed, plan, recorded readiness basis and supplier agreements from the fixture and see how those facts affect the displayed story.

Board backlog inspection, queued plan navigation, readiness and dependencies, including start eligibility reads. Recently done catalog and runtime transport have separate ownership.

The common repository description owns files, authored revisions, ordered
parents and named branch heads. Harnesses own copies, installation and I/O.
Trace consumer purpose before migrating shared setup. Existing claims,
comparisons and actual changes stay visible when they are under proof. Check
this provisional mapping against current trunk, relevant ADRs and the North
Star when refining the story. Confirm decisive premises and sizing then.

## Provisional slices

### 1. Board readiness reads declared story and plan facts

Type: Behavior
Status: planned

Behavior: A Ready, stale, malformed, planless or legacy story has declared seed and
plan bytes and its named published revisions. Board detail, navigation and
accessibility keep their existing observations.

Proof: E2E story-readiness{,-gaps,-accessible}, story-card-inspection and
queuedPlan* callers. Audit storyReadinessCli, storyReadinessFixture and
storyReadinessPublications. Keep record-state CLI invocations that prove the writer,
and revisions published after Board observation.

### 2. Board dependencies read declared agreements

Type: Behavior
Status: planned

Behavior: The consumer's starting agreements name the suppliers and their available
evidence. The Board and Start continue to distinguish a missing, waiting, satisfied
or decision-needed supplier.

Proof: E2E story-dependencies{,-touch,-malformed},
launches/agent-launch-start-dependencies and launches/start-eligibility where they
import storyDependencyFixture. Preserve real resolution publications and refusal
observations.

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
