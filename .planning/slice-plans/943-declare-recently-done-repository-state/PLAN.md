# Declare Recently done repository state through MakeMe

**Identity:** SEED-353#declare-recently-done-repository-state
**Source:** [Declare Recently done repository state through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-recently-done-repository-state)

## Goal and scope

Make the publications that explain the two ad hoc Recently done session
journeys visible as declared revisions. Use the source story's examples 1 and
2. The audit at `d5f0ef77a` found that the Done-catalog, progressive,
review-state, record-gap, latency, session-sidebar, frontend and backend
readers already declare their done records, catalogs and named revisions.
They are outside the change (example 3). The real ad hoc completion and the
history built by `retainAdHocCompletedStory` belong to
[completed Review](../941-declare-completed-review-repository-histories/PLAN.md).

## Current decisions

- Publish through the existing `StartOrigin.publishRevision`. It renders
  the declared facts onto the execution checkout with the product encoders,
  rebuilds the done catalog from every record there, pushes and returns the
  published revision. Publish `intentTrunkRevision` in place of
  `publishIntentTrunk`. For the backdate, take the record that the real
  completion wrote and publish it as `doneRecords` with `completedAt` set 40
  days back. That removes the record rewrite, `catalog-done` CLI run, commit,
  push and `rev-parse`. No shared builder change is needed.
  [Start origin](../../../dashboard/test-support/support/startOrigin.ts) ·
  [Revision files](../../../Distribution/tests/support/repository-revision-files.mjs) ·
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
- `retainAdHocCompletedStory` additionally returns `trunk`, the revision
  `advanceCompletedTrunk` already returns. The review-cue journey serves
  that revision. The two journeys are its only callers. Completed Review is
  executing against this helper. At execution start, check
  `git log` for the helper and both specs on fetched trunk. Adopt any named
  trunk revision the helper already exposes instead of adding a second one.
- Keep the real completion, its Intent coverage and the trunk advance, plus
  every Recently done, Intent and Review observation. Keep
  `published !== linked.completion` and the baseline assertions; they now
  read the declared publication's revision.
  [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state) ·
  [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
- Under [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md),
  compare the selection journey's `publishRetainedSessions` before and after.
  Before: an imperative trunk publication, an imported helper that reads,
  rewrites, catalogues, commits and pushes, then a `rev-parse`. After: two
  declared publications returning their revisions. Keep the change when the
  completion time and served revision read from the arrangement with equal
  observations. Record that reading with the focused proof.

## Execution context

Execution uses Story Branch Mode in the owned checkout
`.worktrees/declare-recently-done-repository-state-through-m`. The accepted
Take is `99dcd684bba548346cbb706572c2c0b1ede745f3` on `origin/main` and
`origin/codex/declare-recently-done-repository-state-through-m`. The locked
install and dashboard typecheck passed in this checkout. The Codex observer
`codex-seed-353-recently-done-e8dc4f19` watches the execution branch through
GitHub Actions `ci.yml` (CI), directory `/tmp/dough-ci-501/watch-JvyV9y`,
PID 72766, session 89266, cell `g40:9`.

## Ordered slices

### 1. Ad hoc Recently done sessions read declared completion publications

Type: Behavior
Status: done

Behavior: A retained ad hoc session's Done story is published as completed
40 days ago, beside declared Intent locations. In Development, the older
execution session leaves the card hidden, and the ad hoc session reveals and
selects it beyond the window. Intent still shows the saved coverage and the
story's own baseline and completion. The review-cue journey's page is served
the trunk the fixture names after completion.

Approach: Change the selection journey's arrangement and the review-cue
journey's served revision as the decisions above describe. Add `trunk` to
the ad hoc fixture's result. Remove the now-unused `git` and helper imports.

Proof: `sessions/recently-done-sessions-select-ad-hoc.spec.ts` and
`sessions/recently-done-sessions-review-cue-ad-hoc.spec.ts`, with the
command below.

## Proof selection and consumer trace

`retainAdHocCompletedStory` has only these two callers. `intentTrunkRevision`
and `StartOrigin.publishRevision` stay unchanged. Shared files gain nothing
else, so the focused selection covers every consumer.

```sh
caffeinate -s -i npm run --silent test:e2e -- sessions/recently-done-sessions-select-ad-hoc.spec.ts sessions/recently-done-sessions-review-cue-ad-hoc.spec.ts --workers=2
```

## Decisive premises

Observed in the owned checkout at `d5f0ef77a` on 2026-12-02 with Node
24.21.0, a fresh `npm ci`, cached Chromium and real local Git fixtures. The
machine was awake on AC power under `caffeinate`, load about 3.5, with two
workers. The command above ran with `OPEN_DOUGH_E2E_PROOF_RECORD` and
without `NO_COLOR`, `FORCE_COLOR` or `GIT_ALTERNATE_OBJECT_DIRECTORIES`.
Scratch edits were reverted before any record write.

| Premise | Observation and result |
| --- | --- |
| The journeys pass today | Baseline: 2 selected, both passed; runner and strict verdicts passed. |
| The declared publication replaces the imperative one | The scratch application of slice 1 typechecked. Both journeys passed, and the selection journey reached its window, Intent coverage and baseline steps. |
| The selection proof discriminates the backdate | With the completion kept at its real time, the selection journey failed at `reviewCue(executionTitle)).toHaveCount(0)` in the Development window step. |
| The review-cue journey's served revision | Serving `linked.completion` instead still passed. The revision is consistent arrangement only, and the slice claims no proof for it. |

## Slice 1 proof and learning

Authored lint and the focused command passed on the owned AC-powered Mac under
`caffeinate`. The strict run record selected both named Chromium journeys, and
both passed on the first attempt. The clock kept the literal command and terminal
result in `slice-1-focused.log.run.json` beside `slice-1-e2e-proof.json` in the
checkout's Git evidence directory.

The selection journey left the card hidden for the older execution session,
selected it from the ad hoc session, and observed the retained Intent coverage and
historical comparison. The review-cue journey observed failed-save retention,
shared review and individual session review. Its served revision was checked by
inspection of `linked.trunk` from the fixture's existing trunk advance.

Under ADR 0010, both declarations now show their facts at the arrangement. The
second reads the actual completion's record, declares the 40-day completion time
and returns the revision the page serves. The prior selection arrangement relied
on an imperative Intent publication, a helper spanning record rewrite through Git
push, and a separate revision lookup. The observed gain is traceability through
that arrangement with equal browser observations.

The refactor removed `publishDoneStoryCompletedAt` after checking that the
selection journey had been its only caller. Removing its unused declaration
preserved both browser runs' setup and observations. At the acceptance check,
fetched trunk had no delivered change from the named Completed Review sibling.

## Planning review and local verification

Slice-plan refinement was not needed. The plan has one slice with one proof
loop, well within the eight-slice limit, sized under 15 active minutes on a
change already applied once as scratch. This review identified no remaining
slice-specific concern.

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Apply the installed MakeMe and page-object selection before test edits, keep
default timeouts and never use `test.slow()`. Run long macOS checks from a
fully awake machine on AC power under `caffeinate -s -i`. Delegated focused
proofs start with `npm run --silent lint -- --authored &&` before their
runner.

## Execution complete

Product advice: no change. Both journeys still exercise the interaction between
real Git publication and Dashboard selection. The changed arrangements and the
unused helper removal require no follow-up. Completed Review retains ownership
of the shared fixture's history construction.
