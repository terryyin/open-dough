# Declare active Review repository histories through MakeMe

**Identity:** SEED-353#declare-active-review-repository-histories
**Source:** [Declare active Review repository histories through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-active-review-repository-histories)

Awaiting story refinement — not ready for slice-plan refinement or execution.

## Mapped outcome

A developer can tell which local and published work a Review case includes by reading the authored commits, branch heads and worktree state in its fixture.

Open or Taken Review, pending and offline reads, shared Board and Review refresh, and active session review where a repository precondition is the residue. Completed Review has its own story.

The common repository description owns files, authored revisions, ordered
parents and named branch heads. Harnesses own copies, installation and I/O.
Trace consumer purpose before migrating shared setup. Existing claims,
comparisons and actual changes stay visible when they are under proof. Check
this provisional mapping against current trunk, relevant ADRs and the North
Star when refining the story. Confirm decisive premises and sizing then.

## Provisional slices

### 1. Active local review reads the declared workspace

Type: Behavior
Status: planned

Behavior: A case names the story claim, agent, interleaved trunk commits and any
staged, unstaged or untracked facts. Review preserves branch, path, origin and
ownership boundaries when it opens All changes.

Proof: E2E story-review-trunk-{worktree,own-changes}, story-card-review-intent,
story-review-tree and the affected storyReviewTrunkMode and
storyReviewTrunkAmbiguity callers. Contrast published branch, own changes and
foreign trunk in the existing assertions.

### 2. Published active review reads the declared branches

Type: Behavior
Status: planned

Behavior: A stale, unwatched or unreadable branch and verified trunk are
identifiable in the fixture. The independent refresh and offline observations still
distinguish branch access and failed sync.

Proof: Backend shared-origin-trunk-required-branch,
story-review-taken-{unwatched-branch,shared-boundaries},
story-review-shared-board-trunk, the active published-session Review cases and E2E
story-review-offline. Keep the ref mutation, blocked fetch and request-count
observations in place.

### 3. Active review actions keep their original scope

Type: Behavior
Status: planned

Behavior: A follow-up, selection or session Review case receives declared starting
state and keeps its actual launch, transport, publication or session operation
visible.

Proof: E2E story-review-follow-up and backend review/branch-entry-proposal and
applicable session-view specs. Audit indirect storyReviewTrunkCommits consumers and
retire setup-only operations with their last caller.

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
