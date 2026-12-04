# Prove follow-up order when a change overlaps the opening read

**Identity:** SEED-457#prove-follow-up-order-when-a-change-overlaps-the-opening-read

**Source:** [Prove follow-up order when a change overlaps the opening read](../../seeds/SEED-457-dashboard-traffic-follow-ups.md#prove-follow-up-order-when-a-change-overlaps-the-opening-read)

## Provenance and findings

Intent Coverage checked revision `202eb01b3b5cc197cc6506842290173ff97da335`
during wrap-up of SEED-457#restore-live-dashboard-updates-after-a-redeploy.
Its slice 2 (`49b95289a`) admits an opted-in stream before
`CiFollowUpChanges.subscribe` settles its opening read. The existing ordering
case announces after the snapshot, and the held-read cases announce after
departure or exercise admission without an announcement. This left the
overlap unproved.

## Goal and scope

Give Dashboard maintainers a regression test for the wire order when a
CI follow-up update overlaps an opted-in stream's opening read. The opening
viewer receives the original cards and then the announced cards at the same
published revision. This slice covers the established backend stream. The
sibling story owns the project cards read limit and its failure cue.

## Current decisions

- Reuse the in-process authenticated revision stream, real `CiFollowUpChanges`
  and `ProjectRefresh`, published Git fixture, and MakeMe-backed ledger setup
  in [the existing backend spec](../../../dashboard/backend-tests/observation/authenticated-read-revision-stream-ci-follow-ups.spec.ts).
  The general HTTP helper `openEventStream` reads unnamed messages, and this
  case needs the spec's named-event reader. The test entry selects MakeMe
  and leaves page objects off.
- This keeps the Dashboard at its workflow-observation boundary and puts
  the durable behavior in automated proof. [ADR 0008, Observe workflow outcomes without owning them](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#observe-workflow-outcomes-without-owning-them),
  [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)

## Decisive premises

Observed at `c2d9a85d233f96b087d3d48d22b7a0bc8d91541c` in this
preparation worktree with Node 24.21.0, locked dependencies and the normal
backend Vitest selection below.

| Consuming operation | Observation |
| --- | --- |
| Opening the revision stream with one follow-up demand held and announcing through the ledger save callback | The existing spec passed all four cases. In a scratch case, holding only the first follow-up demand kept one viewer's snapshot pending while a second viewer received the recovered cards. Releasing the first viewer then produced unverified and recovered frames in that order. All five cases passed. |
| The overlap case's ordered-frame assertion discrimination | With only the wait for `opening` bypassed inside `subscribe`, the same spec returned recovered and then unverified for the held viewer. The overlap assertion failed, and the other four cases passed. Restoring the wait returned all five cases to green. |

The composed local command below passed authored lint and all five cases
with the ordering wait enabled. Scratch edits were reverted after the
observations.

## Slices

### 1. An update announced during the held opening read follows its snapshot

Type: Behavior
Status: done
Estimate: 5–10 active minutes

Behavior: use `heldFollowUpRead` to hold the first follow-up trunk demand as
an opted-in viewer opens. Open a second viewer on the same project and read its
snapshot. Change the fixture repeat to `recovered` through `updateRepeat`
and call `changes.announce` in its save callback. Use the second viewer's
recovered event as the signal that the announcement reached delivery. Release
the held read and assert that the first viewer receives the original unverified
snapshot followed by the recovered card for the same published revision.

Proof: run the focused command below with the existing four cases preserved.
Share the named-event reader and repeat announcement setup with the existing
cases. Use event arrival and the held demand for synchronization. Bypass only
the wait for `opening` in `CiFollowUpChanges.subscribe` in a scratch run.
Require the overlap case to fail on reversed frames, then restore the wait and
rerun green.

## Proof ownership

| Promise | Owner and observation |
| --- | --- |
| The opening snapshot precedes the overlapping update | Slice 1 compares the two named events in arrival order and confirms the assertion fails when the order reverses. |
| Stream admission while the follow-up read is held and departure cleanup | Slice 1 reruns the existing cases that receive the revision and session notice during the hold and release the follow-up subscription when the viewer departs. |

## Local verification

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- authenticated-read-revision-stream-ci-follow-ups.spec.ts
```

The focused spec owns this wire behavior. Run any required long macOS checks
from a fully awake machine on AC power under `caffeinate -s -i`. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Slice review

Further slice-plan refinement was unnecessary because one case and its
negative control establish the same ordering promise in the existing fixture.
The current review found no remaining concern with slice 1.

## Execution

Story Branch Mode runs in the established worktree
`.worktrees/prove-follow-up-order-when-a-change-overlaps-the` of
`/Users/terryyin/git/open-dough` (integration checkout).
`origin/main` accepted claim `a040dfaed855c2cc982880cbf44d1fd1b99ab723`.
The ordinary publication target is
`origin/codex/prove-follow-up-order-when-a-change-overlaps-the`, initially at
the same claim. GitHub Actions workflow `ci.yml` observes that branch.
Coordinator `nao-457-f2e8eeb6` owns `/tmp/dough-ci-501/watch-ivVWL1`
(PID 59378, session 10552, cell g47:12). The trunk claim has no CI observation.

Slice 1 ran the focused local command above with all five cases selected.
Bypassing the opening wait reversed the two frames at the same published
revision. Only the overlap case failed. Restoring the wait passed all five.
Independent refactoring kept the shared reader strict about the next named
event, and all five passed again with authored lint. The four existing cases
still cover serial delivery, opt-in, admission during the hold and departure.

The story branch accepted slice 1 at
`127d0364f3dac76660af229c18cf01df3cee434d`. The backend wire test drove
this proof. The existing Recently done phone journey covers the visible card
change. The new test checks the overlapping reads at the service that orders
the frames, consistent with ADRs 0002 and 0008. Wrap-up should check the
existing assertions that now use the shared reader and then complete the
selected process review.

## Execution complete

Product advice: Keep the existing backlog order. The reversed-frame control
establishes the promised regression protection. The sibling story still owns
the separate read-limit behavior.
