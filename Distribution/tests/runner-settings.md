# Runner settings

How `scripts/test.sh` ([the runner](README.md#runner)) is tuned and what it
can write besides its report.

The runner runs four jobs at a time locally and one per online CPU in CI; each
job keeps its own temporary directory. `OPEN_DOUGH_TEST_JOBS` selects another
count, 1 or more.
Jobs start in bytewise path order.
`OPEN_DOUGH_TEST_GROUP` selects one of the Distribution groups declared in
[Intent settings](../../.planning/open-dough.json).
Use `OPEN_DOUGH_TEST_GROUP=distribution-shell npm test` for the Bash checks or
`OPEN_DOUGH_TEST_GROUP=distribution-node npm test` for the Node tests. Each
discovered check must match exactly one group when a group is selected.
Omit the setting to run the full suite. A group selection uses the normal
Distribution test directories and takes no named paths.
`OPEN_DOUGH_TEST_TIMES=<file>` writes every started job's wall seconds and
name, longest first. `OPEN_DOUGH_TEST_OUTCOMES=<file>` writes each selected
job's outcome and name, tab-separated, for CI's proof fragments, which count
each line as one test file (`ci-proof` in `.github/workflows/ci.yml`):
`failed` when reported as failing, `passed` when it completed successfully,
and `unfinished` when the absolute CI run cutoff left that selected check
unstarted. Proof maps any status other than `passed`/`failed` to `other`
(`ci-proof-fragments.mjs`). Timing is written only for jobs that started;
unstarted cutoff work gets no invented duration.
`OPEN_DOUGH_TEST_CASE_OUTCOMES=<file>` writes one outcome per Node test case,
using the scheduled file path for each case. Node's skipped, todo, and
cancelled cases count as other. CI publishes these counts alongside the
existing file counts. Shell checks contribute file outcomes. A selected Node
file without a complete summary leaves the shard's case report missing.
The Shell job publishes file proof. The Node job publishes file and case
proof. File timing stays with file outcomes.
`OPEN_DOUGH_TEST_SLOT_GATE=<file>` receives the number of jobs started each
time the runner finds every slot occupied with a job still queued, so a check
can observe the runner holding queued work.
`OPEN_DOUGH_TEST_ADMISSION_GATE=<file>` receives each changed admission record
id of the live owner, outside the run's ancestry, that keeps a full local run
waiting for shared admission. Each whole-file
replacement lets a check identify the current blocking owner, including a
successor to an earlier observed owner. A full run's shell wall time includes
any admission wait; compare runs by the runner's own reported duration.
Each scheduled job also carries a fixed 180-second wall-clock safety deadline
from its start; see [the runner](README.md#runner). That limit stops hung work
and frees admission when a whole run ends.
In CI, `OPEN_DOUGH_TEST_DEADLINE_MS` is the absolute epoch (milliseconds) for
the group's run cutoff established with setup in
`.github/workflows/distribution-test-group.yml`, as supplied by
`.github/workflows/ci.yml`: 320 seconds for Shell (six-minute outer job cap)
and 400 seconds for Node (eight-minute outer job cap). Local named
checks omit it by default and keep only the per-job safety limit.
`OPEN_DOUGH_TEST_RUN_DEADLINE_READY=<file>` receives the run wait-FIFO and
remaining whole seconds when that cutoff is armed, so a check can expire it
without wall-clock delay. `OPEN_DOUGH_TEST_DISABLE_RUN_DEADLINE=1` skips the
absolute cutoff for discriminating proof only.
`OPEN_DOUGH_TEST_JOB_DEADLINE_READY=<file>` receives each armed job's index,
wait-FIFO path, and the 180-second allowance so a check can expire the wait
without wall-clock delay; the same line is appended to `<file>.log` for every
arming. `OPEN_DOUGH_TEST_DISABLE_JOB_DEADLINE=1` skips arming for
discriminating proof only. Every
`OPEN_DOUGH_TEST_*` setting stays with the runner that was given it, so a
check that runs the runner itself gives it only the settings it chooses, runs
all of its own checks, and keeps its own times. CI keeps each group's per-file
timings in its `test-times-*` artifact.
`bash scripts/ci-job-times.sh` reports each group's elapsed time through
its test step and its headroom against the cutoff.
