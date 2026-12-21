# Delete the merged branch a Claude Code cloud execution leaves behind

**Identity:** SEED-339#delete-a-merged-claude-cloud-branch

**Source:** [Delete the merged branch a Claude Code cloud execution leaves behind](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#delete-a-merged-claude-cloud-branch)

## Goal and scope

The Board deletes the story branch of a Claude Code cloud execution launched
from this machine once fetched trunk holds the story's closure and the branch
tip. A branch it keeps after closure is named on the session entry with the
reason, and Start says who deletes the branch.

Excluded: marking the session done, branches without a launch record here,
branches of stories not closed, Codex Cloud and Grok Build cloud.

## Current decisions

- **Which branch.** Keep the accepted attempt's id with the launch record. The
  Take is the commit in `<cloudRevision>..<trunk>` whose `Hosted-Launch`
  trailer is that id and whose `Claim-Identity` is the story. The agent profile
  it adds beside the backlog names the branch. Read it with
  `parseAgentProfileFile`. Require `isSafeBranchName`, and never the project's
  own `ref`. Never guess a branch from its name or from the story alone.
- **When.** The story's done record (`doneRecordFileName`) exists on the
  confirmed trunk revision, and that revision contains the advertised head.
- **Shared refresh.** Follow [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  `ProjectRefresh` starts the pass after a check verifies trunk, without
  delaying that check's answer. Only for a closed, unsettled launch does the
  pass demand a `fresh` check that `required`s its branch, so trunk and head
  come from one advertisement. That check verifies trunk again: coalesce passes
  per project so it starts no second one.
- **Deletion.** From the Review repository, with `githubGitCredentials` and
  `GIT_TERMINAL_PROMPT=0`:
  `push --porcelain --force-with-lease=refs/heads/<branch>:<head> origin :refs/heads/<branch>`.
  The lease refuses a branch that moved. After any failure, read the head again:
  absent is settled, moved is judged again, unchanged is refused.
  `ProjectRefresh.close` waits for a running push.
- **State.** The launch record keeps `settled` or the reason the branch stays.
  Settled launches are never read again. A kept one is judged again when trunk's
  revision changes, after five minutes, or after a restart. A failure to reach
  origin records nothing and is tried at the next check.
- **Which host.** `clouds[host].mergedBranch` in `cloudStory.ts` already says
  whose merged branch stays. Turn `stays` into `dashboard-deletes` and let both
  Start's words and the pass read it.
- **PFE.** Reuse the shared trunk check, its required-branch coverage,
  `checkAncestry`, `changeSessionRecord` and the profile and done-record
  parsers. `worktree-retirement.mjs` retires a worktree with its branch and has
  no worktree here, so leave Distribution unchanged. The session still tries to
  delete its branch, is refused, and reports that as before.
- **ADRs.** [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#observe-workflow-outcomes-without-owning-them)
  keeps records and integration in the workflow. This pass changes neither.
- **File sizes.** `launchRecord.ts` and `SessionEntry.tsx` are at 250 lines. Put
  the new schema in its own module beside `sessionBranchResult.ts`. Move the
  claimed and one-shot start schemas out of `launchRecord.ts` to make room.
  Render the reason in `LaunchSessionNotice` (`LaunchSession.tsx`, 170 lines),
  leaving `SessionEntry.tsx` alone.
- **Overlap.** [Find cloud sessions](../1019-find-cloud-sessions-and-see-which-finished/PLAN.md)
  is Taken and also adds to the launch record. Reconcile with trunk before
  slice 1.
- **Tests.** Follow [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  and [Plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Handle failures under the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Decisive premises

Observed 2026-12-21, macOS, Node 24.21.0, preparation worktree at `7ae8e028d`.

| Premise and consumer | Observation and result |
| --- | --- |
| A finished run publishes every fact the pass reads (1, 2) | Real Claude Code cloud run on `terryyin/open-dough-cloud-probe`, launch `f441ec7e-5957-456e-b505-1c640003cc1c`. `git log --grep="^Hosted-Launch: <id>$" 8f956048..main` in a fresh clone names only the Take `706a2c1`. It adds `.planning/agents/yumi-chan.json` with branch `claude/seed-006-find-atlases-5jc5af`. `main` holds `.planning/done/SEED-006_find-atlases.json`. |
| This computer can delete what the hosted session cannot (2) | The [Claude Code cloud story](https://github.com/terryyin/open-dough/blob/1d2f96367d34dc2658925ff75d7c22602d0eee40/.planning/slice-plans/1010-run-tasks-with-claude-code-in-the-cloud/PLAN.md) records HTTP 403 in the session and a successful removal from another clone. |
| The lease protects a moved branch (2) | Local bare origin, literal command: moved branch `[rejected] (stale info)` exit 1, exact tip `[deleted]` exit 0, absent branch `(stale info)` exit 1. The same command with `--dry-run` and the `gh` credential helper against GitHub: exact tip `[deleted]`, wrong tip `(stale info)`. A real deletion on GitHub through the lease was not made. It is the same ref deletion as the row above, with the client's comparison added. |
| Deleting early does not disturb the session (2) | The session publishes its record after closure (`61d4290` 00:28:10, `67c8c5e` 00:28:58). `trunk-closure-session-record.mjs` reads the local branch only, and `worktree-retirement.mjs` accepts an absent remote branch as `already-absent`. |
| No saved launch needs migration (1) | The production `agent-launches.json` holds two cloud launches, both Codex refinements. |
| The journey can prove deletion (2) | The Claude execution spec passed 2 of 2. With a scratch step expecting `exec/example` to be gone after the return, it failed there with the branch still on origin. The edit was reverted. |
| Neighbors are green (2, 3) | The two shared-trunk specs and `cloud-claude-submission.spec.ts` passed 25 of 25. `launch-cloud-choice.spec.ts` and `compact-session-entry.spec.ts` passed 8 of 8. |

## Proof ownership

| Story promise | Slice |
| --- | --- |
| Away at the finish: branch gone, trunk unchanged, session still opens | 2, e2e |
| Just taken, closure not merged yet: branch stays, no reason | 2, e2e steps before the merge and unit cases |
| Two runs: only the contained branch goes | 2 unit, 3 for the reason's entry |
| Checked tip only | 2, unit case that moves the branch before the push |
| Late commit and Refused: reason shown, then cleared | 3 |
| Done mark before or after makes no difference | 2, unit case with a done record |
| Start's words | 2 |

## Ordered slices

### 1. Keep which hosted launch a cloud session came from

Type: Structure
Status: done

Change: a cloud start's launch record keeps the accepted attempt's id, the one
its instruction carries, through `launchRun.ts` and `nativeSessionRun.ts`.
Older records without it still parse. Move the start schemas out of
`launchRecord.ts` as decided above. This enables slice 2. Behavior is unchanged.

Proof: a Claude cloud launch's kept record names the id in its submitted
instruction, and a record without one still parses.

```sh
npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/cloud-claude-submission.spec.ts dashboard/backend-tests/launches/launch-record-store.spec.ts dashboard/backend-tests/launches/launch-record-session-rules.spec.ts
```

Learning: the record's `hostedLaunch` (`dashboard/src/hostedLaunch.ts`) keeps
the id. `updateRecord`, `replaceKeptSession` and `bindRecord` replace a stored
record with the native writer's copy and carry over only named fields, so
slice 2 must carry the branch state there too.

### 2. Delete the merged branch once its story is closed

Type: Behavior
Status: done

Behavior: with a Claude Code cloud execution launched here, the Board reads the
project after fetched trunk gained the story's closure and the branch tip. The
branch disappears from origin and trunk stays as it was. While the story is
Taken, or its closure is only on the branch, nothing is deleted. Start says:
"This dashboard then deletes the merged branch from origin."

Proof: extend `agent-launch-cloud-execution-claude.spec.ts`. The branch is there
after the Take and after the unmerged closure with the Board open and reloaded.
After the merge with the Dashboard off, the return deletes it, `main` is still
the integrated revision and the session link opens. Add a backend spec for the
pass on real Git repositories through the typed entry (source, records,
refresh): Take only, another launch's branch, a branch moved between check and
push, a branch already gone, a record already marked done, an unreachable origin
retried, and one pass while its own check runs. With the closure condition
removed in a scratch edit, the Take-only case must fail.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/merged-cloud-branch.spec.ts dashboard/backend-tests/launches/merged-cloud-branch-pass.spec.ts dashboard/backend-tests/review/shared-verified-origin-trunk.spec.ts dashboard/backend-tests/review/shared-origin-trunk-required-branch.spec.ts
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/launches/launch-cloud-choice.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-execution-claude.spec.ts e2e/launches/agent-launch-cloud-execution-return.spec.ts
```

Learning: the pass is `dashboard/server/mergedCloudBranches.ts` and
`cloudBranchDeletion.ts`. It reads heads only from `trunk.required`: a watched
branch's head can come from a later advertisement than trunk's, and an
`unrecorded` answer pairs the former trunk with new heads. The three native
writers carry the whole `hostedLaunch`, so slice 3's fields need no edit there.

### 3. Say why a branch stays after closure

Type: Behavior
Status: done

Behavior: after closure, a branch that holds commits trunk lacks, or whose
deletion origin refuses, stays. Its session entry shows "Branch `<name>` stays
on origin: it holds commits `<trunk>` lacks." or "Branch `<name>` could not be
deleted from origin:" with origin's answer, on the Story card and in Recently
done. The line goes away once the branch is gone, whoever removed it.

Proof: backend cases on the same pass: a late commit is kept with its reason,
then deleted once trunk contains it; a refusing `pre-receive` hook gives the
refusal, then a later pass deletes; a branch removed by hand clears the reason.
A second pass at the same trunk revision asks origin nothing. A mounted
`SessionEntry` spec shows each line in both placements and none for a settled
launch.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/merged-cloud-branch.spec.ts dashboard/backend-tests/launches/merged-cloud-branch-pass.spec.ts dashboard/backend-tests/launches/kept-cloud-branch.spec.ts
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/sessions/kept-cloud-branch.spec.ts dashboard/frontend-tests/sessions/compact-session-entry.spec.ts
```

## Concern evidence

Slice-plan refinement was not needed: one rule drives all three slices, each
with its own proof. No slice-specific concern remains. Until slice 3 a kept
branch has no explanation, which is today's behavior.

## Execution complete

Product advice: no change. The delivered behavior matches the story, and nothing
learned here changes the queue. A real GitHub deletion through the lease is
still first observed with the next Claude Code cloud execution.

## Story obligations

### G1. A kept branch is unexplained and judged after every check
Reported: slice 2 — "Until slice 3: a kept or refused branch is judged again after every verified check."
Story clause: "is named on its session entry with the reason"
Disposition: proved by slice 3: `dashboard/backend-tests/launches/kept-cloud-branch.spec.ts` (reason kept, rests five minutes) and `dashboard/frontend-tests/sessions/kept-cloud-branch.spec.ts` (both placements)
