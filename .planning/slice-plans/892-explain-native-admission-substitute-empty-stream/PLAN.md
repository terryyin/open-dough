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

- Slice 1 is an early probe; its result chooses slice 2's content and stops
  the plan when it finds no recurrence (story example 4). A recurrence whose
  record names a cause outside this repository (example 3) replaces slice 2
  with recording that evidence in the story.
- Slice 1 found no recurrence. Slice 2 stays planned and is not dispatched.
  On 2026-11-29 Terry returned this story to the top of the backlog. The
  story and this plan stay in place for a later start.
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
| P3. Load near 2026-11-13's makes a recurrence likely enough to observe in a bounded run (slice 1) | Unverified: the only recurrence came during a full local suite at load 77 and a direct run minutes after; about 570 later targeted runs passed at unrecorded load. Bounded by slice 1, whose no-recurrence result stops the plan. |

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

### 2. Repair the named cause with a test that fails first
Type: Behavior
Status: planned
Proof: a focused test that induces slice 1's cause deterministically at the
boundary where it arises fails on the unrepaired code with the empty-stream
signature and passes after the repair, run with
`/opt/homebrew/bin/bash scripts/test.sh <its path>` (or the owning npm runner
for a Node test). Then the slice 1 load loop runs the two admission checks
for 20 minutes with no empty-stream failure, and `npm run lint` passes.

Behavior: the condition slice 1 named arises during an admission substitute
run → the run either completes its stream or fails naming that condition,
never an unexplained missing stream (story example 2). The test's layer and
substitutes follow the
[test boundary rule](../../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary)
once the cause is known.

## Proof map

| Promise | Owner | Proof |
| --- | --- | --- |
| The cause is named from a recurrence or reproduction (examples 1, 3) | Slice 1 | Failing run's host-exit record in Learnings |
| The repair has a test that fails first (example 2) | Slice 2 | Focused test red before, green after |
| The admission checks stay green under comparable load (goal) | Slice 2 | 20-minute load loop without recurrence |
| No recurrence ends with a reported decision (example 4) | Slice 1 | Run count, load range, duration reported |

## Verification and delivery gates

- Before test edits run installed `test-entry-rules.mjs` on exact paths and
  apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md).
- Local gates per [AGENTS.md](../../../AGENTS.md): the focused proofs above
  and `npm run lint`. Run long macOS checks from a fully awake machine on AC
  power under `caffeinate -s -i`. Slice 1's full suite is load, not a gate.
- Keep the default test timeout; never `test.slow()`.

## Plan concern assessment

Refinement not needed: one early probe and one repair, each with its own
proof loop. Slice 2's mechanism is unknown until slice 1 names the cause; the
probe bounds that, and its no-recurrence result stops the plan rather than
widening it. No other slice-specific concern.

## Execution context

- Mode: story-branch. Workspace: `/Users/terryyin/git/open-dough/.worktrees/explain-and-repair-an-empty-native-admission-sub`. Branch: `cursor/explain-and-repair-an-empty-native-admission-sub`. Created for this identity.
- Starting revision: `8708c45c6e816b53c8527b6fbdc7283f57cc9bc9`. Published claim and current candidate: `317181779e56ebd37f7c48a63504efe296596e2d` on `origin` branch `cursor/explain-and-repair-an-empty-native-admission-sub`. Integration target: `origin/main`. Publisher: `dashboard-territory.local-open-dough`. Agent: Tsukasa-chan.
- CI: GitHub Actions workflow `ci.yml` (display name CI). Observer `/tmp/dough-ci-501/watch-X5rvz4` watches that execution branch. The Take on trunk is `pendingCi: unobserved` because it published before this observer was armed.
- Replanning: existing planning authority preserved (no `--replan` or `--no-replan`).
- Checkout setup: Node 24.21.0; `node scripts/setup-native.mjs npm` and `check` passed (Chromium 158.0.8127.18). Proof uses `/opt/homebrew/bin/bash` 5.3.20.

## Expensive proof

Slice 1, decided 2026-11-29 before launch. Host: this Mac, 48 GB RAM, AC power, battery charged, uptime about 35 minutes. Load `{ 19.00 17.71 21.14 }`, no swap. Competing work was system `mediaanalysisd`, a short typecheck in another worktree, one Playwright worker in another worktree, and two five-minute `caffeinate` timers. No other `npm test` or `scripts/test.sh`.

Decision: run the plan's eight workers beside one full local suite for at most 60 minutes. That workload is the load the slice prescribes. Unknown: whether load reaches the 2026-11-13 range, and how long `mediaanalysisd` continues. Owner: the slice 1 implementer, with the loop inside the slice clock `run`. Reconsider if another owned full suite starts here, the host starts swapping, or the suite cannot launch.

## Learnings

- Slice 1, 2026-11-29, revision `317181779e56ebd37f7c48a63504efe296596e2d`. Eight workers, each repeating the two admission checks, ran beside one full `npm test` (Homebrew bash 5) for 3609 seconds (11:26:47–12:26:55 +0800). 427 completed invocations exited 0. The runner prints nothing on success, so those logs are empty; each completed invocation took about a minute. Eight invocations were still in flight at the deadline. Their logs name `git-publication-native-admission-correction.sh` and `-investigation.sh` as interrupted by that stop, and they do not contain the empty-stream signature. No worker log or suite log contains `incomplete or stale native stream (missing)`.
- Load was written at the start and the stop only: `{ 3.16 3.81 7.22 }` then `{ 30.06 31.52 31.86 }`, swap unused both times. The stop 15-minute average is 31.86. The 2026-11-13 recurrence was at a 15-minute average of 77. There is no per-minute series.
- The suite was still running when the deadline stopped it. Its log attributes 14 checks to the 180 s safety deadline and one assertion failure in `native-comparison-baseline-reuse.sh` at line 45. Four wrap-up checks are interrupted by that stop. The story excludes those other jobs and that deadline unless the cause is shared with the empty stream. It was not, so they stay attributed and unrepaired.
- Evidence: `slice1-report.md` and `slice1-load.log.run.json` under this worktree's `open-dough/evidence` (run exit 0, revision as above). Refactor pass skipped: the increment edits only this plan.

## Story obligations
