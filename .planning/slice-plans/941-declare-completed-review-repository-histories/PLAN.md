# Declare completed Review repository histories through MakeMe

**Identity:** SEED-353#declare-completed-review-repository-histories
**Source:** [Declare completed Review repository histories through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-completed-review-repository-histories)

Awaiting story refinement — not ready for slice-plan refinement or execution.

## Mapped outcome

A developer can read the completed repository's ownership, merges and capture provenance from its declared inputs and see which changes Review attributes to the story.

Completed or kept Review, published and retained local comparison sources, merged contributions and completion-specific review sessions. Leave capture, migration and CLI operations under proof visible.

The common repository description owns files, authored revisions, ordered
parents and named branch heads. Harnesses own copies, installation and I/O.
Trace consumer purpose before migrating shared setup. Existing claims,
comparisons and actual changes stay visible when they are under proof. Check
this provisional mapping against current trunk, relevant ADRs and the North
Star when refining the story. Confirm decisive premises and sizing then.

## Provisional slices

### 1. Completed review attributes authored merge content

Type: Behavior
Status: planned

Behavior: Declared ordered parents distinguish story commits, incoming trunk, the
integration tree and a later foreign change. Review reports the contribution,
conflict edit or gap with the existing selected range.

Proof: Backend
story-review-completed-{merge-side,merge-edits,merge-gaps,attribution,contribution}
and related E2E completed merge edits. Reuse completedStoryHistory and separate
variants only if proof or sizing requires it.

### 2. Completed review distinguishes retained and published evidence

Type: Behavior
Status: planned

Behavior: A retained capture, missing checkout and published completion are stated
inputs to the Review selection. Real capture or recovery actions and competing
completions remain observable.

Proof: Backend
story-review-completed{,-agent-recovery,-file-reuse,-last-sync,-shared-fetch},
completed-landing and kept/ad-hoc Review families. E2E story-review-completed,
story-review-story-branch-landed and affected retained landing callers. Audit
completedStoryPublication and completedStoryVisibleActions per site.

### 3. Completed review session identity comes from its fixture

Type: Behavior
Status: planned

Behavior: Session, launch and review references agree by construction. Explicit
conflicting, invalid or real reporting IDs remain visible.

Proof: Backend review/ad-hoc-session-* and other Review/session observers with
setup-only UUIDs. Preserve deliberate conflicts and exact capture links. Check
active Review callers before removing a shared helper.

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
