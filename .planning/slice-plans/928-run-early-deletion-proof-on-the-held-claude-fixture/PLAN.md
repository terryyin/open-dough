# Run early deletion proof on the held Claude fixture

**Identity:** SEED-341#move-early-recovery-onto-held-claude-fixture
**Source:** [Story](../../seeds/SEED-341-simplify-session-tests.md#move-early-recovery-onto-held-claude-fixture)

## Goal and scope

`dashboard/backend-tests/sessions/agent-completion-early-recovery.spec.ts`
runs on `heldClaudeCompletion()` in
`dashboard/backend-tests/support/heldClaudeCompletion.ts`, keeping only the
facts of its case, and stops running the installed Take. The fixture gains a
per-launch hold on settlement after the native binding; its other users keep
their behavior. Every check the case makes today stays (story examples 1–4).

Excluded (story scope limits): dashboard behavior; other completion specs
beyond what the shared fixture needs; any further support file under the
recorded fixture exception. This plan authorizes no implementation by itself.

## Architecture

North Star topics followed ([.planning/NORTH-STAR.md](../../NORTH-STAR.md)):

- **Make production code directly testable instead of growing test support** —
  the case reuses the one recorded held-launch fixture; no new support file
  or wrapper.
- **Plain Vitest for unit tests; Playwright only for E2E** — the case stays
  in Node Vitest on production `settleAttempt`, `attemptRun`, `bindRecord`
  and `deleteRecord`, with the installed reporting script in process.

## Decisive premises and preparation observations

Observed 2026-12-01 in this owned workspace at `7236ce2e5` after `npm ci`,
AC power, load average 4–5. The scratch edit was reverted; `git status`
showed only planning files afterwards.

```sh
# B: before, and A: after with the scratch change applied
env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u NO_COLOR -u FORCE_COLOR npm run --silent test:dashboard:backend -- dashboard/backend-tests/sessions/agent-completion-early-recovery.spec.ts dashboard/backend-tests/sessions/agent-completion-binding.spec.ts [dashboard/backend-tests/sessions/agent-completion-recheck-binding.spec.ts]
```

| Premise and consuming operation | Result-bearing observation | Unverified remainder |
| --- | --- | --- |
| With `makeMe.aStartCommand`, `attemptRun` keeps the native binding before it returns, so a hold after it leaves a bound, unsettled attempt | A, twice: scratch fixture awaited a held promise after `attemptRun`; the case polled `keptRecords` to one record carrying the early receipt with no attempt outcome, then refused the late bind with "The reporting session was deleted" and found `reportingDeletedAt` | none |
| Holding settlement in the fixture leaves the binding and Recheck specs unchanged | A, twice: all 6 binding and Recheck cases green at 485–586 ms | none |
| The fixture stays within the 250-line file check | scratch fixture formatted with Prettier: 229 lines | final wording may differ by a few lines |
| Baseline case time | B, twice: 1159 ms and 1245 ms (binding cases ~470–550 ms in the same run) | — |
| After time | A, twice: 429 ms and 409 ms | recorded again at slice acceptance |

Learning from the scratch: reusing `reportEarly` for the final refused report
proves nothing, because its own expectations throw. The final report must
observe the installed script's refusal itself.

## Outside-in proof

| Promise | Owner | Observation |
| --- | --- | --- |
| Examples 1–2: pending receipt, binding before settlement | slice 1 | the case's early report and polled binding |
| Example 3: deleted binding refuses a late native bind | slice 1 | `bindRecord` rejects with "The reporting session was deleted"; no record; `reportingDeletedAt` set; no outcome |
| Example 4: a report after settlement is refused | slice 1 | the installed reporting script, run directly, rejects; no record |
| Other fixture users unchanged | slice 1 | binding and Recheck specs green |
| Case time comparison | slice 1 | command B/A above, same runner and worker count, both times recorded in this plan |

## Ordered slices

### 1. The early deletion case runs on the held Claude fixture
Type: Structure
Status: done
Proof: the table above; command A green including the binding and Recheck
specs, and the case time recorded beside the baseline.

Internal change: `heldLaunch({ holdSettlement: true })` holds the attempt's
settlement after `attemptRun` returns and exposes the release on the launch;
the fixture's `afterEach` releases any hold before awaiting settlement, so a
failed case cannot hang cleanup. Factor the installed report invocation so
`reportEarly` and the case's final refused report share it, with the
refusal observed from the script itself. The spec keeps only its case: held
launch, `reportEarly`, release `claude`, poll the binding, delete, refused
rebind, release settlement, refused report.

Owned correction: removes the duplicated held-launch setup and the 30 s
installed-Take wait from the case (SEED-341 parent scope). Behavior is
preserved at the same production boundaries.

Accepted proof (2026-12-01, load average 8–10): command A green, 7/7, twice
in implementation and once after the refactor pass; dashboard typecheck green.
Case time 599 ms and 692 ms (refactor rerun 689 ms) against the 1159/1245 ms
baseline; within each run the case now costs about one binding case instead
of about 2.2. The fixture is 239 lines and the spec 40. Consumers: the
binding and Recheck specs, both in the proof.

## Execution complete

Product advice: no change. The case now runs on the shared held Claude
fixture with all four examples kept; the remaining SEED-341 stories proceed
in their queued order.

## Verification

Apply [AGENTS.md test automation](../../../AGENTS.md#test-automation):
installed `dough-makeme` before test changes; no `test.slow()` or timeout
overrides; delegated focused proof starts with
`npm run --silent lint -- --authored &&`. Local gates: command A, dashboard
typecheck for the changed TS, and staged lint. Long macOS runs: awake, AC
power, `caffeinate -s -i`.

Follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
as written for every local and CI failure.

## Current decisions and readiness review

- The hold is a `heldLaunch` option, not a second fixture; the binding
  observation is the kept record, not a flag inside the run.
- No human checkpoint or trunk-only step; Story Branch or Trunk Mode is the
  executor's ordinary choice.
- Slice-plan refinement was not needed: one cohesive test change with one
  proof loop, observed end to end in a scratch run.
- Remaining concerns: none found by this review.
