# Prove follow-up order when a change overlaps the opening read

**Identity:** SEED-457#prove-follow-up-order-when-a-change-overlaps-the-opening-read

**Source:** [Prove follow-up order when a change overlaps the opening read](../../seeds/SEED-457-dashboard-traffic-follow-ups.md#prove-follow-up-order-when-a-change-overlaps-the-opening-read)

## Provenance and findings

Intent Coverage checked revision `202eb01b3b5cc197cc6506842290173ff97da335`
during wrap-up of SEED-457#restore-live-dashboard-updates-after-a-redeploy.
That story's slice 2 (`49b95289a`) admits an opted-in stream before
`CiFollowUpChanges.subscribe` settles its opening read, so a follow-up change
can now be announced while a stream's opening read is still held.

Verdict: **Confirmed missing test path.** In `subscribe()`
(`dashboard/server/ciFollowUpChanges.ts`), the probe delivered announced
updates without waiting for `opening`. With that fault,
`authenticated-read-revision-stream-ci-follow-ups.spec.ts` still passed all
four cases. A scratch test held only the opening read's first
`trunks.demand`, announced a `recovered` update, and then released the read.
It failed with the fault: `recovered` arrived first, and the stale
`unverified` snapshot then replaced it. Without the fault it passed. The
existing ordering case announces only after the snapshot frame, and the
held-read cases announce nothing.

## Preserved promises and constraints

- Keep the snapshot-before-update order per viewer, admission without waiting
  for the opening read, and departure releasing the subscription.
- Keep `heldFollowUpRead` on the real `ProjectRefresh` and the existing spec
  family. Use the dough-makeme convention (makeMe true, page objects off).

## Current decisions

- This adds proof only. Product code changes only if the new case fails on the
  current revision, and that failure would then be a delivered defect owned
  by this correction.

## Slices

### 1. An update announced during the held opening read follows its snapshot

Type: Behavior
Status: planned
Estimate: 5–10 active minutes

Behavior: in `authenticated-read-revision-stream-ci-follow-ups.spec.ts`, open
`&ciFollowUps=1` with the opening read held. Announce a changed outcome
through `updateRepeat` and `changes.announce`, then release the read. Assert
that the first `ci-follow-ups` frame is the snapshot and that the stream ends
on the announced cards.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- authenticated-read-revision-stream-ci-follow-ups.spec.ts`
passes. A scratch fault removes the `opening.then` wait in `subscribe()`, and
the new case must fail with it. Restore the fault and rerun.

## Local verification

Run the command above. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
