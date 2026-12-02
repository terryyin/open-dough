# Declare Recently done repository state through MakeMe

**Identity:** SEED-353#declare-recently-done-repository-state
**Source:** [Declare Recently done repository state through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-recently-done-repository-state)

Awaiting story refinement — not ready for slice-plan refinement or execution.

## Mapped outcome

A developer can trace a Recently done card, page or session selection to the declared completion records and timestamps in the repository.

Done-catalog and progressive Board repository setup, including affected story, navigation, session and frontend readers. Keep malformed bytes, latency boundaries and later publication when the reader observes them.

The common repository description owns files, authored revisions, ordered
parents and named branch heads. Harnesses own copies, installation and I/O.
Trace consumer purpose before migrating shared setup. Existing claims,
comparisons and actual changes stay visible when they are under proof. Check
this provisional mapping against current trunk, relevant ADRs and the North
Star when refining the story. Confirm decisive premises and sizing then.

## Provisional slices

### 1. Recently done cases declare completed story facts directly

Type: Behavior
Status: planned

Behavior: Done records, backlog membership and neighboring files go to the published
revision as facts. The catalog's observed membership, exact malformed cases, age
filters and session association remain independently checked.

Proof: Trace every recentlyDoneRecords.publishedFiles caller in dashboard and e2e.
Use existing done-record facts and renderer at the fake service or Git boundary as
appropriate. Keep the synchronous fake GitHub answerer and readers that consume
actual bytes.

### 2. Progressive Done journeys read revision facts at each observed point

Type: Behavior
Status: planned

Behavior: The initial and updated catalogs are identified by named revisions. Held
reads, navigation, refresh, page growth and new sessions still happen in their
intended order.

Proof: E2E recently-done-progressive-* and related recently-done sessions and board
journeys. Follow recentlyDoneProgressive, recentlyDoneProgressiveJourney and refresh
helpers to every affected reader.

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
