# Finish wrap-up when CI skips a bookkeeping-only commit

**Source:** [SEED-466](../../seeds/SEED-466-finish-wrap-up-after-ci-skips-bookkeeping.md#finish-wrap-up-after-ci-skips-bookkeeping)

**Identity:** SEED-466#finish-wrap-up-after-ci-skips-bookkeeping

## Goal and scope

Allow `trunk-closure.mjs finish` to retire a clean, owned worktree for an
accepted GitHub Actions push closure whose entire change is excluded by the
published workflow. The selected check's current successful push attempt for
the direct parent supplies the gate evidence. The completion receipt names
both SHA values and the parent run and attempt. A retry can settle an already
accepted closure without pushing it again or triggering a workflow.

Exact attempts and applicable integrated-state evidence keep their existing
precedence. An observed exact failure or any outstanding actionable failure
still holds retirement, as do unresolved evidence and unconfirmed shutdown.
Custom adapters, Story Branch integration, ordinary increments, and Dashboard
CI proof and timing semantics remain outside this delivery. A session record
still publishes through the existing closure record step when required.

## Current decisions

- Use the published selected workflow at the accepted closure and the verified
  Git comparison on the authorized target. Keep the fallback narrow to a
  single-parent, single-commit push range whose parent is the validation basis.
  Use the publisher's accepted candidate/base on a rewrite and the existing
  closure settlement and recovery context on a rerun. A guessed base from an
  earlier local SHA, unknown publication range, unsupported trigger or pattern,
  or ambiguous provider evidence leaves the closure on its ordinary path.
- **Existing solutions.** The shared [push path reader](../../../Distribution/src/skills/dough-execute-plan/scripts/ci-workflow-path-policy.mjs)
  and [range qualification](../../../dashboard/server/productionQualification.mjs)
  already handle the supported workflow form and lossless changed-path input.
  Move just the dependency-free policy reader and matcher to the installed
  execute-plan payload. Keep the Dashboard's deployment-specific qualification
  and fetch lifecycle with its current owner. GitHub reads belong to
  [CI acquisition](../../../Distribution/src/skills/dough-execute-plan/scripts/ci-runs.mjs)
  and its existing [current-attempt checks](../../../Distribution/src/skills/dough-execute-plan/scripts/ci-integrated-state-policy.mjs).
  The Dashboard's [revision lookup](../../../dashboard/server/baseCiGithubRevisionLookup.ts)
  supplies the existing SHA-addressed GitHub query shape if the regular
  observer listing cannot establish current parent or exact closure facts.
  The shared completion operation owns the deadline, durable handoff, failure
  handling and shutdown. Keep the applicability choice specific to the Trunk
  Mode closure and carry its evidence through that operation. Use the
  session-record and retirement path that already consumes its receipt.
- [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  places proof at the smallest observable boundary. [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#domain-concepts-and-relationships)
  binds CI evidence to the revision measured. Record parent evidence in the
  closure receipt with its own provenance. Leave the closure's exact CI state
  and Dashboard proof and timing readers tied to actual attempts.
- Follow the North Star's [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [plain Vitest for unit tests, Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Reuse the installed-command and GitHub-provider fixtures and existing MakeMe
  builders. Keep any necessary reusable seam in production. The shared pure
  policy has existing Vitest coverage and the installed wrap-up journey uses
  the existing Distribution Node runner.
- Use the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  for all focused checks, refactor and repair handoffs. Apply the project
  [skill authoring guidance](../../../.agents/skills/author-open-dough-skills/SKILL.md)
  to any affected runtime guidance. Edit `Distribution/src/` as the shipped
  source. Use the closure's existing settlement and completion seams to
  stay within the 250-line check. `trunk-closure.mjs` is 244 lines at the
  preparation revision.

## Premises checked during preparation

Observations ran from this preparation checkout at `20ce57b60` before edits.

| Premise and consuming operation | Observation and result |
| --- | --- |
| The selected published workflow excludes the whole reported closure range. | `git show 4b04dc2e3:.github/workflows/ci.yml` and `git diff --name-only --no-renames -z f23540f0e 4b04dc2e3 --` supplied `qualifyChangedPaths` in `dashboard/server/productionQualification.mjs`. The consumer reported six changed paths and zero qualifying paths, then reported `src/file.mjs` as qualifying when added to that input. `git show -s --format='%H %P' 4b04dc2e3` confirmed the direct parent. |
| The provider has a current parent attempt and no exact push attempt at the closure in the reported case. | GitHub's `actions/workflows/ci.yml/runs` queried with `branch=main`, `event=push` and each `head_sha` returned parent run `47279288467`, attempt `1`, completed successfully, and zero runs for full SHA `4b04dc2e3fde7ebe1375a1cdfe86635236095cd0`. [Parent run](https://github.com/terryyin/open-dough/actions/runs/47279288467). |
| The installed closure command publishes and retains the worktree on the missing-run path even beside a green direct parent. | Scratch replay through `deliverBeforeCleanupThroughCli` and `finishThroughCli` ran the installed payload against a bare Git origin, real observer and GitHub-shaped provider. It used the published workflow bytes, `ci.yml`/`push` policy, a `.planning/`-only closure, and parent run `9001` only. After worker coverage showed the parent successful and the closure `undiscovered` with `no_candidate`, the scratch replay stopped the observer to bound the wait. `finish` exited `1` at `completion`, with no closure verdict or run and `cleanup: not-performed`. The remote held the closure while the owned branch and worktree remained. This reproduced the hold without waiting for the normal deadline. |
| The same installed entry point holds retirement for exact failure or a success receipt with an unread owned failure. | `node --test --test-concurrency=1 --test-name-pattern='no CI verdict\|failed CI receipt\|retained shutdown' Distribution/tests/skills/dough-story-wrap-up/trunk-closure-completion-gate.test.mjs` executed all three selected cases. All passed, including preservation of the accepted revision and owned resources. |

## Ordered slices

### 1. Share the published push path policy reader

**Type:** Structure

**Status:** done

Move the dependency-free workflow reader and path matcher from Dashboard to
the execute-plan payload and point the Dashboard production qualification and
direct parser spec at the shared source. Preserve the existing supported
policy and Dashboard qualification outcomes. Keep Git I/O, deployment-specific
errors and deployment lifecycle with their caller. This makes the same
policy available in the installed workspace for slice 2.

**Proof.** The existing backend specs cover supported and ambiguous workflow
syntax, a mixed diff and the production watcher's published Git input. The
typecheck covers the changed Dashboard import boundary.

**Delivered.** The reader now lives at `Distribution/src/skills/dough-execute-plan/scripts/ci-workflow-path-policy.mjs`;
the local gate below passed (11 backend tests, authored lint, typecheck).
The installed `.claude`/`.agents` copies gain it only on reinstall, so slice 2
proof drives the `Distribution/src` payload. From an awake Mac
on AC, run the local gate:

```sh
caffeinate -s -i sh -c 'npm run --silent lint -- --authored && npm run test:dashboard:backend -- runtime/ci-workflow-path-policy runtime/production-qualification runtime/production-watcher-policy && npm run typecheck:dashboard'
```

### 2. Finish an excluded trunk closure using its validated parent

**Type:** Behavior

**Status:** done

At the Trunk Mode closure boundary, evaluate published push exclusion only
for the revision whose completion the command requests. Identify the accepted
single-commit range, read the selected workflow at the accepted SHA and require
the entire changed-path set to match the supported exclusions. Use a
NUL-separated Git comparison with rename detection disabled so both endpoints
are considered. Reuse the GitHub request owner and current-attempt validation
to check the repository, workflow, event, target, SHA, run and attempt. Exact
closure attempts, owned actionable failures and evidence of observation loss
retain their existing handling. Use the existing completion deadline, restart
and confirmed-shutdown rules. Persist only the effective completion evidence
and its identities through the existing receipt and recovery flow. Leave CI
revision coverage and history truthful.

**Proof.** Drive installed `trunk-closure.mjs finish` through the existing
GitHub-shaped provider and bare-remote fixture. Publish a supported workflow
and set up a passed parent run and excluded closure. Assert the accepted
closure, parent revision/run/attempt, zero exact closure verdicts or run
identities, confirmed observer exit, and retirement. Run the accepted-closure
continuation and count pushes to distinguish its ordinary session record from
an extra closure or trigger push. Reuse the same observation boundary for a
mixed-path closure, unsupported policy or uncertain range, a pending or failed
current parent (including a stale success), a different workflow or target,
and an exact or unread owned failure. Assert that those fixtures preserve the
exact or unresolved state and retain resources when completion remains owed.
Use the existing observer stop or controlled bound for negative cases. Make
the positive regression fail on the original behavior or with the new rule
disabled, then pass with the rule enabled.

**Delivered.** `trunk-closure-path-exclusion.mjs` supplies
`excluded_closure_parent` evidence that `completeRevision` uses only while the
live observer shows the closure undiscovered. The positive case waited on the
ordinary path with the rule disabled and passes with it. Eight negative cases,
an exact failure and an unread failure hold as before. The gate below passed
71/71 after refactoring. Untested: a closure that `finish` rebases onto a moved
target, and the observer-less recovery path, which still holds as before. Merge
and root closures are rejected in code only. The parent lookup reads the 100
newest branch runs; an older parent falls back to the ordinary path.

The shared mailbox tests cover completion, pending completion, failed-basis
and current-attempt rules. The Dashboard-facing revision checks exercise
actual attempt lookup and status. From an awake Mac on AC, run the local gate:

```sh
caffeinate -s -i sh -c 'npm run --silent lint -- --authored && node --test --test-concurrency=1 \
  Distribution/tests/skills/dough-story-wrap-up/trunk-closure-path-exclusion.test.mjs \
  Distribution/tests/skills/dough-story-wrap-up/trunk-closure-completion-gate.test.mjs \
  Distribution/tests/skills/dough-story-wrap-up/trunk-closure-rebased-rerun.test.mjs \
  Distribution/tests/skills/dough-story-wrap-up/trunk-closure-codex-owner.test.mjs \
  Distribution/tests/skills/dough-execute-plan/ci-mailbox-complete.test.mjs \
  Distribution/tests/skills/dough-execute-plan/ci-mailbox-pending-completion.test.mjs \
  Distribution/tests/skills/dough-execute-plan/ci-integrated-state-failed-basis.test.mjs \
  Distribution/tests/skills/dough-execute-plan/ci-github-current-attempt.test.mjs \
  Distribution/tests/support/dashboard-ci-adapter-revision-lookup.test.mjs \
  Distribution/tests/support/requested-revision-ci-status.test.mjs'
```

## Refinement and concerns

Slice refinement was unnecessary. The shared policy move has immediate
Dashboard proof and enables one wrap-up outcome with one owning proof route.
The review identified no remaining slice-specific concern.

## Execution complete

Product advice: no change. The delivered rule completes only a single-commit
closure that the published push trigger wholly excludes, on its parent's
current successful attempt, and leaves every unproven case on the ordinary
path, which matches the story. Process review is deferred into wrap-up
because the CI repair (`bc06380d`) split an existing E2E case.
