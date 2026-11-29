# Deliver CI repairs without staging an unchanged or parked plan

**Source:** [SEED-345](../../seeds/SEED-345-session-token-efficiency.md#deliver-repairs-without-staging-the-plan)

**Identity:** SEED-345#deliver-repairs-without-staging-the-plan

## Goal and scope

Let a coordinator publish a CI or flake repair in an established planned
execution while preserving an unchanged plan or leaving an unfinished slice's
plan edits uncommitted. A repair can include plan changes it actually owns
and leaves slice status alone. The normal slice completion path, the CI pause
and restore procedure, and directory ownership rules retain their existing
contracts. The [retained finding](../../../docs/maintainer/findings/ODF-562.md)
records five refusals with a manual workaround.

## Current decisions

- Reuse planned non-completing delivery. In [fresh preparation](../../../Distribution/src/skills/dough-execute-plan/scripts/execution-increment-preparation.mjs),
  `progress: true` already keeps planned context and checks obligations without
  marking the selected slice done. Require whole-plan ownership when fresh
  delivery itself marks completion. For a repair leaving status alone,
  use the existing exact-file and staged-change declarations to identify the
  repair. Keep the plan path and selected slice as planned context.
- Keep one guarded preparation, commit and publication path.
  Planned context remains available for obligation checks. The
  [CI repair stash](../../../Distribution/src/skills/dough-execute-plan/references/ci-monitor.md#handle-a-notification)
  protects unfinished work across the pause. Staging controls which edits
  reach the repair commit.
- Apply [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  by mapping staging to owned changes and proving the result at the installed
  entry point. Follow [ADR 0005 — Native validation and A/B testing](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
  with deterministic Git proof at the shared CLI. The evidence concerns the
  shared guard used by hosts.
- Under [ADR 0006 — Write skills for executing agents](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md),
  teach the coordinator the repair request and staging at the delivery step
  in the distributed source. Distinguish a repair from progress awaiting
  hosted proof in the follow-up instructions. Use
  [maintainer skill authoring guidance](../../../.agents/skills/author-open-dough-skills/SKILL.md)
  for a representative guidance walkthrough and normal release delivery.
- Follow the North Star topics
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Exercise the installed CLI with the existing Distribution Node test fixture,
  keeping scenario facts and Git observations in the cases.

## Decisive premises

Observed at `3eebea3c809a493819f0e78dab827fac5e030013` from the preparation
checkout, on macOS with Node 24.21.0. The
[fresh fixture](../../../Distribution/tests/skills/dough-execute-plan/execution-increment-fresh-test-fixtures.mjs)
deployed the distributed source and invoked its actual `fresh` CLI with
`--authority publish --mode story-branch` against a local Git remote, with a
controlled CI adapter and a published base containing the plan. The request
used a real plan and selected a previously completed slice.

| Consuming operation | Result |
| --- | --- |
| Fresh preparation with the repair file as sole owned path | Both an unchanged plan and a plan with unstaged proof edits refused at context with “the plan must be included in ownedPaths,” with and without `progress: true`. HEAD, remote tip, index and working plan held, and the commit hook did not run. Naming the unchanged plan as owned was the positive control. The CLI published a repair-only commit and attached observation. |
| The same CLI in an isolated deployed copy, with the guard conditioned on whether delivery marks completion | `progress: true` accepted all three repair examples. In the unchanged and parked cases, the accepted commit changed only the repair file and kept the committed plan bytes. Parked bytes stayed in the worktree. Explicit whole-plan ownership committed the intended proof edit without changing status. An undeclared staged plan refused at staged ownership and retained its index bytes and remote tip. The probe copy and remote were removed. |
| Existing completion, progress, exact ownership, publication and pause/restore checks | `caffeinate -s -i env PATH="/opt/homebrew/bin:$PATH" bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/execution-increment-fresh-*.test.mjs Distribution/tests/skills/dough-execute-plan/ci-repair-stash.test.mjs` exited zero on the unchanged source. The repair-specific cases still need to be made permanent and run against the delivered source. |

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Run the focused Distribution checks below on a fully awake Mac on AC power
under `caffeinate -s -i` per [AGENTS.md](../../../AGENTS.md). Apply
[Dough MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) before authoring
the selected non-browser cases. Record the
[consumer trace](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace)
for `fresh` callers, including ordinary planned completion, hosted progress,
quick work and the owned CI repair guidance. Accept proof and apply the
existing refactor and delivery gates.

## Execution context

- Story Branch Mode in `.worktrees/deliver-ci-repairs-without-staging-an-unchanged`
  under the Open Dough checkout. Publisher `dashboard-territory.local-open-dough`,
  agent `Akiho-chan`, integration target `origin/main`.
- Take `472257b831f3c9644d9bcbb4d14362fe34bf2c93` was accepted on
  `origin/codex/deliver-ci-repairs-without-staging-an-unchanged` and `origin/main`.
  Starting revision `c85696f635dc4915d77f4dfd001ece72adc6cff8`.
- Push CI is GitHub Actions `ci.yml` in `terryyin/open-dough`. The Codex stream
  for the execution branch is owned by `akiho-repair-179053e1`, mailbox
  `/tmp/dough-ci-501/watch-F5SaRf`, PID `32337`, cell `g72:7`, shell session `42075`.

## Ordered slices

### 1. Publish the owned repair while preserving unrelated plan edits

Type: Behavior

Status: done

Behavior: In planned execution, after proof acceptance, submit an owned
repair through guarded `fresh` using `progress: true`. The existing staging
declarations determine whether the plan belongs to the commit. Keep the
ordinary completion path's plan ownership check and status mutation. Teach
repair callers how to submit this request using
[fresh-increment.md](../../../Distribution/src/skills/dough-execute-plan/references/fresh-increment.md)
and [deliver-the-change.md](../../../Distribution/src/skills/dough-execute-plan/references/deliver-the-change.md).
Keep the hosted-proof follow-up for progress that publishes to obtain that
proof. Use the existing CI observer and recovery.

Proof: In `Distribution/tests/skills/dough-execute-plan/execution-increment-fresh-repair.test.mjs`,
reuse the deployed CLI, the existing temporary Git remote and the controlled
CI adapter. An already-published plan is setup. Inspect the remote's
accepted revision, its file list and committed plan, the working plan and
the index. For unchanged and parked plans, assert that only the fix ships
and the working plan is byte-for-byte what it was. With owned plan evidence,
assert that the commit includes the intended evidence with status intact.
Name the selected slice in the request and check that an ordinary completion
request omitting ownership still refuses before mutation. Stage a plan edit
outside the repair's declarations to verify refusal and preserve the index.
Use existing cases for ordinary done, hosted progress, generation, hooks,
exact-file ownership, candidate recovery and CI stash/restore.

Run `caffeinate -s -i env PATH="/opt/homebrew/bin:$PATH" bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/execution-increment-fresh-*.test.mjs Distribution/tests/skills/dough-execute-plan/ci-repair-stash.test.mjs`.
Walk the taught repair through [the CI notification procedure](../../../Distribution/src/skills/dough-execute-plan/references/ci-monitor.md#handle-a-notification)
and the guarded request above. Update [ODF-562](../../../docs/maintainer/findings/ODF-562.md)
with the observed response when delivered and identify the first containing
release when published, under [ADR 0003 — Release lifecycle and versioning](../../../docs/adrs/0003-tagged-release-versioning-accepted.md).

## Accepted proof

The new deployed `fresh` cases reproduced the pre-change context refusal.
With the guard conditioned on ordinary completion, all six cases passed.
The accepted remote revision contained only `work.txt` for unchanged and
unstaged plan edits. The plan in the commit and index matched the published
base, and the working plan retained its exact bytes. Whole-file and staged-only
plan ownership carried the intended proof with slice status intact. Ordinary
completion without whole-plan ownership and repair with an undeclared staged
plan refused before the commit hook and preserved the index and remote tip.

Both the planned AC-powered focused command and the same command wrapper for
`execution-increment-fresh.test.mjs` exited zero. The consumer trace followed
the shared CLI and API into `commitPreparedExecutionIncrement`. Existing
deployed-entry cases cover ordinary completion and obligations, hosted proof
while a slice is open, quick work and staged ownership, publication and
recovery. The stash suite covers pause/restore. The representative guidance
walk reached the new repair request from the CI notification procedure and
reserved the hosted-proof wait for callers that still need that evidence.

## Preparation assessment

One Behavior fits the 15-active-minute budget because the same guard and
installed CLI proof cover every variant. Plan refinement was unnecessary.
The replay identified no remaining slice-specific concern.

## Execution complete

Product advice: no change. The guarded delivery change covers the three repair
examples at the deployed CLI boundary, and exact-file ownership still covers
ordinary completion. Keep the separate directory-ownership finding in its
existing scope.

Implementation `72fd835de225443a426fd508c3f87d76e89a7813` was accepted on the
execution branch and registered with the observer above. The independent
refactor clarified obligation checks in the two delivery references, with
runtime and test proof unaffected.
