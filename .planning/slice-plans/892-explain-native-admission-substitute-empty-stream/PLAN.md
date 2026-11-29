# Explain and repair an empty native admission substitute stream

**Identity:** SEED-349#explain-native-admission-substitute-empty-stream
**Source:** [Story](../../seeds/SEED-349-native-admission-substitute-empty-stream.md#explain-native-admission-substitute-empty-stream)

## Goal and scope

Name why the substitute host occasionally admits the claim and then leaves an
empty stream in `git-publication-native-admission-correction.sh` and
`-investigation.sh`, and repair that cause with a test that fails first, or
show with evidence that it lies outside this repository. Excluded: other
load-sensitive jobs and the 180 s job deadline unless the cause is shared,
real (paid) native host runs, and any change to what the assessor accepts as
a complete stream.

## Current decisions

- Slices 1 and 2 are early probes; a recurrence in either chooses slice 3's
  content. A recurrence whose record names a cause outside this repository
  (example 3) replaces slice 3 with recording that evidence in the story.
- Slice 1 found no recurrence, but its load peaked at a 15-minute average of
  32, so it did not test the 2026-11-13 condition (story example 4). On
  2026-11-29 Terry kept the story open; slice 2 repeats the probe at that
  load. Slice 2 without a recurrence stops the plan for Terry's close-or-wait
  decision (story example 5; recommendation: close).
- The substitute (`native-agent-admission.sh`) accumulates every event in
  `admission_events` and writes the stream only after its last command, so
  any end of the host after admission empties `events.jsonl`, `response.md`
  and `stderr.log` together. Slice 3's test can induce the named end at any
  point after admission.
- The probe's scratch script and logs live in the session's job tmp, not in
  the repository; only the cause, its evidence excerpt and the load profile
  go into this plan's Learnings.
- The scripts/test.sh runner does not pass arbitrary exported variables to a
  check (premise P2), so a scratch fault must be a file edit in the owned
  workspace, reverted before any commit.
- Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  as written; carry this link into every delegation and repair handoff.

## Decisive premises

Observed 2026-11-28 at `f68589ec5` in this workspace (Node 24.21.0, Homebrew
bash 5, macOS on AC under `caffeinate -s -i`, load 7.6).

| Premise / consuming operation | Observation and result |
| --- | --- |
| P1. Both checks run alone through the repository runner in seconds, so a probe can repeat them many times (slice 1) | `caffeinate -s -i /opt/homebrew/bin/bash scripts/test.sh Distribution/evaluation/tests/git-publication/git-publication-native-admission-correction.sh` exited 0 in 14.3 s; the same for `-investigation.sh` exited 0. |
| P2. A failing substitute run prints a host-exit record that names how the host ended (slice 1 reads it) | Scratch `kill -TERM $$` as the first line of `native_admission_substitute` (`Distribution/evaluation/tests/native-harness/support/native-agent-admission.sh`), same command: exited 1 printing `FAIL: substitute codex admission-correction exited 1, assessment fail: incomplete or stale native stream (missing)`, then `host-exit.log` lines `codex pid 34368 after 0.0 s: caught SIGTERM` and `run exited 1 after 1.5 s; native outcome incomplete: missing terminal stream`. Reverted. The same edit guarded by an exported `SCRATCH_TERM=1` stayed green, so the runner does not pass that variable to the check. |
| P3. Load near 2026-11-13's makes a recurrence likely enough to observe in a bounded run (slices 1, 2) | Unverified: the only recurrence came during a full local suite at load 77 and a direct run minutes after; about 570 later targeted runs passed at unrecorded load, and slice 1's 427 runs at a 15-minute average up to 32 passed. Bounded by slice 2, whose no-recurrence result stops the plan. |
| P4. This host can hold a 15-minute average near 77 with the probe's workload (slice 2) | Unverified: slice 1's eight workers beside one full suite reached 32 on this 16-core, 48 GB Mac without swap. Bounded by slice 2, which scales the workers and records the load it reached. |
| P1 and P2 at the current revision | No commit since `f68589ec5` touches `Distribution/evaluation/src`, `Distribution/evaluation/tests/native-harness`, `Distribution/evaluation/tests/git-publication` or `scripts/test.sh` (`git log f68589ec5..292fe807b` on those paths is empty, 2026-11-29), so both observations still hold. |

## Ordered slices

### 1. Reproduce the empty stream under load and name its cause
Type: Probe (early; no repository change)
Status: done
Proof: a scratch loop in the job tmp runs eight parallel workers, each
repeating
`caffeinate -s -i /opt/homebrew/bin/bash scripts/test.sh Distribution/evaluation/tests/git-publication/git-publication-native-admission-correction.sh Distribution/evaluation/tests/git-publication/git-publication-native-admission-investigation.sh`,
beside a full local suite (`caffeinate -s -i npm test`, Homebrew bash 5), for
at most 60 minutes, recording `sysctl -n vm.loadavg` each minute and keeping
the output of every failing run. Stop at the first empty-stream failure. A
failure of any other check during the run is attributed under the failure
policy and does not end the probe.

Result: either a failing run's `host-exit.log` lines and the load at that
time, recorded in Learnings with the cause they point to (the command and line
under errexit, the signal and what sends it, a KILL, or a host still running,
read against `native-agent-publication.sh`, `native-agent-admission.sh` and
`Distribution/evaluation/src/native-run-owned.sh`), or the run count, load
range and duration with no recurrence, which stops the plan for Terry's
close-or-wait decision (story example 4; recommendation: close).

### 2. Reproduce the empty stream at the 2026-11-13 load
Type: Probe (early; no repository change)
Status: planned
Proof: the slice 1 loop from the job tmp, with the full suite
(`caffeinate -s -i npm test`, Homebrew bash 5) and the same worker command.
Start with 16 workers and add 8 every 5 minutes, up to 32, until the 1-minute
load holds above 77. A scratch logger writes `sysctl -n vm.loadavg` and
`vm_stat` swap counters every minute. Once the 15-minute average reaches 70,
keep that workload for 45 minutes. Then stop the extra workers and keep 2
workers running for 15 minutes while load falls, as the direct run on
2026-11-13 failed minutes after the suite. The run stops at 90 minutes in
total, at the first empty-stream failure, or when the host starts swapping.
A failure of any other check is attributed under the failure policy and does
not end the probe.

Result: either a failing run's `host-exit.log` lines with the load at that
minute, recorded in Learnings with the cause they point to, read as slice 1
describes, or the run count, the per-minute load series (peak and time spent
at a 15-minute average of 70 or more) and duration with no recurrence. That
result stops the plan for Terry's close-or-wait decision (story example 5;
recommendation: close). A peak below 70 is reported as such, with the
workload that reached it.

### 3. Repair the named cause with a test that fails first
Type: Behavior
Status: planned
Proof: a focused test that induces the cause slice 1 or 2 named deterministically at the
boundary where it arises fails on the unrepaired code with the empty-stream
signature and passes after the repair, run with
`/opt/homebrew/bin/bash scripts/test.sh <its path>` (or the owning npm runner
for a Node test). Then the slice 1 load loop runs the two admission checks
at the load where it recurred for 20 minutes with no empty-stream failure, and `npm run lint` passes.

Behavior: the named condition arises during an admission substitute
run → the run either completes its stream or fails naming that condition,
never an unexplained missing stream (story example 2). The test's layer and
substitutes follow the
[test boundary rule](../../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary)
once the cause is known.

## Proof map

| Promise | Owner | Proof |
| --- | --- | --- |
| The cause is named from a recurrence or reproduction (examples 1, 3) | Slices 1, 2 | Failing run's host-exit record in Learnings |
| A probe below the 2026-11-13 load leaves the story open (example 4) | Slice 1 | Done: peak and Terry's decision in Current decisions |
| The repair has a test that fails first (example 2) | Slice 3 | Focused test red before, green after |
| The admission checks stay green under comparable load (goal) | Slice 3 | 20-minute load loop without recurrence |
| No recurrence at that load ends with a reported decision (example 5) | Slice 2 | Run count, per-minute load, duration reported |

## Verification and delivery gates

- Before test edits run installed `test-entry-rules.mjs` on exact paths and
  apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md).
- Local gates per [AGENTS.md](../../../AGENTS.md): the focused proofs above
  and `npm run lint`. Run long macOS checks from a fully awake machine on AC
  power under `caffeinate -s -i`. The probes' full suites are load, not a gate.
- Keep the default test timeout; never `test.slow()`.

## Plan concern assessment

Refinement not needed: two early probes and one repair, each with its own
proof loop. Slice 3's mechanism is unknown until a probe names the cause;
slice 2 bounds that, and its no-recurrence result stops the plan rather than
widening it. No other slice-specific concern.

## Learnings

- Slice 1, 2026-11-29, revision `317181779e56ebd37f7c48a63504efe296596e2d`. Eight workers, each repeating the two admission checks, ran beside one full `npm test` (Homebrew bash 5) for 3609 seconds (11:26:47–12:26:55 +0800). 427 completed invocations exited 0. The runner prints nothing on success, so those logs are empty; each completed invocation took about a minute. Eight invocations were still in flight at the deadline. Their logs name `git-publication-native-admission-correction.sh` and `-investigation.sh` as interrupted by that stop, and they do not contain the empty-stream signature. No worker log or suite log contains `incomplete or stale native stream (missing)`.
- Load was written at the start and the stop only: `{ 3.16 3.81 7.22 }` then `{ 30.06 31.52 31.86 }`, swap unused both times. The stop 15-minute average is 31.86. The 2026-11-13 recurrence was at a 15-minute average of 77. There is no per-minute series.
- The suite was still running when the deadline stopped it. Its log attributes 14 checks to the 180 s safety deadline and one assertion failure in `native-comparison-baseline-reuse.sh` at line 45. Four wrap-up checks are interrupted by that stop. The story excludes those other jobs and that deadline unless the cause is shared with the empty stream. It was not, so they stay attributed and unrepaired.

## Story obligations
