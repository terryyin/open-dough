# Automatic-start refusal inbox diagnosis

[CI run 52885991839, attempt 1, dashboard-backend job 163726164213](https://github.com/terryyin/open-dough/actions/runs/52885991839/job/163726164213)
failed at `07a1f9e4a6218ed35ff267da427c45a626813642`. See `job.log`
2943–2996 in the checkout's Git evidence directory. In
`dashboard/backend-tests/launches/automatic-start-refusal-messages.spec.ts`,
the first observation saved zero entries instead of one (line 80), and
both orderings yielded an empty inbox (line 123). The story diff from
`4170bb26fb7eb32c80292e3722b8a38d371dcdfb` leaves the dashboard untouched.
The coordinator parked slice 2 outside this tree. No diagnostic edits.

## Round 1

Hypothesis — the refusal settled at 09:20 UTC on 30 November. On 31 December,
`observeHeldStarts` reads through `withKeptAttempts`, filtering settled
attempts older than 30 days against the real clock. Expect the same three
failures in one isolated spec run, with the missing-report control passing.
Stop after one run. Use the same command for the fix.

```sh
npm run --silent lint -- --authored && npm run test:dashboard:backend -- dashboard/backend-tests/launches/automatic-start-refusal-messages.spec.ts
```

Local arm64 Mac, AC, 16 CPUs, load 6.13, 48% memory free, Vite preview and
fseventsd active. No competing owned proof, other worktree activity unknown.
One test file, one worker. Retain logs under `git rev-parse --git-path
open-dough/evidence`. Reassess host conditions before the full backend run.

The local run reproduced all three CI signatures once in one attempt. The
fourth case passed. See `refusal-red.log`, `refusal-red.log.run.json` (exit 1)
and retained `refusal-red.json`. Only the diagnosis record was uncommitted.
An isolated failure rules out a need for other test files or a Linux runner.
The failed conditions match the 30 days in `dashboard/src/launchRecord.ts`
and the `Date.now()` filter in `dashboard/server/launchAttemptStore.ts`.
No separate defects observed. Round 1 used 1.4 cumulative active minutes
through pause. Next, observe the same cases once with a controlled
date after the refusal but within retention. The observation time must differ
from the refusal so using the observation time for the message would fail.

## Repair

With Date fixed one minute after refusal and restored after each case, expect
all four cases to pass once. Host still on AC, load 3.75, 51% memory free.

All four cases passed once (`refusal-green.log.run.json`, exit 0). This
isolates the expired fixture as the cause. The test setup now changes Date
only. Existing assertions and product retention are unchanged.

Hypothesis — restoring Date after each case keeps the fix isolated. Run the
full backend group once to verify the affected spec alongside its consumers
and existing retention checks. Stop at that verdict. The same Mac is on AC,
load 3.28, 49% memory free, fseventsd active, no competing owned proof visible.
Use the local two-worker default. Expect under ten minutes.

```sh
npm run --silent lint -- --authored && npm run test:dashboard:backend
```

The full backend run passed 2,635 tests in 691 files. The one skipped case
was the opt-in Sessions replay. See `refusal-backend.log` lines 114,
1113–1123, 1291–1292, 1739–1742 and 2711–2712, and
`refusal-backend.log.run.json` (exit 0). No further local experiments needed.

For the next publication, expect one CI backend run to retain the refusal
under the controlled date on Ubuntu. Stop at that verdict for reassessment.
