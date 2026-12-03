# Speed up the slowest Dashboard Backend Test cases

**Identity:** SEED-462#ad-hoc-work
**Source:** [Story](../../seeds/SEED-462-ad-hoc-work.md#ad-hoc-work)

## Goal and scope

Bring most of the original slowest fifth below 100 ms per case by removing
costs shared across Dashboard Backend Test cases. Keep distinct behavior and
representative proof at each real service boundary. Remove duplicate cases
and production code whose lack of consumers is established.

## Outside-in proof

Rank individual passing cases from verbose logs for
[CI run 47119591111, attempt 1](https://github.com/terryyin/open-dough/actions/runs/47119591111),
revision `80262db9e4360d52ca3ff3f8347f658ccdb44c33`. The workflow ran
`npm run test:dashboard:backend` on Linux, using its normal three shards
(launches and runtime, sessions and observation and terminals and configuration
and review, then the rest). There were 2,348 timed passing cases and seven
untimed cases. No source or workflow changed before the admitted revision.
The slowest 471 reported 532.1 s summed case time out of 640.2 s overall,
with a 337 ms cutoff. The original cohort remains the denominator even
after removing duplicate cases. Report removals separately from surviving
cases under 100 ms. Compare shard wall times as a separate measure.

## Current decisions

- Use the established isolated Trunk Mode checkout at `afd6289c6` and the
  authorized `origin/main` target.
- Seek 236 or more original cohort members at the 100 ms target. Keep a
  shared change when it materially advances that outcome or saves at least
  two seconds of comparable summed case time across its family, beyond
  ordinary run-to-run variation. Test unmodified and modified selections
  with equal workers and ordinary cache settings, then check delivered CI.
- Keep representative command-line, real Git, dashboard and native host
  process, and deadline proof where that interaction is the behavior.
- Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
  On AC power, run long local macOS checks under `caffeinate -s -i`.
  Precede delegated focused checks with `npm run --silent lint -- --authored &&`.

### Checkpoint after launch settings

The [launch shard on run 47218474030](https://github.com/terryyin/open-dough/actions/runs/47218474030)
passed at `ac4d1b60`. Seven retained effort cases fell from 9.58 s to 1.41 s
of summed CI case time relative to the previous delivered revision, while the
printed case times were 103–401 ms. The original CI cohort still needs at
least 175 more cases below 100 ms to reach 236. Caching the launch checkout
cannot plausibly cover that gap. Much of the cost belongs to the real Git or
host interactions that independently protect launch outcomes. The remaining
CI follow-up and process experiments still offer measurable savings, but
their retained real transport and process cases also limit their reach.
Continue these independently valuable experiments. Reassess their measured
savings and the remaining coverage-preserving options before claiming the
cohort target.

### Checkpoint after the process experiment

The three hosted backend shards on
[run 47223770548, attempt 1](https://github.com/terryyin/open-dough/actions/runs/47223770548)
passed at `e2d48c4be`. Of the original 471 cases, 86 reported below 100 ms,
15 redundant cases were removed, and 370 took at least 100 ms. All 456
survivors matched a timed case. The remaining gap to 236 is 150 cases. Slice
4 saved time across real process and diagnostic proofs, while none of its
ten timed original-cohort survivors crossed below 100 ms locally or in CI.
The tested fixture changes have exhausted their reach. The remaining real
Git operations, startup and deadline observations need different setup or
proof boundaries for a gain of that size. The recorded Git build candidate
has no demonstrated path to a 150-case improvement. Retain the supported
changes from all four slices. The developer selected one final improvement:
run the existing Playwright runner integration checks in E2E CI, then land
and finish. The original majority benchmark remains unmet. The backend,
frontend and E2E shard counts keep their existing values.

## Ordered slices

### 1. Read usage reports without repeated Node startup
Type: Behavior
Status: done
Proof: The agent-effort family observes the real report over retained native
evidence, including render parity, ownership, selection, and read-only use.
Representative spawned CLI cases cover argument handling, exit, and output.
Compare the usage report family before and after with the same runner selection.

Behavior: Exercise the reusable report command in the same process when the
behavior concerns report data or rendering. Keep child processes for the
shell-facing contract. Remove duplicated assertions or cases only when the
surviving proof detects the same regression.

### 2. Reduce repeated launch repository preparation
Type: Structure
Status: done
Proof: Compare launch and session cases that share `startOrigin`. The origin
isolation, current and tagged install, stale checkout, and worktree cases
keep observing private mutable copies and genuine Git history and transport.

Structure: Reduce repeated work when copying prepared origins and checkouts.
Focus on the fixture and incidental setup for launch decisions, preserving
real installation and publication where they own the scenario.

### 3. Reuse recorded state for landed CI and review variants
Type: Behavior
Status: done
Proof: Compare landed CI repeat and review families. Maintain the real Git
receipt-to-follow-up workflow, repeat rejection distinctions, durable verdicts
across restart, and no duplicate rebuild. Include shared fixture consumers
in focused proof.

Behavior: Reduce independent reconstructions of the same repository history
and repeat capture journey. Start condition variants from the smallest
retained state that makes their own outcome observable.

### 4. Shorten process and deadline tests at their owning boundary
Type: Behavior
Status: done
Proof: Compare observation and terminal families. Preserve teardown of real
processes, ownership, native host behavior, and deadline and output limits.
Require three consecutive passes when changing asynchronous synchronization.

Behavior: Remove repeated process setup and use observable completion or
controlled deadlines when the owning boundary supports them. Keep actual
process termination and transport observations for the respective contracts.

### 5. Run Playwright runner checks alongside E2E
Type: Structure
Status: done
Proof: A separate Node Vitest command runs the relocated process lifecycle,
CLI entry and proof-record interruption cases with Playwright available.
CI runs that command once with the E2E prerequisites. Each backend shard
skips Chromium acquisition and its runner discovers none of the moved
cases. Retain direct Node reporter proof and the current shard counts.

Structure: Move the three runner-integration specs without weakening their
assertions. Preserve frontend's Chromium provider, the browser-enabled E2E
suite and the root npm installation.

## Learnings

The leading families include 91 usage-history cases (84.4 s) and 132 cases
whose specs refer to the start-origin fixture (129.4 s). The four nested
process teardown cases alone accounted for 38.0 s. Shared fixture membership
indicates investigation reach, while the experiment measures removable cost.

Slice 1 replaced repeated Node startup with the real parsed and rendered
command in-process. On AC with Node 24.21.0 and two Vitest workers, the same
73 cases fell from 30.22 s to 1.99 s summed case time. The final 66 cases took
2.71 s summed, versus 26.95 s for those cases before the change. The runner
fell from 23.58 s to 3.58 s. Of the original cohort, 62 ran below 100 ms
locally and seven redundant cases were removed. The other four include
three retained process checks for CLI status, output and working directory.
The stored/native overlap comparison measured 66–108 ms.

The agent-effort family reads real retained logs and stores. Its selection
case observes the CLI's rejection and subsequent selection of the recovered
task with unavailable input and cache counters. The Cursor cost and historical
guidance cases preserve real stdout and working-directory proof. Independent
review confirmed the removed wake inputs matched surviving cases byte for
byte. The following final focused gate passed all 66 cases, and the dashboard
typecheck passed.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:backend -- dashboard/backend-tests/usage-history/agent-effort- --workers=2
caffeinate -s -i npm run typecheck:dashboard
```

On [run 47216048825](https://github.com/terryyin/open-dough/actions/runs/47216048825)
at `e106b70f`, the three Dashboard Backend shards passed. The agent-effort
family went from 71.2 s to 3.5 s summed CI case time and 61 of the 66
retained cases reported durations below 100 ms. Shard 3's Vitest wall time
went from 71.24 s to 49.90 s. Shard 1's summed case time grew under
unchanged test and product code, so the family comparison is stronger
evidence for the removal of this shared cost than the whole-group sum.

Slice 2 measured a warm private start origin at 115–176 ms plus 32–44 ms
cleanup. Copying only a cached checked-out tree took 63–114 ms before the
bare origin, routing and cleanup. An origin cache alone could not close the
case-time gap. The effort variants exercise the existing typed established
start seam, then the real native protocol and file-backed launch recorder.
The borrowed project's unreadable configuration guard remains on the real
launch path in the model-boundary spec. Three redundant settings and input
combinations were removed. The isolation case keeps one real installed
claim and concurrent real Git writes from both checkouts. It still checks
the peer refs and bytes, writable independent packs and cleanup.

On AC with Node 24.21.0 and two Vitest workers, the final 11-spec run passed
40 cases in 20.63 s versus 43 cases in 44.12 s before. Seven retained effort
cases fell from 8.787 s to 0.746 s summed, with median 1,296 ms to 98 ms
and four below 100 ms. The isolation case fell from 3,202 ms to 1,439 ms
in the matched runs. All three consecutive single-worker isolation checks
passed after the change. The dashboard typecheck passed.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:backend -- 'backend-tests/(launches/(start-origin-|agent-launch-(codex-effort-boundary|codex-model-boundary|preparation-codex-retry|start-session-handoff-codex))|sessions/admitted-session-shared-checkout-completion)' --workers=2
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:backend -- dashboard/backend-tests/launches/start-origin-concurrent-copies.spec.ts --workers=1
caffeinate -s -i npm run typecheck:dashboard
```

Independent review restored the moved guard's exact one-thread-start count.
All five cases passed after that assertion was restored.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:backend -- dashboard/backend-tests/launches/agent-launch-codex-model-boundary.spec.ts --workers=1
```

Slice 3 reused the CI repeat provider's recorded receipt and history for
comparison and rejection variants. It retained real durable writes and read
the saved verdict, provider, evidence and rebuild count across restarts.
The published adapter repeat still starts from a real Git landing and observes
progress and final cards. The real GitHub automatic-repeat test still observes
the captured receipt, the saved intent before the request, and the card after it.
Two other refused responses exercised the same reason passthrough as the
surviving refusal and were removed after the unchanged-count experiment.

The 27 repeat variants fell from 31.708 s to 3.627 s summed locally with the
original selection. The final 25 retained variants fell from 29.747 s to
2.608 s summed on matched cases, with median 1,109 ms to 60 ms and 24 below
100 ms. The command timeout case remained at 1,082 ms. The final selected
run passed 33 cases in 7.36 s, versus a successful 35-case baseline at 21.62 s.
The candidate's host load was lower, which limits attribution of the exact
elapsed delta. Both runs used Node 24.21.0, two Vitest workers and AC power.

The Review readiness test now waits for the existing Git observation cue and
checks the actual probe, fetch and subsequent probe. It passed three consecutive
runs with the default test timeout. The full focused change gate passed 57 cases.
The worktree finder and historical landing-file admission lost two unused
wrappers. The still-used history reader remains private inside its module.
No surviving test called either removed wrapper.

Batching the private Review fixture's published revisions saved four Git
pushes across 22 selected Review cases. The first run improved summed case
time from 26.760 s to 24.556 s, while the repeated trial went from 23.842 s
to 25.915 s. The shared repository and lifecycle proof passed, but the
timing gain did not repeat and no case crossed below 100 ms. The experiment
was reverted. The underlying build cost remains in the candidate record.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:backend -- 'backend-tests/intent/landed-ci-(adapter-repeat|automatic-repeat|repeat-eligible-receipt)' --workers=2
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:backend -- 'backend-tests/(intent/landed-ci-(adapter-repeat|automatic-repeat)|review/story-review-(published-taken|offline-sync|initial-sync|completed-merge-gaps))' --workers=2
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:backend -- backend-tests/review/story-review-initial-sync.spec.ts --workers=2
npm run --silent lint -- --authored && caffeinate -s -i npm run typecheck:dashboard
```

The [adapter repeat shard on run 47221694374](https://github.com/terryyin/open-dough/actions/runs/47221694374)
passed at `acd94db7`. The two variant files went from 15.436 s to
1.900 s of summed CI case time, with 24 of 25 retained cases reporting
less than 100 ms. A real command timeout remained in the selection. The
[succeeding integrated run for the launch slice](https://github.com/terryyin/open-dough/actions/runs/47219157952)
included `ac4d1b60` and passed at `5009c751`.

Slice 4 keeps a real Playwright teardown and actual Cursor runner for the
held-request case. It uses a lighter dashboard server and waits for the
route to enter the hold. The detached-group case observes the real child
start before expiring its deadline. The passing preview and orphan sweep
still exercise the real runner. The authenticated read history and ordinary
diagnostic variants use the existing cheaper transport with the production
request owner and incident recorder. The real CLI tests retain one
oversized-output and one deadline case. The timeout case also observes the
late joiner, child termination, one diagnostic for the admitted pin and a
successful subsequent allocation. These survivors replace three redundant
native cases, which took 12.413 s in the original CI sample. An unused
facade type re-export was removed. The predicate and its owning type still
serve the active read path.

On AC with Node 24.21.0 and two workers, the 30 matched process and read
cases went from 40.62 s to 28.37–32.23 s summed across three consecutive
passing final runs. The runner took 20.45–22.85 s versus 35.68 s in the
33-case warm baseline. The held route took 11.09 s before and 6.56–7.06 s
after. The detached group took 5.67 s before and 0.73–1.18 s after.
The separately timed diagnostic history family passed both cases and
fell from 5.50 s to 2.29 s summed. The six-case terminal and history
regression check passed. Host load and the preview build time varied
across runs. The matched case comparison establishes the family gain.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:backend -- "backend-tests/observation/(run-processes|run-process-observation|authenticated-read-(output-bound|owned-bound|diagnostic-failures-node|failure-report))" --workers=2
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:backend -- "backend-tests/observation/authenticated-read-diagnostic-history-node" --workers=2
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:backend -- "backend-tests/(terminals/(cursor-runner-process-ownership|cursor-runner-dashboard-close|agent-terminal-codex-close)|observation/authenticated-read-diagnostic-history-node)" --workers=2
npm run --silent lint -- --authored && caffeinate -s -i npm run typecheck:dashboard
```

In [the delivered CI run](https://github.com/terryyin/open-dough/actions/runs/47223770548)
compared with the preceding [CI run](https://github.com/terryyin/open-dough/actions/runs/47221694374),
the held route and detached group together fell from 20.927 s to 11.831 s
summed. The two diagnostic history cases fell from 5.912 s to 2.958 s.
Across the whole backend group, the original shard wall times were 58.96 s,
133.35 s and 71.24 s, versus 73.33 s, 170.93 s and 52.88 s after all four
slices. The middle shard took 198.72 s in the preceding run. The targeted
family gains held, while the whole-group comparison shows no overall gain.

Slice 5 moved all 11 Playwright runner cases to `dashboard/runner-tests`.
Their assertions, fixtures and per-case timeouts remain in place. E2E CI
runs the Node command once, after the first shard's normal reports, without
the earlier E2E invocation's deadline. Each backend shard skips Chromium
acquisition while the frontend and E2E browser suites keep their setup.
The diagnostic container also runs the new command.

The local runner command passed all 11 cases in 30.29 s on AC with Node
24.21.0. The normal backend entry passed 26 focused cases using an empty
Chromium browser directory. Its full listing included the OS process
observation case and excluded all three relocated specs. Dashboard
typechecking, native workflow and diagnostic container checks passed.
The final CI contract passed eight cases. The reusable workflow's actual
step command passed all 11 cases in 29.22 s with an expired parent E2E
deadline set deliberately, confirming the follow-on step gets its own
execution window.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run test:e2e:runner
npm run --silent lint -- --authored && PLAYWRIGHT_BROWSERS_PATH="$empty_browser_dir" caffeinate -s -i npm run test:dashboard:backend -- 'backend-tests/(observation/run-process-observation|intent/proof-record|runtime/(quiet-reporter|runner-ownership))' --workers=2
```

[Hosted CI run 47229443081](https://github.com/terryyin/open-dough/actions/runs/47229443081)
at `36e595efa` passed all three backend shards with Chromium cache and
installation skipped. E2E shard 1 ran and passed the relocated runner
command once. The separate frontend job and six E2E shards still acquire
Chromium. The extra command's result is visible in its E2E CI step.

The coverage check caught a scratch fault at `36e595efa` that suppressed
the run-level report for exactly one orphan. The moved case still failed
on the missing teardown diagnostic and passed after restoration.

## Execution complete

Product advice: Keep the verified family gains and the Chromium-free
backend CI path. The developer accepted closure after moving the runner
checks. The original majority benchmark was unmet at 86 of 471 and the
remaining Git fixture candidate stays in the optimization candidate
record. No new follow-up was selected.
