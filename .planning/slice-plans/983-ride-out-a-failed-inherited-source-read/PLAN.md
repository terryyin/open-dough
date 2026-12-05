# Ride out a failed read of the inherited CI source

**Identity:** SEED-469#ride-out-a-failed-inherited-source-read

**Source:** [Ride out a failed read of the inherited CI source](../../seeds/SEED-469-inherit-ci-status-through-skipped-commits.md#ride-out-a-failed-inherited-source-read),
a correction from the execution retrospective of
Inherit CI status through commits excluded from CI (`97ac1972962c90e17db9e54dbe40c23509fec6ed:.planning/seeds/SEED-469-inherit-ci-status-through-skipped-commits.md`, section `inherit-ci-status-through-skipped-commits`)
(SEED-469#inherit-ci-status-through-skipped-commits).

## Provenance

Reviewed execution: plan 980 (`97ac1972962c90e17db9e54dbe40c23509fec6ed:.planning/slice-plans/980-inherit-ci-status-through-skipped-commits/PLAN.md`),
all three slices done. Its commits: `317cb1687` (Take, planning only),
`079a326c4` (push exclusion and attempt identity), `c017220c2` (observer
inherits through excluded commits), `338fa2ca2` (completion and recovery on
the inherited source), `ef8de263f` (execution-complete record). The original
contract stands except for the one clause changed below.

Trunk state at integration: trunk's plan 982 had merged the failed-basis and
replaced-basis tests into `ci-integrated-state-unproved-basis.test.mjs` and
cut the installed closure journeys. The integration merge therefore already
removed "an unsupported push trigger policy", "a parent run of a different
workflow" and "a parent run on a different target" from
`trunk-closure-path-exclusion.test.mjs`, and added the range case "a source
whose current attempt ran for another workflow is unavailable". Slice 1 keeps
that case, and slice 4 is left with the rename.

## Goal and scope

Completion of a revision excluded from CI survives one failed provider read
of its source run. The tests around a revision with no run of its own say
when a parent's run answers for it.

Included: the failed-read tolerance and its proof, the saved-success
identity, the older missing-run tests, and the trunk finish test names and
held cases. Excluded: the exclusion proof, workflow triggers, the receipt's
other fields, per-poll request cost, and the installed copies under
`.agents/` and `.claude/`, which a release updates.

## Current findings

1. One failed read of the source attempt ends completion and stops the
   observer. `ci-excluded-revision.mjs` turns a thrown `readCurrentAttempt`
   into `inherited.gap`, `effectiveCoverage` makes that an immediate
   `inherited_source_unavailable` outcome, and `completeRevision` then stops
   the mailbox. A failed listing tolerates two consecutive errors, and the
   integrated judge keeps the same read failure non-terminal.
2. Older tests state the rule the story reversed and pass only because
   their repositories publish no push exclusion:
   `ci-revision-coverage-missing-exact-run.test.mjs` ("A's green run never
   stands in for a registered descendant"),
   `ci-mailbox-await-missing-exact-cases.mjs`,
   `ci-revision-coverage-unregistered-parent-failure.test.mjs`,
   and `ci-integrated-state-unproved-basis.test.mjs` ("A's run never decides
   B").
3. `trunk-closure-path-exclusion.test.mjs` and its fixtures keep the name of
   a deleted script, and its held-case table repeats through the installed
   finish what the range cases prove at the coverage boundary.
4. The saved-success identity hashes `inherited.registered`, an ownership
   annotation set in `ci-mailbox-await.mjs` `recordedCoverage`. A changed
   flag after the completion cap would turn a retained success into
   `completion_expired`.

## Preserved promises and the one changed clause

Developer decision, 2026-12-05: "yes, go with your recommendation". It
changes the story clause "an unavailable source produces an explained gap
without waiting for a run at the skipped SHA" for failed reads only. A
thrown source read counts toward the poll's existing consecutive-error
tolerance, and persistent failure ends as unavailable observation. A source
attempt on another target, under another check, or for a changed run stays
an immediate `inherited_source_unavailable` gap. No wait starts for a run at
the skipped revision. Everything else plan 980 delivered stays: one
projection for wait, completion and recorded verdict, exact evidence first,
a validated later descendant, ownership and acknowledgement of failures,
shutdown and retirement gates.

## Current decisions

- Reuse the watcher's consecutive-error count in `watch-ci-execution.mjs`
  (found by search of the observer; no second tolerance). Today that count
  covers a failed listing and a failed failure inspection. An error thrown
  from the coverage step ends observation at once, so the failed source read
  must reach the count as its own reported fact. Other coverage errors keep
  ending observation.
- In a poll with a failed source read, the affected revision records no
  inherited evidence and its wait goes on. Every other revision's record and
  any failure event of that poll are still published. The same poll's
  successful failure inspection must not reset the count: it resets only
  after a poll whose source reads all succeeded.
- Following [runtime failure handling](../../../Distribution/src/skills/dough-slice-planning/references/architectural-thinking.md#runtime-failure-handling),
  the read failure propagates to the poll with its original cause as the
  loss reason. The catch that turned it into a gap goes.
- North Star: [Resolve effective CI status in the execution observer](../../NORTH-STAR.md#resolve-effective-ci-status-in-the-execution-observer).
  The observer keeps owning the source read and its failure, and completion
  only consumes the mailbox. No topic changes.
- [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  and [ADR 0006](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md)
  apply. The edit to `ci-completion-wait.md` follows
  [author-open-dough-skills](../../../.agents/skills/author-open-dough-skills/SKILL.md).
- Every file this plan expects to edit is under 250 lines.
  `ci-excluded-revision-test-fixtures.mjs` has 242, so new setup goes into
  the case file or reuses the provider fixture's `answer`.
- The correction starts from a trunk that contains the reviewed commits.

## Decisive premises

Observed in this checkout at `ef8de263f`, Node 24.21.0, 2026-12-05. Scratch
files lived outside the checkout and are removed. The one scratch edit is
reverted.

| Premise and consuming slice | Observation and result |
| --- | --- |
| One failed source read ends completion today (slice 1). | Scratch `node --test` probe: `createPolledHistory`, a real mailbox, one `observeRevisionCoverage` poll whose `readCurrentAttempt` throws `HTTP 502`, then `completeRevision`. Receipt: no verdict, `unresolvedReason: "inherited_source_unavailable"`, detail `Error: HTTP 502`, and completion went on to shutdown. The new guarded case fails on this behavior. |
| A thrown coverage step is outside the consecutive-error count (slice 1). | Scratch probe: `watchCiExecution` over the in-process `githubApi` with `observeCoverage` throwing once. One poll, then `CI_MONITOR_UNAVAILABLE` with cause `observation_error` and the thrown reason. A plain rethrow would end observation on the first failure. |
| The installed journey can fail one source read (slice 1). | Read of the fixture the journey runs: `instrumented-github-test-fixtures.mjs` answers a route from `state.answers[route]` before its recorded facts, `integratedStateGithub.answer(route, answer)` sets that entry, and an `undefined` answer drops it on publish, which restores the recorded run. `trunk-closure-path-exclusion-test-fixtures.mjs` `answerJson` already overrides `runs/<id>`, and `ci-github-diagnostic-logs.test.mjs` passes with a failing answer (`head: "HTTP/2.0 503 Unavailable"`, `code: 1`, `stderr`). `asked()` lists the requested routes. |
| The surviving case catches a lost exact attempt (slice 3). | Scratch edit disabling exact attempts in `observeRevisionCoverage`, then `bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-revision-coverage-missing-exact-run.test.mjs`: both cases failed at `afterExact.state` (`undiscovered`, expected `success`). |
| The older tests hold only without a published exclusion (slice 3). | Read: none of the five files nor `Distribution/tests/support/repository-fixture.mjs` publishes `.github/workflows` with `paths-ignore`; `ci-integrated-state-failed-basis.test.mjs` also passes no `pushExclusionPolicy`. They assert the revision's own `state`, which stays `undiscovered` under inheritance too. |

## Ordered slices

### 1. Completion rides out a failed read of the inherited source

Type: Behavior
Status: done

Behavior: D sits behind excluded pushes after green A, and GitHub fails the
read of A's run once → `complete-revision` for D → the receipt is success
from A after the next clean poll, with confirmed shutdown and no
unavailable-observation event. Three consecutive failed reads end
observation as unavailable with the read's error. A source attempt on
another target, under another check or for a changed run is still an
immediate `inherited_source_unavailable` gap.

Replace the range case "a proven skip whose source cannot be read is a
specific gap, not a wait" with the failed-read outcome at the coverage
boundary: no inherited evidence for that revision, other records published,
the failure reported to the poll. Add the different-check mismatch beside
the different-target case. Update the `inherited` gap sentence in
`Distribution/src/skills/dough-execute-plan/references/ci-completion-wait.md`
to the mismatch meaning.

Proof: one installed `complete-revision` case in
`ci-excluded-revision-completion-cases.mjs` that fails the source run's
route before observation starts, launches completion once that route was
asked, then restores it. One watcher case for the third consecutive failed
read and one for a clean poll resetting the count. The changed range cases.

Delivered: a failed read rejects as `InheritedSourceReadFailed` with the
read's error as `cause`; the coverage step publishes every record and then
rejects, and the watcher counts it. The two watcher cases live in the new
`watch-ci-execution-source-read.test.mjs`, because both existing watcher
files would pass 250 lines. The different-check mismatch is the existing
range row "a source whose current attempt ran for another workflow is
unavailable", so no second row was added. The installed case passed 12 of 12
runs at four in parallel (load average about 8).

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs Distribution/tests/skills/dough-execute-plan/watch-ci-execution-source-read.test.mjs Distribution/tests/skills/dough-execute-plan/watch-ci-execution-coverage.test.mjs Distribution/tests/skills/dough-execute-plan/watch-ci-execution-failures.test.mjs Distribution/tests/skills/dough-execute-plan/ci-mailbox-completion-unavailable.test.mjs Distribution/tests/skills/dough-story-wrap-up/trunk-closure-inherited-completion.test.mjs
```

### 2. A saved inherited success keeps one identity whoever registered its source

Type: Behavior
Status: done

Behavior: a success for D inherited from A is saved, and a later read
reports `inherited.registered` differently → completion repeats D → the
saved success is the same result. A rerun of the source is still a
different one. The receipt keeps `registered`.

Proof: one case beside "a saved inherited success is the same result under a
changed integrated judgement…" in
`ci-mailbox-completion-success-identity.test.mjs`.

Delivered: `successfulEvidenceIdentity` in `ci-mailbox-completion-state.mjs`
leaves `inherited.registered` out of the hash. A success saved by the earlier
code hashes differently, so a completion in flight across an update saves it
again before the cap.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-mailbox-completion-success-identity.test.mjs Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs
```

### 3. The older missing-run tests state when no parent answers

Type: Structure
Status: done

Weakness removed: the suite documents two opposite rules, and the
precondition that separates them is invisible. External behavior is
unchanged; no production file changes.

- Name "with no published push exclusion" in the test names and header
  comments of `ci-revision-coverage-missing-exact-run.test.mjs`,
  `ci-revision-coverage-unregistered-parent-failure.test.mjs` and
  `ci-integrated-state-unproved-basis.test.mjs`. Replace "never stands in"
  and "never decides" with that precondition.
- Remove `ci-mailbox-await-missing-exact-cases.mjs` and its import in
  `ci-mailbox-await.test.mjs`. Survivors:
  `ci-revision-coverage-missing-exact-run.test.mjs` (own state stays
  undiscovered, a late exact attempt decides B) and "a late exact failure at
  the requested revision wins over the inherited green" in
  `ci-excluded-revision-journey-cases.mjs` (the wait returns the exact
  failure).
- Remove "docs-only B on a failed unregistered parent stays without a
  verdict while no descendant validates it" from
  `ci-integrated-state-unproved-basis.test.mjs`. Survivor: "an adapter with no
  skip evidence leaves an unproven skip on its exact path" in
  `ci-excluded-revision-range-cases.mjs`.
- Keep the late exact attempt deciding B, no failure event for an
  unregistered parent, and descendant validation.

Expected saving: two cases, about 2.7 s of summed case time in
`slice3-proof-6.log` of the reviewed execution.

Proof: the edited files and the survivors pass.

Delivered as planned; the four edited files run 26 cases. The refactor pass
was skipped: the change is confined to this slice's subject specs.
`ci-command-adapter-history-coverage.test.mjs` and
`docs/custom-ci/custom-ci.md` keep their unconditional wording, which holds
for a custom adapter because it publishes no exclusion.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-mailbox-await.test.mjs Distribution/tests/skills/dough-execute-plan/ci-revision-coverage-missing-exact-run.test.mjs Distribution/tests/skills/dough-execute-plan/ci-revision-coverage-unregistered-parent-failure.test.mjs Distribution/tests/skills/dough-execute-plan/ci-integrated-state-unproved-basis.test.mjs Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs
```

### 4. The trunk finish tests carry the name of the inherited completion they cover

Type: Structure
Status: done

Weakness removed: a test file named after a deleted script, and installed
finish journeys repeating coverage-boundary proof. External behavior is
unchanged; no production file changes.

- Rename `Distribution/tests/skills/dough-story-wrap-up/trunk-closure-path-exclusion.test.mjs`
  to `trunk-closure-inherited-completion.test.mjs` and its
  `-test-fixtures.mjs` companion to match. The test file is the fixtures'
  only importer.
- In the table "…keeps the closure unresolved and retains the worktree and
  branch", keep "a closure changing a path the push trigger runs for", "a
  pending current parent" and "a stale parent success replaced by a running
  attempt". Remove "an unsupported push trigger policy", "a parent run of a
  different workflow" and "a parent run on a different target". Survivors in
  `ci-excluded-revision-range-cases.mjs`: "a workflow outside the supported
  push policy leaves an unproven skip on its exact path", "a source whose
  current attempt ran for another workflow is unavailable" and "a source
  whose current attempt ran for another target is unavailable".

Expected saving: three installed finish journeys.

Proof: the renamed file and the range cases pass.

Delivered as the rename alone: the table already held exactly the three kept
rows, and no header or test name mentioned the deleted script. The renamed
file runs 10 cases. CI shards it by the directory glob, so its shard is
unchanged. The refactor pass was skipped: a rename of this slice's subject
specs.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-story-wrap-up/trunk-closure-inherited-completion.test.mjs Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs
```

## Execution complete

Product advice: no change. The review compared the four delivered slices
with the correction's scope and found no defect, residue or drift: the failed
read reaches the observer's one error count, no coverage event is lost on
such a poll, and no shipped text still states the reversed rule.

## Story obligations

### G1. The installed failed-read case depends on timing
Reported: slice 1 — "If the test process were starved for three whole observer polls before the restore, the case would fail."
Story clause: "A failed read of the source attempt counts toward the observer's existing consecutive-error tolerance"
Disposition: proved by slice 1: `ci-excluded-revision.test.mjs` passed 12 of 12 runs at four in parallel under load average 8 (`slice1-stress-*.log`); the count itself is proved without timing in `watch-ci-execution-source-read.test.mjs`, and a starved run fails on the `readMailboxEvents` assertion instead of passing falsely.

### G2. The changed registration is staged at the completion state
Reported: slice 2 — "It stages the flag (false when saved, true at the later read) rather than driving `completeRevision` past the cap with a really changed registration."
Story clause: "A saved inherited success keeps one identity whoever registered its source"
Disposition: proved by slice 2: "a saved inherited success is the same result once its source is reported as registered by this execution, and its receipt keeps who registered it" in `ci-mailbox-completion-success-identity.test.mjs` observes `completionState.success`, the one comparison `completeRevision` makes for a repeated completion; the first case of that file drives that branch through `completeRevision`, and `recordedCoverage`, the only writer of the flag, is unchanged.

## Delivery and proof gates

Use the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for each proof, delegation and repair. Apply [AGENTS.md](../../../AGENTS.md)
to test selection, the default test timeout and skill authoring. Before each
delivery, run independent post-change refactoring, repeat the affected
proof, then commit and monitor the published increment through the
execution workflow. Local gate: run long macOS checks on a fully awake
machine on AC power under `caffeinate -s -i`. The focused commands assume
the locked project dependencies and `/opt/homebrew/bin` first on `PATH`.

Slice-plan refinement was not needed: four slices, each one outcome with its
own proof loop. No remaining slice-specific concerns were identified.
