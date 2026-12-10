# Remove the redundant story review journeys

**Identity:** SEED-478#remove-the-remaining-redundant-e2e-journeys

**Source:** [Remove the redundant story review journeys](../../seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#remove-the-remaining-redundant-e2e-journeys)

## Goal and scope

Developers waiting on the E2E Test group's review shard get the same
protection of Review changes about 50–60 s of CI case time sooner, from
fewer real journeys, each rule keeping one owner.

Preserved promises: every removed, merged or narrowed journey keeps a named
survivor that fails under a deliberate fault in its rule; each review
feature keeps at least one real E2E journey for its wiring (one-shot run
choice, refresh, Story Branch landing, completed review, recently-done
one-shot review, review folders); the default test timeout, the shard
layout and product behavior stay.

Excluded: product code; the other six families in SEED-478, each its own
queued story; fixture-template sharing in review support
(`ordinaryJourneyCompletedHistory`, `nestedRepository`), which names no
saving.

Failures and flakes in any slice follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Architecture

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  slices only remove from test support; a merged journey reuses the page
  objects and data builders its sources already use, and support left
  without callers is deleted. `storedReviewChoices` is an existing MakeMe
  composition, not a new wrapper.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  survivors in `dashboard/backend-tests` and `dashboard/frontend-tests`
  keep the rules; no new E2E case is added.

## Evidence

- **Selection.** CI run 48241987106 attempt 1, per-case seconds from its
  `e2e-failure-output-<n>` reports, read during plan 996 discovery at
  `c05622808`. Between `c05622808` and this plan's base `79e424286`, no
  file under `e2e/review/`, `BT/review/`, the named `FT` survivors,
  `dashboard/src/storyReviewLandedRun.ts` or
  `dashboard/server/storyReview.ts` changed;
  `dashboard/test-support/support/oneShotReviewChoices.ts` lost seven lines
  only. Survivor line numbers below hold at the base.
- **Arrangement cost.** `storedReviewChoices`
  (`dashboard/test-support/support/storedReviewChoices.ts`) writes one
  legacy record and up to three captured records beside the server with no
  native launch; `capturedReviewChoices` and `reviewChoices`
  (`oneShotReviewChoices.ts`) launch real Codex sessions in turn.

## Measure and saving worth keeping

- **Cases and survivors** decide each slice: each removed, merged or
  trimmed journey, its survivor, the fault, and the survivor's failure.
- **Case count and CI seconds.** The slice records cases before and after
  in its proof files, and wrap-up reads the published revision's `e2e`
  review shard per-case seconds against run 48241987106.
- **Smallest saving worth keeping:** at least one journey removed, merged
  or trimmed with a survivor that failed under its fault. A journey whose
  survivor stays green keeps its place and the slice records it.

## Decisive premises

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| The line numbers and survivors the seed names still describe the base. | `git diff --stat c05622808 79e424286` over the review specs, review survivors and the two named product files; read 2026-12-09. | Settled: unchanged, except seven deleted lines in `oneShotReviewChoices.ts`. |
| `storedReviewChoices` can arrange a legacy run beside captured runs without native launches, and the real page lists them together. | `story-review-one-shot-choice-refresh.spec.ts` case 1 arranges with `storedReviewChoices` and asserts `expectRunKeys([third, first, legacy])` (62) in the review page; green in CI run 48288113013 at `9976aad27`, with no `e2e/` or `dashboard/` change between it and the base. | Settled by that retained run. |
| Each journey a slice removes or narrows repeats a rule its named survivor proves. | The slice's fault run, per journey. | Bounded per journey: a survivor that passes under its fault keeps the journey. |

## Method for every slice

1. Count the cases in the slice's proof files before any edit.
2. For each journey the slice removes, merges or narrows, apply the named
   scratch fault, run the survivor, and proceed only when it fails. Revert
   the fault and confirm `git status` shows only intended edits.
3. Make the smallest change. Apply
   [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md),
   [`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
   and the review page object entry
   [`reviewChangesPage.ts`](../../../dashboard/test-support/reviewChangesPage.ts)
   before changing a test. Delete fixtures, helpers, imports and exports
   left without callers.
4. Run the slice's proof three consecutive times when it changed how a
   journey waits or arranges; once otherwise. Return the case counts and
   the removal table (journey, survivor, fault, result).

Proof commands run from the workspace root with
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES` before
each `npm run`. `BT` is `dashboard/backend-tests`, `FT` is
`dashboard/frontend-tests`.

## Ordered slices

### 1. One-shot run choices keep one real journey per rule

Type: Structure
Status: done

Expected saving: two cases removed and two journeys rebuilt without native
launches, about 35 s on CI.

| Change | CI s | Survivor | Fault and failing command |
| --- | --- | --- | --- |
| Remove `story-review-one-shot-choice-refresh.spec.ts` cases 1 and 2; case 3 (132–147) stays as Refresh wiring; delete `recoveredChoice` if left unused | 14.9 | `BT/review/story-review-stored-runs.spec.ts` (99–103, 111–118, 180–185); `FT/intent/intent-story-compare-done.spec.ts:119` (141–148) | `preferredReviewRun` in `dashboard/src/storyReviewLandedRun.ts` prefers the oldest captured run; `npm run --silent test:dashboard:backend -- backend-tests/review/story-review-stored-runs.spec.ts` fails at 118 or 184 |
| Rebuild `story-review-one-shot-choice.spec.ts` on `storedReviewChoices(dashboard, origin, ["first", "second"])`, keeping its keyboard choice of each captured run and of the legacy run beside them; drop `test.setTimeout(60_000)` and the launch-only `request.reporting` assertion | ~10 | the rebuilt journey itself; `review/story-review-one-shot-unavailable.spec.ts` (37–55); BT stored-runs (99–103) | `reviewLandedRunsOf` in `storyReviewLandedRun.ts` drops runs without a landing; `npm run --silent test:dashboard:backend -- backend-tests/review/story-review-stored-runs.spec.ts` and `npm run --silent test:e2e -- review/story-review-one-shot-unavailable.spec.ts` fail |
| `story-review-one-shot-choice-races.spec.ts`: arrange with `storedReviewChoices(dashboard, origin, ["first", "second", "third"])` instead of `capturedReviewChoices` (32–37); held review and file responses stay | ~5 | the races journey itself | none; the rule is unchanged, only its arrangement |

Rebuilding rather than removing the one-shot choice journey keeps a legacy
run chosen beside captured runs in the real page, which no other journey
does.

Surviving proof: the table's survivors, each failed under its fault.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- review/story-review-one-shot && npm run --silent test:dashboard:backend -- backend-tests/review/story-review-stored-runs.spec.ts && npm run --silent test:dashboard:frontend -- frontend-tests/intent/intent-story-compare-done.spec.ts`

Accepted proof (slice 1):
- E2E 9 → 7; two Refresh journeys removed, two choice journeys rebuilt
  on stored records without native launches. Backend 3 and frontend 4
  cases remain.
- Oldest-capture scratch fault: stored-runs failures at 118, 184 and 211;
  missing-landing fault: stored-runs failures at 99 and 217, and
  unavailable E2E legacy review failed to open (no comparison available).
  Both faults restored byte-for-byte; races retained their held response
  assertions. The retained Refresh E2E still exercises expiration and deletion.
- All three consecutive focused chains passed authored lint/typecheck,
  E2E 7, backend 3, frontend 4. Independent refactor removed the unused
  `expectRunKeys` page-object step; authored lint/typecheck passed again,
  with behavioral proof unchanged. No product code or timeout defaults changed.
- Raw fault and proof run records: checkout Git evidence directory,
  `slice1-complete.md` and `slice1-proof-{1,2,3}.log.run.json`.
### 2. A Story Branch landing review shares one landed arrangement

Type: Structure
Status: done

Expected saving: one case and one `landedStoryBranch` arrangement, about
10 s on CI.

Smallest change: `story-review-story-branch-landed.spec.ts` becomes the
first phase of `story-review-recorded-landing.spec.ts`, before its
workspace retires (61–62): the Published completion default, the run list
offering execution before refinement, each choice's range on
`origin/main`, and the picker choosing the latest run. Assertions the
recorded-landing phase already makes are not repeated. The merged case
keeps `test.setTimeout(90_000)`.

| Change | CI s | Survivor | Fault and failing command |
| --- | --- | --- | --- |
| Merge `story-review-story-branch-landed.spec.ts` into `story-review-recorded-landing.spec.ts` | 13.8 | `BT/review/story-review-historical-choice.spec.ts:50`; merged recorded-landing journey (78) | the historical default in `dashboard/server/storyReview.ts`; `npm run --silent test:dashboard:backend -- backend-tests/review/story-review-historical-choice.spec.ts` fails |

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- review/story-review-recorded-landing.spec.ts review/story-review-story-branch-landed.spec.ts && npm run --silent test:dashboard:backend -- backend-tests/review/story-review-historical-choice.spec.ts`


Accepted proof (slice 2):
- E2E 2 → 1, backend 6 unchanged. The merged journey checks exact
  execution/refinement metadata and picker labels before retirement,
  then the published comparison, file diffs, remote request count,
  Proof, Refresh and retained record after retirement.
- Historical-default bypass fault: all six historical-choice backend
  assertions failed (49, 69, and four at 136); byte-for-byte restoration.
  All three composed proof runs passed lint/typecheck, E2E 1 and backend 6.
- Refactor disposition: only subject specs changed; reviewed combined
  219-line journey and caller search, no new support or refactor candidate.
  Retained individual 90-second timeout. Run records in checkout Git
  evidence directory: `slice2-complete.md`, `slice2-proof-{1,2,3}.log.run.json`.
### 3. Completed story review keeps its published-completion journey

Type: Structure
Status: done

Expected saving: one case and one trimmed tail, about 11.5 s on CI.

| Change | CI s | Survivor | Fault and failing command |
| --- | --- | --- | --- |
| Remove `e2e/review/story-review-completed-merge-edits.spec.ts` | 8.5 | `BT/review/story-review-completed-merge-edits.spec.ts` (131–179); page label `review/story-review-trunk-own-flagged.spec.ts` (24–35) | stop marking the conflict file mixed (`includesTrunkFrom`); `npm run --silent test:dashboard:backend -- backend-tests/review/story-review-completed-merge-edits.spec.ts` fails at 152 |
| Trim `story-review-completed.spec.ts` missing-capture tail (115–149) | ~3 | `BT/review/story-review-historical-choice.spec.ts` (65–73) | Whole story follows a retained landing whose capture repository is missing, in `dashboard/server/storyReview.ts`; the BT spec fails |

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- review/story-review-completed review/story-review-trunk-own-flagged.spec.ts && npm run --silent test:dashboard:backend -- backend-tests/review/story-review-completed-merge-edits.spec.ts backend-tests/review/story-review-historical-choice.spec.ts`


Accepted proof (slice 3):
- E2E 3 → 2, backend 11 unchanged. Mixed-marker removal fault failed
  completed-merge-edits at 152 and three other cases. Missing-capture-specific
  default fault failed historical-choice at 69; both restored byte-for-byte.
- Removed the completed merge-edits journey and trimmed the missing-capture
  tail; published completion and mixed qualifier wiring remain real E2E.
  Passing composed proof: authored lint/typecheck, E2E 2, backend 11.
- Refactor disposition: only subject specs changed, no support left unused
  or other candidate. Retained arrangements/waits and defaults unchanged.
  Raw report and run record: checkout evidence directory
  `slice3-complete.md`, `slice3-proof-1.log.run.json`.
### 4. Recently done review inspects the delivered story once

Type: Structure
Status: done

Expected saving: repeated inspections and closing steps, about 10 s on CI.

| Change | CI s | Survivor | Fault and failing command |
| --- | --- | --- | --- |
| `recently-done-one-shot-review.spec.ts` "an unfinished attention session…": of its three `inspectDelivered` (45–122) calls (213, 221, 230), keep one full pass; the other two assert only that review opens on the landed run's base and revision | ~5 | the kept full pass | the case itself; no fault |
| `sessions/recently-done-published-sessions.spec.ts` case 1: trim 184–188 | ~2 | named in the slice's return after reading what 184–188 asserts | the slice names it, or the step stays |
| `review/story-review-offline.spec.ts`: trim 89–92 | ~1.5 | as above | as above |
| `sessions/recently-done-sessions-review-cue-ad-hoc.spec.ts`: trim 117–136 | ~1.5 | as above | as above |

The three small trims were named by discovery without a survivor; each
goes only when execution names a survivor that fails under a fault.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- review/recently-done-one-shot-review.spec.ts sessions/recently-done-published-sessions.spec.ts review/story-review-offline.spec.ts sessions/recently-done-sessions-review-cue-ad-hoc.spec.ts`


Accepted proof (slice 4):
- E2E remains 6 cases. Pending unread-card phase keeps full
  `inspectDelivered`; failed/recovered phases open review, choose latest
  and check exact base and revision, heading and existing transitions.
- Trimmed repeated local published-session second range: same UUID/range
  path and original no-local second range remain; fault choosing first
  range for "1" failed published-session-ranges at 64 and 112.
- Trimmed repeated online selection/diff after recovery: offline checks
  remain and trunk-own-changes still checks selection after successful
  Refresh; a fault clearing selection failed its assertion at 89.
- Retained ad hoc failed-save steps: no survivor directly checks both
  session cues after rejected story-level save. Both faults restored;
  the three planned proof chains passed lint/typecheck and E2E 6,
  and extra restored survivor proof passed backend 6 and E2E 1.
- Refactor disposition: subject specs only; no dead support or new
  candidate. Raw evidence: `slice4-complete.md`,
  `slice4-proof-{1,2,3}.log.run.json` and
  `slice4-restored-survivors.log.run.json`.
### 5. Review folders show, collapse and expand in one journey

Type: Structure
Status: done

Expected saving: one case and its repository arrangement, about 4 s on CI.

Smallest change: `story-review-tree.spec.ts` and
`story-review-tree-collapse.spec.ts` become one folders journey keeping
each step of both, in one review of one arranged repository.

Surviving proof: every step of both journeys, now in one.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- review/story-review-tree`


Accepted proof (slice 5):
- E2E 2 → 1. One arrangement; all nine original named step bodies
  retained byte-for-byte, including full-path labels, styles, nested
  expansion/counts, held selected diff, Refresh and reopen. The shared
  initial changed-only/count observation occurs once. No separate
  fault needed for the plan's literal same-case survivor.
- All three focused runs passed authored lint/typecheck and E2E 1.
  Refactor disposition: only subject specs changed; no unused support
  or independent candidate. File 245 lines, unchanged timeout.
  Raw evidence: `slice5-complete.md` and
  `slice5-proof-{1,2,3}.log.run.json`.
## Current decisions

- Execution: Story Branch Mode, `codex/remove-the-redundant-story-review-journeys`,
  `origin/main` target, publisher `dashboard-territory.local-open-dough`.
  Accepted claim/base `091d939ff2851e3a92411e9e27c8308ec9621bc3`.
  Slice 1 accepted at `38606f638249d7645b512547136090f3b0cf6976`.
  Slice 2 accepted at `799ee5ae71f1dc01668059fe6c715d22b442205d`.
  Slice 3 accepted at `0eba97017929d3a0cd68e6c47ec401f732e542f0`.
  Slice 4 accepted at `115d020d4856a5eca658596ccced3ba00e91009b`.
  Slice 5 accepted at `3468cf271c0e58fc2f762cfacfc30935ec71e2d9`.
  Codex CI observer for the execution branch: coordinator
  `tsubomi-3680871e`, directory `/tmp/dough-ci-501/watch-MAmnJ7`,
  PID 46654, host cell g19:2 and session 98830.

- CI coordination: run 48569121933 attempt 1 at slice 3 SHA hit
  Distribution Node Tests' 320 s absolute run cutoff. The exact repair is
  currently owned by the Taken `SEED-464#keep-the-node-group-inside-its-run-deadline`
  story, worktree `keep-the-node-group-inside-its-run-deadline`, agent Nao-chan
  (plan 997, branch commit 0296b44f2). Preserve that owner's changes and
  retain final CI requirement; no duplicate deadline repair here.

- Slice 1 rebuilds `story-review-one-shot-choice.spec.ts` on stored
  records instead of removing it, keeping the only real-page choice of a
  legacy run beside captured runs.

## Planning review

Slice-plan refinement was not needed: five independent slices, each over
its own review specs, with no shared support change. Remaining concern:
slice 4's three small trims have no named survivor yet; each is bounded by
its own fault run and stays when none fails, so sizing does not depend on
it.

## Execution complete

Product advice: no change. The five test-only increments delivered the
selected scope: five E2E cases removed (17 → 12 across all affected files),
two native-launch arrangements replaced with stored records, and three
repeated inspection sequences trimmed. Lower-layer fault checks and
same-case survivors retain the named rules, and every real review feature
still has E2E wiring. The failed-save sequence remains intact because its
combined cue rule has no precise survivor. No product, shard, or timeout
change, and no new support wrappers. The aggregate implementation diff
and accepted proof reveal no correction requiring a follow-up; the six
queued sibling families remain independent. Hosted timing and final CI were pending at the retrospective.

### Hosted outcome

The implementation revision `3468cf271c0e58fc2f762cfacfc30935ec71e2d9`
passed push CI run 48572543632 attempt 1; the plan-only completion
commit `b038ba417b0e917e1c412b727396c7039256dfbe` was excluded by
the workflow and inherited that success with confirmed observer shutdown.
Run 48571416831 was explicitly superseded by this implementation push.

Both timing reports came from successful push run attempts, same six-shard
E2E selection (review is shard 5; the two affected sessions specs shard 6).
Playwright per-case durations from archived `e2e-failure-output-5` and
`e2e-failure-output-6`:

| Scope | Baseline 48241987106 attempt 1 (7e6b45ace) | Candidate 48572543632 attempt 1 (3468cf271) | Observed difference |
| --- | ---: | ---: | ---: |
| Affected review files | 14 cases, 164.110 s | 9 cases, 73.185 s | −5 cases, −90.925 s |
| All affected files (including sessions) | 17 cases, 204.516 s | 12 cases, 101.661 s | −5 cases, −102.855 s |

These are summed case seconds, not shard wall-clock savings. The unchanged
ad hoc review-cue case also ran faster (14.880 → 10.727 s), so host variation
contributes to the observed difference; the supported durable change is
five fewer journeys, two cheaper arrangements and three shortened
sequences with protected rules. No exact causal seconds claim is made.
The observed outcome exceeds the smallest worthwhile saving.

### Wrap-up review

Intent Coverage (check at 3468cf271): Caught. Clearing the story's retained
folder arrangement only on reopening Intent caused the merged journey to
fail its collapsed-server assertion at 238; the real browser showed the
expanded row and child. Baseline and restored focused checks passed.
No follow-up for that promise; the report will be retained in the Done record.

Deferred process review: completed using the current execution transcript,
slice-clock and proof evidence. The two AC interruptions paused rather than
waived the explicit local-gate condition; retained proof avoided repeating
completed fault checks. The deliberate faults, bounded repeated proofs and
one retained optional sequence were required evidence decisions, not
defects in process. The Node deadline failure had an active exact repair
owner and the final implementation passed hosted CI. No additional
supported process finding or product correction requires a record.
