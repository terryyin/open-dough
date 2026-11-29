# Diagnosis: codex-options-timeout

Identity: SEED-413#admit-launch-requests-as-typed-values. Slice 1 reached its limit while this failure was still unexplained. The attempt stays in the checkout.

## Failure signature

`TestTimeoutError: Test timed out in 5000ms` on all 4 tests in `dashboard/backend-tests/launches/agent-launch-codex-options.spec.ts`:

- `missing Codex options allow defaults, selected options/model are refused before native creation` (line 127)
- the three `native creation refusal exposes a bounded message when the native error is …` cases (line 187)

Official run: 49 selected, 45 passed, 4 failed, exit 1, `real 128.87`. Record: `/Users/terryyin/git/open-dough/.git/worktrees/admit-dashboard-launch-requests-as-typed-values/open-dough/evidence/slice1-specs.log.run.json`. Revision `29c30d3657a46ef780771a2819c631201f98af57` plus the parked extraction. Log: `slice1-specs.log`.

## Reproduction and conditions

The official run matched this signature once. Two later Codex-only reruns matched it again (`slice1-codex-trace.log`, `slice1-codex-trace2.log`). `slice1-codex-diag.log` matched nothing: the runner rejected `--testTimeout` and ran no tests.

During and after the official run the load rose to about 86–89. At the start of this round, `uptime` was load `{85.68 86.31 65.96}`, swap was 0, and other worktrees were running `scripts/test.sh` for `git-publication-native-admission-correction.sh` and `git-publication-native-admission-investigation.sh`, plus `scripts/test.sh` in the explain-and-repair worktree. Platform: this Mac, Node 24.21.0, one worker. No CI run.

## Attribution

Base versus candidate was not run. The preparation premise, on a reverted scratch at load around 30, passed these Codex cases inside the 49. This story's parked diff does touch the function those tests call before `launches.accept`.

## Round 1 experiment

Hypothesis: the timeout is native drain under host load around 86, and the extraction does not change that wait.

Experiment: read the parked diff. `acceptLaunchRequest` is the previous `launchRequest` body; `launchRequest` only reads the JSON body and calls it. `launch()` in the Codex spec still calls `launches.accept` and `launches.drain` after admission. The diff does not change drain.

Result: the hypothesis is narrowed, not confirmed. The retained trace logs show the same timeout and do not contain the removed timing prints. A third run at this load is refused. Stopping count for that repeat: the slice already ran this check three times under the same load (one official, two traces).

## Ruled out

- Swap exhaustion: `vm.swapusage` was 0.
- Wrong Node: 24.21.0, matching `.node-version`.
- Raising the timeout through the runner: `--testTimeout` was rejected and is outside the default-timeout rule.

## Parked changes

Kept in the checkout. No temporary diagnostic edit remains in the diff.

- `dashboard/server/agentLaunchAdmission.ts`
- `dashboard/backend-tests/launches/agent-launch-codex-options.spec.ts`
- `dashboard/backend-tests/launches/agent-launch-model-admission.spec.ts`
- `dashboard/backend-tests/launches/agent-launch-refusal.spec.ts`
- `dashboard/backend-tests/sessions/agent-launch-session-refusal.spec.ts`
- `.planning/slice-plans/898-admit-launch-requests-as-typed-values/PLAN.md`

## Leading hypothesis and next experiment

Leading hypothesis: the four timeouts are the native wait in this Codex spec while another multi-worker native suite saturates the host.

Next experiment, one run, in a fresh round, only when that other suite is gone and load is near the premise (the premise passed around 30): the Codex options spec alone, one worker, through the slice clock. If it passes, rerun the four-spec gate once under those conditions. If it times out the same way, run that spec on published claim `29c30d3657a46ef780771a2819c631201f98af57` in a separate temporary checkout before editing the parked extraction.

Slice 1 clock: paused at 15.4 active minutes, `storyOverruns` 1. The extraction and its proof were assumed to fit in 15 active minutes. The extraction fit; the Codex proof did not finish. The slice was not resplit.

## Round clock

Round 1, paused. Cumulative active minutes 1.2. Remaining in this round 13.8. `storyOverruns` 1. `roundsAuthorized` 3.

## Round 2 hypothesis

2026-11-29, 21:50 +08. Load `{4.81 3.60 5.43}`, swap 0, AC power, battery charged. No `scripts/test.sh`, dashboard test, or vitest process. Observer `/tmp/dough-ci-501/watch-ONF5Pe` still running, pid 54349.

Hypothesis: at this load the Codex options spec passes. The earlier timeouts were the native wait while another suite held the host near load 86.

Stopping count: one run of `agent-launch-codex-options.spec.ts`, one worker. If it passes, one four-spec gate run under these conditions. If it times out the same way, stop the repeat and run that spec on the published claim in a separate temporary checkout before editing the parked extraction.

## Round 2 result

The Codex spec passed 4 of 4 in 5.19 s (`slice1-codex-quiet.log`, `slice1-codex-quiet.log.run.json`, exit 0). The same four tests that timed out at 5000 ms under load about 86 completed, including native creation and the plain launch.

The four-spec gate then passed 49 of 49 in 6.12 s at load `{3.11 3.35 5.19}`, swap 0, no other test process (`slice1-specs-quiet.log`, `slice1-specs-quiet.log.run.json`, exit 0). Revision `29c30d3657a46ef780771a2819c631201f98af57` with the parked extraction. The signature did not reproduce.

The quiet pass does not by itself name a product defect. The same parked tree failed only while another native suite held the host near load 86, and the diff does not change `launches.drain`. Required proof is the quiet gate. No product edit followed.

Round 2 paused. Cumulative active minutes 3.7. This round elapsed 2.5, remaining 12.5. `storyOverruns` 1.

Named-sibling check after freshness `unchanged` at trunk `77e0c5588568182456525853b6c556d5660d4e51`, base `29c30d3657a46ef780771a2819c631201f98af57`: no commit in that range names `start-launch-specs-without-the-start-pipeline`, `prove-launch-attempts-with-typed-state`, or `retire-legacy-dashboard-backend-runner`. `fc5d1a888` touches the refusal spec, the session-refusal spec, and `launchBoundaryAnswer.ts` on trunk and belongs to Done Review, not those siblings. It does not hold this slice.
