# Close a running Git check without an uncaught EPERM

**Identity:** SEED-458#close-a-running-git-check-without-an-uncaught-eperm

**Source:** [Close a running Git check without an uncaught EPERM](../../seeds/SEED-458-abort-owned-processes-safely.md#close-a-running-git-check-without-an-uncaught-eperm)

## Goal and scope

Closing a Dashboard project refresh during an owned Git check lets the
transport close and the waiting Board read receive its ordinary cancellation
without an uncaught process error. A live permission failure remains visible
to the owning operation. Work is limited to abort-time failure delivery and
the associated process lifetime. The timeout policy, Git retry policy,
preview handover and presentation are outside the delivery scope.

## Current decisions

- Change the existing cancellation boundary in
  [`ownedProcess`](../../../dashboard/server/productionProcess.mjs), which
  already owns signalling and observes the child's close. Route a failure
  raised by the abort callback to the owned operation. Preserve the original
  error for a failed stop and preserve the separate evidence that the
  transport actually closed. Direct signalling already reports live
  permission refusals. Reuse the existing ended-group check and avoid a
  blanket permission-error exception. The Git mutation path
  (`runGitUntilClosed`) waits on an `execFile` child and does not own a
  transport group. The watcher process controls elsewhere own other
  lifecycles. This follows cohesion and PFE in
  [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md).
- Keep one Git check and shutdown owner in `ProjectRefresh`, with its
  existing caller-facing cancellation. This follows
  [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  and [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
- Exercise the existing Board read and owned-process entry points with
  Vitest in Node. Reuse the MakeMe repository and the existing held
  upload-pack fixture. Substitute only the signal result at the OS boundary
  for the rare `EPERM` interleaving. This follows
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).

## Decisive premises

| Consuming operation | Observation in the preparation workspace | Result |
| --- | --- | --- |
| `performVerifiedTrunkRead` on a real shared refresh, with close during its owned transport | On `7fb1b7db4`, macOS 26.6.2 and Node 24.21.0, ran `npm run --silent test:dashboard:backend -- project-refresh-close.spec.ts production-process.spec.ts`. A scratch `project-refresh-close.spec.ts` used a local published MakeMe repository, `heldUploadPack(..., { abandonable: true })` and `abandonableHelper`. After the helper announced its PID, the spy let the real negative-PID `SIGKILL` run, then threw one `EPERM` before Node could deliver the child close. It observed the Board read, refresh close, and helper pipe closing. The scratch file and spy were removed. | Both test bodies passed, including the existing `timed-out` cancellation and the helper closing. Vitest separately reported one uncaught `kill EPERM` and exited 1. This exercises the product abort callback using a controlled signal result on the actual transport. The seed records the original macOS report. |
| Ordinary cancellation, shared checks, and direct group failure classification | Same workspace and revision, `npm run --silent test:dashboard:backend -- production-process.spec.ts authenticated-read-shared-trunk.spec.ts review-initial-sync-progress.spec.ts`. | Six cases passed. Direct group signalling returned the expected result for gone and proven-ended groups and propagated `EPERM` for live or unconfirmed groups. The shared-refresh cases observed two reads sharing a held check, and shutdown ending the running Git process group. |

## Outside-in proof

| Promise | Owner and observation |
| --- | --- |
| Closing the refresh settles the waiting read with the normal cancellation and closes the transport without an uncaught exception. | Slice 1 runs the Board read and `ProjectRefresh.close()` over a held local Git transfer. Verify the signal fault was reached, the read rejects with `timed-out`, and the helper has closed when refresh closure completes. Require a clean runner exit with zero unhandled errors. |
| A live permission refusal remains visible, with ownership through cleanup. | Slice 1 exercises `ownedProcess(command, args, { cwd, signal })` with a real controlled child and a caller-owned `AbortController`. Refuse only the target group's first signal while the fixture proves it is live. Attach the caller's failure observation before abort, release or stop the fixture through an independent real cleanup path, and assert the owned operation reports the original `EPERM`. Keep existing direct `signalProcessGroup` proofs for `ESRCH`, proven-ended groups and refusals. |

## Slices

### 1. Closing an owned Git check reports cancellation through the caller

Type: Behavior
Status: done
Estimate: 10–15 active minutes

Establish the controlled failing Board case before changing product code.
Contain abort-time signalling errors at the process owner and verify both
proof rows. Preserve waiting for Git and its helpers through shutdown and
preserve explicit production preview stop and handover. Run the maintained
cases with the candidate and verify the new Board case discriminates against
the old abort behavior. Keep the default timeouts. The selector resolves
MakeMe on `dashboard/backend-tests/observation/project-refresh-close.spec.ts`
and `dashboard/backend-tests/runtime/production-process.spec.ts`, with page
objects off. Recheck selection if those paths change.

Proof: `ownedProcess` records a stop refused by the abort callback and rejects
`exited` with that original error once the child closes. The focused local
gate passed 8 of 8 cases and the dashboard typecheck passed. With the former
abort, the Board case still passes its body but Vitest reports the uncaught
`kill EPERM` and exits 1, and the live-refusal case resolves `closed` instead
of reporting the refusal. The production watcher proof was not run because
preview and build shutdown change only when a stop is refused.

## Local verification

Use `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- project-refresh-close.spec.ts production-process.spec.ts authenticated-read-shared-trunk.spec.ts review-initial-sync-progress.spec.ts`
and `npm run --silent typecheck:dashboard` for the typed importers. If the
shared change alters preview or build shutdown, include the corresponding
[production watcher lifecycle proof](../../../e2e/runtime/production-watcher.spec.ts)
for that changed effect. Run long macOS checks from a fully awake machine on
AC power under `caffeinate -s -i` as required by [AGENTS.md](../../../AGENTS.md).
Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Plan review

Refinement was unnecessary because one Behavior slice owns both outcomes of
the same abort boundary and its proof fits the slice limit. This review found
no remaining slice-specific concerns.

## Execution complete

Product advice: no change. The refused abort stop now reaches the owning
operation; the serving preview hands shutdown to its owner before it reads
`exited`, so no other consumer meets the new rejection.
