# Declare retained landing and recovery state through MakeMe

**Identity:** SEED-353#declare-retained-landing-recovery-state
**Source:** [Declare retained landing and recovery state through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-retained-landing-recovery-state)

## Execution context

- Story Branch Mode on `codex/declare-retained-landing-and-recovery-state-thro`
  with publisher `dashboard-territory.local-open-dough` and agent Nao-chan.
  The established Take `9444be4a6782f9af32e24014a288924613684c99` was
  accepted on `origin/main` and the execution branch. The starting revision
  was `2f290065d91a774ab5e3f4baf36b157746adf646`.
- The linked execution checkout is
  `.worktrees/declare-retained-landing-and-recovery-state-thro` relative to the
  integration checkout. Locked installation and authored lint succeeded there.
- Codex observes the execution branch through GitHub Actions `ci.yml` (`CI`).
  Observer coordinator `nao-0d703bfa`, mailbox `/tmp/dough-ci-501/watch-VCKTof`,
  PID `88111`, command session `15583`, yielded cell `g275:7`.
- No explicit replan override was supplied.
- Slice 1 was accepted on the execution branch at
  `a95b28559a0028dc074a39d4f7f3cb689cbd222f`, and slice 2 at
  `b5069b26cf353c83860a4ecc192c30059ee52bc5`. Slice 3 was accepted at
  `9911d799e2b9799de49d461ef395008a9fa589fc`, and slice 4 at
  `be5854450fc27fd46ea399bd21af729fea30b1bb`. Slice 5 was accepted at
  `283367157ccb6824194892c52362735e2f8376cc`.

## Goal and scope

A developer reads each retained landing case from the launch, landing
authority and comparison it belongs to, and from named revisions and declared
work, instead of a replayed start, `commit`/`ls-remote` calls or
`storyWork`/`trunkWork`/`localWork` callbacks. The seed's Scope and Excluded
lists bound the work: the backend retained, pending and story-bound landing
specs; the one-shot landing E2E specs; and every caller of the Story Branch
Mode claimed-launch helper. Real launches whose returned reporting context is
under proof stay real. There is no production change and no speedup promise.

## Current decisions

- **Declared settled launch.** A retained launch is an `aDoneCaptureCase`
  isolated launch on its worktree, reporting through a fixed reference, kept
  with `makeMe.anAcceptedAttempt.reportingFor(record).landingIn(authority)`,
  `settledAt` and a published story identity, the shape
  `backend-tests/server/landingRecordPersistence.spec.ts` already uses. Its
  result revision is declared checkout work. It replaces
  `retainedLandingExpiryLaunch.ts` and its real `attemptRun`, HOME stub and
  production configuration mount. The later launch on the same authority is a
  second declared launch in the same case, explicit because the deletion case
  proves the two stay independent.
- **Named revisions.** Base is the case's `checkout.base`; a result is a
  named `aCheckoutWork` step. `ls-remote … refs/heads/main` and
  `launchLanding.ts`'s `commit` leave these specs.
- **E2E keeps the real launch.** One-shot and Story Branch Mode E2E cases keep
  their dashboard launch, since its returned reporting and landing context are
  under proof. Work after the launch is declared and applied with
  `performCheckoutWork` to the launched worktree or the project checkout.
- **Extend the one work owner.** Add to `CheckoutWorkBuilder` and
  `performCheckoutWork` only what the cases show they need: pushing the
  worktree's branch to its remote story branch, and another writer publishing
  trunk work without the checkout taking it in (today's
  `trunkCommitFromAnotherWriter`, which `publishTrunkWork` already does
  internally). No second representation of commits or pushes.
- **What stays a visible action.** Pushes to trunk after a prepare, lost or
  refused pushes, the project checkout's fetch and reset, ref and reflog
  deletion, GC, worktree retirement, `resolveMerge`, record deletion and
  attempt-file corruption. A competing trunk writer stays a step of the case,
  spelled as declared work at the point it happens.
- **Real conflicts.** A declared conflicting story and trunk change on
  `shared.txt` still stops the installed integration on a real conflict; the
  recovery spec keeps asserting that stop before it resolves.
- **Spec files stay small.** `retained-landing-after-expiry.spec.ts` is at
  250 lines and `story-branch-landing-capture.spec.ts` at 250; migration must
  shrink them. Split a spec by the promise it proves if one would grow.

## North Star

[Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
the slices delete `retainedLandingExpiryLaunch.ts` and the callback paths of
`storyBranchIntegration.ts`, add no wrapper, and extend only MakeMe builders
and the checkout-work performer they apply. The changed backend specs stay on
plain Vitest under
[Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).

## Decisive premises

| Premise | Consuming operation | Observation | Result |
| --- | --- | --- | --- |
| A declared settled launch gives `handleLanding` the state `settleRetainedLaunch` gave: a record before any prepare is refused, and after prepare, push and record, deleting the record refuses the capture. | Backend `handleLanding` record and prepare, `deleteRecord`. | Scratch `dashboard/backend-tests/launches/` spec with an `aDoneCaptureCase` isolated launch, the attempt built as in Current decisions, and a declared `draft` commit; asserted 409 “This comparison was not retained for this launch before publication.”, no landing or preparations, then `recorded` and 409 “The reporting session was deleted.”. Run with `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- <scratch spec>`. 2026-12-01 at 8dd7dbda8. Spec reverted. | Passed, 276 ms. |
| Declared checkout work on a real launched one-shot worktree gives the installed delivery and resume the same comparison. | Installed managed delivery and resume CLIs in `e2e/review/one-shot-landing-capture-cli.spec.ts`. | Scratch edit replacing `commit(established.workspace, "managed.txt")` with `performCheckoutWork({ integration: established.workspace, fixture: origin.machine }, makeMe.aCheckoutWork.committing("managed", …).please())`. Run with `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=<tmp> npm run --silent test:e2e -- review/one-shot-landing-capture-cli.spec.ts`. 2026-12-01 at 8dd7dbda8. Edit reverted. | Passed; strict status passed, run 18.9 s. |

Unverified remainder: the expiry cases age the declared `settledAt` with fake
timers the same way they aged the replayed one; slice 1's proof observes it.
The branch-push and other-writer steps are new performer kinds whose proof is
slice 4's specs.

## Ordered slices

Budget for every slice: 15 active minutes, excluding commands.

### 1. Retained launches settle from declared state

Type: Behavior
Status: done

Behavior: a retained landing case starts from a declared settled launch with
its authority, published identity and declared result → capture refusals,
attempt-loss refusals, deletion with pin-cleanup failure and the aged receipt
answer as today, typed and through the installed retry.

- Replace `retainedLandingExpiryLaunch.ts` with the declared settled launch
  and, for the deletion and capture-refusal cases, the declared later launch.
  A declaration used by one spec stays in it.
- Migrate `retained-landing-capture-refusals`, `-expiry-refusal`,
  `-deletion` and `-expiry-receipt`.

Proof: those four specs pass through the backend command in Local
verification.

Accepted proof: authored lint and the four backend specs passed (5 tests).
The installed retry and typed capture both refused the deleted launch, leaving
the later record and pins intact. Expiry cases used the declared settlement
time and proved attempt-loss refusal, durable tombstone on pin-lock failure,
and receipt replay after workspace removal. The deprecated launch replay
helper had four consumers, all migrated in this slice. The attempt builder's
optional published identity preserves the previous zero- and one-argument
forms. Dashboard typecheck passed.

### 2. Retained, pending and story-bound captures compare named revisions

Type: Behavior
Status: done

Behavior: a retained record after expiry, a landing accepted before native
binding, or the landing owner's refusal table starts from a declared launch
or workspace with a named base and result → the recorded, replayed,
`pending-native-session` and refusal answers and held pins are unchanged.

- Migrate both cases of `retained-landing-after-expiry.spec.ts` (the first
  from its real `attemptRun` to a declared settled launch),
  `pending-landing-binding.spec.ts`, and the landing-owner case of
  `story-bound-landing-capture.spec.ts`. Its first case keeps the real Start.
- Remove `launchLanding.ts`'s `commit` and `git` from these imports.

Proof: those three specs pass.

Accepted proof: authored lint and all three backend specs passed (5 tests).
The retained record imports its declared attempt authority and settlement
through real binding, then records and replays with the same pins after
expiry. Pending capture and completion remain independent before and after
native binding. The landing owner rejects the unchanged authority variants,
keeps trunk at the declared base until the visible push, and then records the
named pair pending native identity. The real Start handoff still passes.

### 3. One-shot captures declare their results and the competing writer

Type: Behavior
Status: done

Behavior: a real one-shot launch whose worktree results and another writer's
trunk commit are declared work → retained capture through retirement and GC,
the installed delivery and resume CLIs, and lost-push and lost-write recovery
answer as today.

- Migrate `e2e/review/one-shot-landing-capture.spec.ts`,
  `-capture-cli.spec.ts` and `-recovery.spec.ts`. The other writer and the
  newer trunk are declared work on the project checkout at the point each
  happens; its fetch and reset stay visible.

Proof: those three E2E specs pass through the E2E command.

Accepted proof: authored lint and all four Chromium tests passed on the
first attempt across the three E2E specs. The real launches retained their
accepted comparison through retirement and Git GC. Both installed CLIs used
the launch's reporting context. The recovery case kept the project checkout's
fetch/reset visible and recovered the exact original pair after lost push,
write and acknowledgement.

### 4. Story Branch Mode landings declare story and trunk work

Type: Behavior
Status: done

Behavior: a real Story Branch Mode launch whose story commit is declared and
pushed to its branch, with another writer's declared trunk advance, local
work, or a declared conflicting `shared.txt` → integration capture, later
publication, conflict preservation and recovery, and the retained unfinished
landing answer as today.

- Add the branch-push and other-writer publication steps to
  `CheckoutWorkBuilder` and `performCheckoutWork`.
- Give `claimedLaunchWithStoryCommit` declared story, local and trunk work.
  Interim: its callback options remain for the callers slice 5 migrates.
- Migrate `e2e/review/story-branch-landing-capture`, `-later-publication`,
  `-recovery` and `story-branch-retained-landing`, including `conflictedLaunch`
  and `storyChangesShared`; `resolveMerge` stays an action.

Proof: those four E2E specs and `story-branch-landing-context.spec.ts` pass,
and so do the Distribution repository builder tests in Local verification.

Accepted proof: 16 Chromium tests passed on their first attempt across the
five planned specs and six reached Intent, Review, and automatic-start specs.
The real integration stopped on `shared.txt` and recorded the resolved merge
pair. A racing writer advanced trunk between preparation and push, causing
the push to be refused. The later repair preserved the original receipt. The retained unfinished case
proved its published prefix, local suffix and usable next slice. The capture
spec retained its test grouping and passed a focused three-test run. Nine
Distribution repository suites and the native evidence identity check passed.

### 5. Every claimed-launch caller declares its work; the callbacks go

Type: Behavior
Status: done

Behavior: the Intent, session and automatic-start cases that reuse the
claimed launch or another writer's trunk commit start from declared work →
their answers are unchanged, and the helper has one declared form.

- Migrate `storyBranchLandedReview.ts`, `retainedIntentLanding.ts`,
  `storyBranchRecordedLanding.ts`, `e2e/launches/automatic-start.spec.ts`,
  `automatic-start-messages.spec.ts`, `e2e/intent/intent-done-prior-execution`,
  `intent-done-retained-landing`, `e2e/sessions/admitted-session-completion`
  and `dashboard/backend-tests/sessions/admitted-session-shared-checkout-completion`.
- Delete the callback options, `trunkCommitFromAnotherWriter`,
  `anotherWriterClone` and `storyChangesShared` once unused.
- Record a before and after comparison under ADR 0010 for two representative
  cases, `retained-landing-capture-refusals`' deleted-launch case and
  `story-branch-landing-recovery`'s conflicted case: construction lines,
  hidden steps and focused runtime, measured relatively under load.

Proof: `grep -rn` finds no importer of the deleted names; lint and the
dashboard typecheck pass; every spec served by the migrated support modules
(`grep -rl` their names under `dashboard/` and `e2e/`), the backend
`launches/` group and the E2E `review/` story-branch and one-shot specs pass.

Accepted proof: all 21 scoped Chromium tests and 529 backend checks passed on
first attempts after preserving the claim author on the prior Intent
increment and the real authored Review completion. The backend launch group
and admitted shared-checkout spec covered 499 Vitest and 30 Chromium cases.
Every former caller uses declared work and the legacy names have zero code
references. The nine repository suites, native evidence identity, authored
lint and dashboard typecheck passed. Full lint passed after selective
formatting in guarded delivery.

## Execution complete

Product advice: no change. The test fixtures now declare launch authority,
checkout work and named comparisons through the existing builders. Unit
checks still observe typed refusal, binding, expiry and pins. The E2E checks
exercise the real Start, Git and receiver paths for publication, recovery and
retirement. The two focal measurements are descriptive, with the original
planning priorities still applicable. The project product review found no
correction to queue. Process review remains due in wrap-up after the Intent
Coverage result.

## ADR 0010 comparison

Construction counts use formatted lines at the scenario's setup sites,
excluding unchanged test operations and assertions. Where a declaration is
shared within the spec, its local lines are reported separately. Times are
per-test observations on this Mac under ordinary concurrent load. One
before/after pair supports a descriptive comparison only.

- Deleted launch refusal (`retained-landing-capture-refusals.spec.ts`): six
  construction lines invoked the shared replay before, including the later
  launch helper call. The declared form has 48 construction lines and a
  13-line spec-local declaration reused by both cases. The old shared module
  hid origin preparation, real Start settlement, trunk discovery, creation
  of both result commits, and the later launch's prepare, push and record.
  The new case names both launches and comparisons, and shows the later
  prepare, push and record at their execution point. The same two-test spec
  reported 1,232 ms for this case at the Take and 414 ms at `9911d799e`, with
  1-minute host load 5.09 at the latter launch. Whole-spec times were 5.11 s
  and 7.09 s, respectively.

- Conflicted integration (`story-branch-landing-recovery.spec.ts`): the
  two-line setup call now reaches 24 declaration lines in the same spec.
  Previously, the shared helper supplied the story edit, its branch push,
  and the competing writer's trunk edit through imperative calls. The local
  declaration shows both `shared.txt` contents and the competing publish.
  The shared launch still performs the declared branch push. The case
  observes the real stopped merge, resolves it, and checks the captured
  pair. The same one-case browser selection passed without retries at the
  Take and on the slice 5 candidate, with 3,600 ms and 3,452 ms per-test
  times. The 1-minute host load at the latter launch was 6.38.

## Story obligations

### G1. The claimed launch still accepts work callbacks

Reported: slice 4 — "Interim: its callback options remain for the callers slice 5 migrates."
Story clause: "takes declared story, local and trunk work"
Disposition: proved by slice 5: retired-symbol search across dashboard, e2e and Distribution, and direct reader checks in all 21 scoped Chromium and 529 backend cases

## Concern review

Refinement was not needed: each slice owns one family and one proof loop,
slice 4 builds the work steps slice 5 reuses, and the interim callback form
is named with its replacing slice. No slice-specific concern remains.

## Local verification

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Keep default test timeouts; never use `test.slow()`.

- **Backend specs:** `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- <paths>`.
- **E2E specs:** `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=<tmp> npm run --silent test:e2e -- <paths relative to e2e/>`.
- **Node checks:** `PATH=/opt/homebrew/bin:$PATH bash scripts/test.sh <paths>`.
- **Lint and typecheck:** `npm run lint` and `npm run typecheck:dashboard`.

The `Distribution/tests/support` builder change in slice 4 is loaded by
distributed and native consumers. Run
`Distribution/tests/support/repository-*.test.mjs` and the native
import-closure check
(`Distribution/evaluation/tests/native-harness/native-evidence-identity.sh`)
in slice 4 and whenever that builder changes again.

Run long local gates from a fully awake macOS machine on AC power under
`caffeinate -s -i`.
