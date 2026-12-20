# Refresh budget diagnosis

[Failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)

## Round 1

[Run 50568463577, shard 4/6, attempt 1](https://github.com/terryyin/open-dough/actions/runs/50568463577/job/156034596279)
failed 1/1 on Ubuntu 24.04 at 2969e3785, which introduced the journey
absent from 08f1d34c4. Local 1a29b5d4e differs only in PLAN.md.
CI workers follow availableParallelism(). Exact count and load unknown.
Artifact [e2e-failure-output-4](https://github.com/terryyin/open-dough/actions/runs/50568463577/artifacts/17343035019)
retained as ci3.zip with ci3.trace.zip extracted under the worktree's
Git open-dough/evidence directory E alongside ci3-shard4.log.

Signature in test.trace and 1-trace.network for
e2e/observation/unchanged-records-refresh.spec.ts:137 at line 173
was a 30s page.evaluate timeout in expectSettledAt on the new pin.
Preparation took under two seconds. The first sessions=published
read took 13240 ms, the last was pending at timeout. Other authenticated
reads completed in under 900 ms each. The second wait for page reads
began at 193234.729 ms, with under 13 seconds remaining.

Hypothesis for budget1, stopping after one forced journey. Both pins
read all sessions through performPublishedSessionsRead at concurrency
four. Simulate a busy runner's read cost on Territory.local by delaying
each Git session file lookup by 84 ms (CI averaged 82 ms per pool slot
on the first read). Keep Git, browser, wire, timeouts and all assertions.
Use a process-local PATH prefix with E/budget-git/git forwarding to real
Git, counting reads by revision. No parked changes or diagnostic code
in the source. No unrelated failure observed.

budget1 matched 1/1 on macOS arm64, one selected Chromium journey,
awake on AC with no other known proof. See E/budget1.log.run.json,
budget1.log, budget1.trace.zip and budget1.reads. Command with
PATH="$E/budget-git:$PATH" BUDGET_LOG="$E/budget1.reads" under caffeinate -s -i
was `npm run --silent lint -- --authored && npm run --silent test:e2e -- unchanged-records-refresh.spec.ts:137`.
The first listing took 19127 ms with the delay and wrapper overhead.
The second listing was pending with 344 of 648 lookups started after
all 647 at the first pin. Exact match through pageRequestNotes.ts:176.
This forced reproduction isolates per-record read cost independently
of any Ubuntu-specific failure. No other environment ruled out.
Round 1 cumulative active time was 2.0 minutes.

## Repair

To retain the hundreds-of-records wire regression with fewer Git lookups,
use 200 then 201 sessions, with distinct commit IDs as in real histories.
Require that the initial encoded listing alone exceeds the refresh budget.
Keep the earlier 647 to 648 byte measurement in PLAN.md.

Hypothesis for budget2, stop after one run of the same forced journey.
With 401 lookups instead of 1295, both pins and the full assertions
should fit inside 30 seconds even under the same injected latency.
If successful, budget3 will run the two spec files importing the helper
once each under normal conditions to check unaffected refresh behavior.

budget2 stopped before the runner at authored lint for an unused
callback argument. The fixture now iterates the indexes directly.
budget2b tests the same latency hypothesis once after this correction.

budget2b passed 1/1 on the same host with the same shim and command,
changing only BUDGET_LOG to E/budget2b.reads. Both pin counts were
observed, 200 and 201, within the default test timeout. budget3 passed
4/4 ordinary journeys, including both consumers of the helper, using
`npm run --silent lint -- --authored && npm run --silent test:e2e -- unchanged-records-refresh.spec.ts story-cards-before-comparison.spec.ts`.
The two runs are recorded at E/budget2b.log.run.json and
E/budget3.log.run.json. The shim was confined to the two forced
journeys and the lint attempt. There are no diagnostic source edits.

Next hosted proof, stop after one applicable run. With 894 fewer
per-record lookups the same wire behavior should now fit on shard
workers. Reassess if a timeout recurs.
