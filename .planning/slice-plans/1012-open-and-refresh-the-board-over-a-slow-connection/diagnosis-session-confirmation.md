# Session confirmation diagnosis

[Failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Round 1 ended at 1.5 cumulative active minutes. No parked changes
in this checkout. Slice 2 is stashed outside the tested tree.

## Failure

[CI 50565268200 job 156024717075, attempt 1](https://github.com/terryyin/open-dough/actions/runs/50565268200/job/156024717075)
on b6d19c3c3adbbc29d0b7d42f6c8d404fa46a8af8, Ubuntu 24.04.5 Chromium.
One observed failure in one run of the case, 1 of 1182 tests failed.
CI load, competing work and actual worker count unknown.
Evidence in the checkout's Git open-dough/evidence directory, ci1.log
lines 1484–1508, ci1.json and failure output artifact 17341032151.
dashboard/frontend-tests/sessions/machine-session-stream-fallback.spec.ts
line 56 saw two overview reads instead of one after the first 15 s
with an equal session revision. The Working card was already present.

From c945384fc to b6d19c3c3 the mounted Board changed, which can affect
timing. The test, revisionStreamSchedule, ConfiguredDashboard state and
machineOverview scheduling are unchanged. No base run claimed.

## First experiment

An equal revision requests a React state update. Only the notice effect
in machineOverview replaces the pending read timeout. If the fake clock
advances before that effect runs, the old timeout can issue a second read.
Force that ordering by advancing the first interval synchronously. Keep the
read count and remaining journey unchanged. Stop after one run, session1.

Territory.local awake on AC, 16 CPUs, load 2.40, 73% free memory,
Spotlight and Vite active, no competing suite observed. Run sequentially
with one Chromium worker under caffeinate, reconsider on contention or
load changes. Allow five minutes for lint and this single spec.

`npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- --workers=1 machine-session-stream-fallback.spec.ts`

Forced reproduction matched 1/1 on macOS Chromium, same line 56, same
one expected and two observed, three other cases passed. See session1.log,
session1.log.run.json (exit 1) and session1-artifacts. The synchronous
advance forced the fallback timer ahead of the queued commit without
altering production. The pending read was observable at that exact
boundary. This rules out a Linux-only failure, not load as a timing
influence. No unrelated defects found. No production diagnostics to
revert. Retain the synchronous advance as the discriminating check.

## Repair experiment

Commit equal stream notifications and their effects before advancing fake
time. The old timer should then be cancelled even under the same immediate
first advance, with silence and retry still observable. Stop after one
run of the same command, session2.

Use the request signal retirement already used by the neighboring case
to ensure that the failed read has scheduled its retry and the retry has
settled before advancing time again. Load 2.69, 73% free and still on AC.
Retain the same host and one worker.

session2.log and session2.log.run.json show exit 0, 4/4 cases passing,
0/1 matching failures under the forced schedule. The initial equal notice
suppressed the read, renewed confirmation delayed it through the last
millisecond before silence, and Git frames did not prevent fallback or
retry. The next confirmation held the count at three. Only this test
changed. No production code changed.

The next discriminating check is one hosted workflow on publication of
the repair. Expect the same case to pass alongside the other mounted
Chromium cases now that the clock cannot outrun notice handling. Stop
and reassess if that signature recurs.
