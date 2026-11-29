# Prove the remaining landing capture cases in Node Vitest

**Source:** [Prove the remaining landing capture cases in Node Vitest](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#remaining-landing-capture-via-vitest)

**Identity:** SEED-413#remaining-landing-capture-via-vitest

## Goal and scope

Give Dashboard developers fast Node Vitest proof of the three landing captures
that [plan 864](https://github.com/terryyin/open-dough/blob/079e46bf6b7d47136c435480541b9b8decd2cc29/.planning/slice-plans/864-prove-landing-capture-evidence-on-vitest/PLAN.md)
left on the legacy runner. Then delete
`dashboard/backend-tests/review/one-shot-landing-capture-admission.spec.ts` and
`dashboard/backend-tests/review/one-shot-landing-recovery-retention.spec.ts`.
The existing capture, deletion and retention rules stay as they are. The
change touches only tests, unless an observation exposes a defect.

Exclusions: no new end-to-end journey, no production change, and no new
test-support module. The [runner cutover](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#retire-legacy-dashboard-backend-runner)
stays its own story.

The original identity, kept for recovery after that story's cleanup, is
`SEED-413#landing-capture-evidence-via-vitest`.

## Current decisions

- Follow the North Star's [direct production seams](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e),
  as plan 864 did. Each case composes a settled launch with
  `settleRetainedLaunch` in `dashboard/backend-tests/launches/retainedLandingExpiryLaunch.ts`.
  It drives `handleLanding`, `deleteRecord` and the real stores, refs and
  bare origin.
- The installed reporting retry runs in process through `reportInstalled` in
  `dashboard/backend-tests/support/installedReporting.ts`. Its receiver bridge
  in `installedPublisher.ts` already answers the landing route and relays a
  refusal's `error`. That gives the installed deleted-session retry a Node
  owner, so it does not need an e2e case.
- `e2e/review/one-shot-landing-recovery.spec.ts` keeps the installed retry
  after real retirement and the single accepted push. The legacy retention
  spec's `fault.pushes()` and `retireReviewRun` assertions map there.
- Apply [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) before
  editing tests. Keep each spec at or under 250 lines.

## Premises

Observed on 29 November 2026 at `45e5c1efc`, in this preparation workspace,
Node 24.21.0, macOS, one worker, one-minute load about 18. A scratch spec
`dashboard/backend-tests/launches/scratch-remaining-landing.spec.ts` ran
through
`env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u NO_COLOR -u FORCE_COLOR npm run test:dashboard:backend -- 'launches/scratch-remaining-landing\.spec\.ts$' --workers=1`.
All 4 Node cases passed, 1.7–2.9 s each. The scratch file was then deleted.

| Premise and consuming operation | Result |
| --- | --- |
| Record before any prepare: `handleLanding(landing, origin, "record")` on a settled launch with a workspace commit | 409 "This comparison was not retained for this launch before publication." The record has no landing and the attempt has no preparations. The refs are unchanged. |
| Deleted launch while its attempt is still kept: prepare, push, record, `deleteRecord`, then `handleLanding` record | `deleteRecord` returned true. The attempt stays kept and the session is gone. The record is refused with 409 "The reporting session was deleted." and no record is recreated. Discrimination: a scratch edit that disabled the `reportingDeletedAt` check in `dashboard/server/completionAdmission.ts` changed the message to "This launch has no retained reporting session." The edit was reverted, so the assertion must name the deleted message. |
| Installed retry for that deletion: `reportInstalled` with `.claude/skills/dough-execute-plan/scripts/dashboard-completion.mjs`, `--operation landing --retry <pending>`, where the pending file is the submission plus `origin` | Rejects with first line "The reporting session was deleted." No record is recreated. |
| Replay after real expiry with the workspace gone: prepare and push inside the lifetime, advance past `launchRetentionDays`, prune attempts, record, `rmSync` the workspace, record again | The attempt is pruned. The record is `recorded` with the prepared receipt. The replay after workspace removal equals it, because the retained repository is the main `.git`, not the workspace. |
| Support only the legacy specs import: `git grep` of each import of the two legacy specs, outside both files | `landingRetentionClock.ts` and `landingRetentionEvidence.ts` have no other importer (the clock imports the evidence). `oneShotLandingRecovery.ts` is still imported by `e2e/review/one-shot-landing-recovery.spec.ts`. Every other import has other importers. `npm run typecheck:dashboard` confirms after deletion. |

## Ordered slices

### 1. Refuse a record before prepare and a capture for a deleted launch

Type: Behavior
Status: done

Behavior: A settled launch with a workspace commit records before any prepare
and is refused with 409. Its record has no landing, its attempt has no
preparations, and its refs and checkout are unchanged. Two launches prepare
and record. The first is deleted while its attempt is kept. A typed record and
the installed `--operation landing --retry` are refused with "The reporting
session was deleted." The second launch's record, receipt and pins are
unchanged, and no record is recreated.

Proof: Add `dashboard/backend-tests/launches/retained-landing-capture-refusals.spec.ts`
with these two cases. The second launch follows the later-launch composition in
`retained-landing-deletion.spec.ts`. Map every assertion of
`one-shot-landing-capture-admission.spec.ts` to an owner. The refusal table and
omitted story go to `landingRequestAdmission.spec.ts` and the prepare test in
`landingPinRecovery.spec.ts`. Record before acceptance and a distinct later
pair go to `landingPinRecovery.spec.ts`. Pin removal for one launch only goes
to `retained-landing-deletion.spec.ts`. The two new cases take the rest. Then
delete the legacy spec. Run the new spec with one worker and a backend proof
record.

Delivered: both cases pass in 1.4–2.0 s each at load about 12–22, alongside
`retained-landing-deletion.spec.ts`. The refactor moved the shared later-launch
composition into `recordLaterLaunch` in `retainedLandingExpiryLaunch.ts`. The
three refusals the mapping did not name (another story, a foreign remote and a
foreign target) are owned by `story-bound-landing-capture.spec.ts`. Learning:
at load 70–90 the shared `prepareRetainedOrigin` hook exceeds the default
10-second hook timeout in every retained-landing spec, trunk's included. Run
this family's proof at ordinary load.

### 2. Replay the retained pair after expiry once the workspace is gone

Type: Behavior
Status: done

Behavior: A settled launch's prepared pair was accepted by origin. Its attempt
expires and is pruned, and the pair records. After the workspace is removed,
replaying the same submission returns the original receipt with `recorded`.

Proof: Add the workspace removal and replay to the existing receipt flow in
`dashboard/backend-tests/launches/retained-landing-expiry-receipt.spec.ts`. If
that would push the file over 250 lines, add a sibling case beside it. Map
every assertion of `one-shot-landing-recovery-retention.spec.ts` to an owner.
Missing and unreadable attempts go to `retained-landing-expiry-refusal.spec.ts`.
Record after expiry, completion kept, stale write, native replacement, late
bind, changed workflow, read-only expired retry, pruning and the retained base
go to `retained-landing-expiry-receipt.spec.ts`. Installed retry after
retirement and the single push go to `e2e/review/one-shot-landing-recovery.spec.ts`.
The new replay takes the workspace-gone observation. Then delete the legacy
spec, `dashboard/test-support/support/landingRetentionClock.ts` and
`dashboard/test-support/support/landingRetentionEvidence.ts`. Run the changed
spec with one worker, then `npm run typecheck:dashboard`, then the family
measurement below.

Delivered: the receipt case removes the workspace and replays to the same
`recorded` result in 1.35 s, against the legacy 3.919 s on Chromium. The five
specs sharing `settleRetainedLaunch` pass in 1.2–2.0 s each at load about 10.
The family selection selects zero cases; Vitest exits 1 with "No tests found".
`settleRetainedLaunch` now also returns the `retained` repository, which
serves the refs and base checks once the workspace is gone.

## Proof and local gate

Measure each slice's selection, and the final family selection, with one
worker. Use `OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD` so the record names the
selected cases. Final family selection:

```sh
OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD="$proof_dir/family.json" \
caffeinate -s -i npm run test:dashboard:backend -- \
  dashboard/backend-tests/review/one-shot-landing \
  dashboard/backend-tests/review/story-branch-landing \
  dashboard/backend-tests/review/story-branch-retained-landing --workers=1
```

It must select zero cases. Plan 864's gate measured the two legacy specs at
3.589 s and 3.919 s on Chromium. Compare the new Node cases with those times
under the [campaign comparison](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#backend-vitest-replacement-coverage).
No receiving e2e spec changes, so no e2e run is required. Run
`npm run typecheck:dashboard` because test-support files are deleted. Use awake
macOS on AC under `caffeinate -s -i` for long local checks per
[AGENTS.md](../../../AGENTS.md). Keep default timeouts and apply the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Plan review

Refinement not needed: two slices, each one proof loop over one existing
setup, with every decisive premise observed above. This review found no
remaining slice-specific concern.

## Execution complete

Product advice: no change. Both remaining landing captures and the replay
after expiry now have Node Vitest owners at 1.4–2.0 s each, so the runner
cutover loses this family. The near-future priorities stay as queued.
