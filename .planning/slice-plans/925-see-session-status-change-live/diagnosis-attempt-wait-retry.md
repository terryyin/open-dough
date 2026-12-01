# Diagnose attempt wait retry

CI [46617498758, attempt 1, dashboard-frontend](https://github.com/terryyin/open-dough/actions/runs/46617498758/job/142538300365)
failed at `ccb406aeacf133502de18b9421bc2dacaecbd099`.
The retained case "a refused default admission lets Start repeat the same
request and present the retried attempt" expected an observed attempt wait
with changes 2, but saw only the initial wait without a change counter.
The raw job log is in checkout evidence
`ci-46617498758-job-142538300365.log`, near line 1324. Other jobs were active
at notification time.

Round 1 hypothesis: the slice 3 retry delay for a failed wait reserves the
attempt id, suppressing a prompt wait against a newer attempt observation.
One focused replay of the reported test and one deterministic variant
isolating failed waiter plus changed observation are the discriminating
checks. Retain the positive retry, startup focus and presentation assertions.
Worktree contains the accepted slice 3 head. Slice 4 and the coordinator's
plan edit were paused and retained under stash OID
`d9fd539911a37f071e912710c9162debb1f98880` and the installed stash receipt.

Local target is the same 16-CPU Mac on AC. The observed one-minute load was
10.78 with no other owned heavy work. Use one browser worker and reassess
before expensive proof.

Round 1 confirmed the CI signature locally on the accepted SHA in 1 of 1
focused replays. The other 3 cases passed. The failed wait keeps the id in
the waiting set until the retry timer runs, so a newer observation is
skipped even though no request remains active. The raw local proof is
`ci-attempt-wait-replay.log` and its run record. CI completed with no
other failed job. Fix proof will cover the same startup flow, both
orderings of a newer observation and the older failed wait, and the
existing same-counter independent retry.

The preceding slice 2 revision `6976c3cddfcab4d69276070e116620e0d96a16d2`
released the id immediately on an unavailable result and depended on the
overview's recurring read for unchanged retry. Source comparison attributes
the held retry reservation to the slice 3 change. The failure was reproduced
on the accepted slice 3 revision before editing production.

The repair keeps the scheduled retry keyed to the old count and treats
its timer separately from an active request. A newer count replaces the
timer. The same count continues to retry independently even when session
SSE suppresses overview polls. Authored lint, Dashboard types, 30 mounted
tests and eight one-worker Playwright cases passed, including the exact
reported case and both failure/observation orderings. Proof references:
`ci-attempt-wait-final.log.run.json`, `ci-attempt-wait-related.log.run.json`,
and `ci-attempt-wait-repair-return.md` in checkout evidence.
