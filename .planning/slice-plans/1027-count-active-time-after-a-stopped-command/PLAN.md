# Count active time after a stopped command

**Identity:** SEED-010#count-active-time-after-a-stopped-command

**Source:** [Count active time after a stopped command](../../seeds/SEED-010-learn-from-execution-retrospectives.md#count-active-time-after-a-stopped-command).
Evidence: [ODF-539](../../../docs/maintainer/findings/ODF-539.md).

## Goal and scope

After a proof command is stopped, the coordinator still sees the slice's real
active time, so a slice that runs over its limit is reported. The seed holds the
scope and key examples. The work changes the slice clock scripts under
`Distribution/src/skills/dough-execute-plan/scripts/`, their tests under
`Distribution/tests/skills/dough-execute-plan/`, and one passage of
[active-time guidance](../../../Distribution/src/skills/dough-execute-plan/references/oversized-slice.md#track-active-time).

Excluded:

- Records already left open by earlier executions, a sleeping machine, and
  `--after-ended-session`, which keeps settling at the last clock command.
- The run record of a `run` that is gone. It stays without `exitStatus`, and no
  exit file is written for it.
- The installed copies under `.agents/skills/` and `.claude/skills/`. A release
  updates them.
- The story's Evaluation. It is observed in later executions, after release.

## Existing solutions

- [`process-table.mjs`](../../../Distribution/src/skills/dough-execute-plan/scripts/process-table.mjs)
  already reads a process's state and command, and
  `ci-mailbox-worker-process.mjs` uses it to tell a live worker from a reused
  PID. Reuse `process-table.mjs` for the `run` process. The mailbox's own
  identity rules stay where they are.
- `settleEndedSession` in `slice-clock-slices.mjs` already closes open commands,
  for a new session. Keep it unchanged and first in `start`, so the existing
  case "killing the real run process leaves its command open, and a new session
  closes it at 10:02" keeps its result.

North Star: [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
The new cases use `Distribution/tests/support/slice-clock-fixture.mjs` as it is,
with `launchClock` for the process they stop. Nothing is added to
`Distribution/tests/support/`.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| Claude Code's stop of a background command reaches `run` as a signal it can handle. | Probe at `51381bdc7`, Claude Code 2.1.358, macOS, 2026-12-31: a Node parent and child that log signals ran as a background Bash task and were stopped with the host's task stop. Both logged `SIGTERM` in the same millisecond. Both were killed outright about 1.4 s later, without an exit event. |
| With the signal handled, a stopped `run` records its end before the host's kill. | Scratch edit at `51381bdc7`, same host, load average 3.9: `runToEnd` forwarded `SIGTERM`, `SIGINT` and `SIGHUP` to its child. `slice-clock.mjs run … -- sleep 600` ran as a background task inside a running slice and was stopped by the host. Exit file `143`. Run record with `endedAt` and `exitStatus: 143`. The clock's command entry ended at the same millisecond, and the following `pause` reported 0.1 elapsed minutes. No `sleep` was left. Reverted. |
| Without the change, a killed `run` leaves its command open and later time uncounted. | ODF-539, three executions. The existing ended-session case kills the real `run` with `SIGKILL` and asserts `endedAt: null`. |
| A live `run` keeps its time outside active time, and a test observes it. | `slice-clock.test.mjs` "two overlapping commands through the clock are excluded once" reads `status` while the long command runs and expects 6 elapsed minutes. A check that ended a live `run` would fail it. |
| No file this plan edits is over the 250-line limit. | `wc -l` at `51381bdc7`: `slice-clock.mjs` 195, `slice-clock-slices.mjs` 146, `slice-clock-run.mjs` 92, `slice-clock-record.mjs` 92, `slice-clock-hook.mjs` 83, `slice-clock-run.test.mjs` 145, `slice-clock-hook.test.mjs` 161, `oversized-slice.md` 143. |

Unobserved: how Cursor and Codex stop a command. Slices 2 to 4 do not depend on
it, because they cover a `run` that is gone whatever stopped it.

## Current decisions

- The clock follows the `run` process. A command's entry records that process
  with enough of its identity to tell it from a reused PID. When the process
  table cannot answer, because reading it is denied or `run` is in another PID
  namespace, the command counts as running until `run` has not noted that it is
  alive for more than a minute (slice 3). Changed during slice 2: macOS
  `sandbox-exec` refuses `ps` outright (`EPERM`, observed 2026-12-31), so on a
  sandboxed host a gone `run` would never be noticed.
- A gone `run` is settled where reports are made, inside `updateRecord`, so
  `start`, `pause`, `status` and a later `run` all see it. The settled entry is
  marked as estimated, and each report of that slice or round carries
  `estimatedCommandEnds` with the count. A report without estimated ends has no
  such field.
- `run` notes in the record that it is alive every few seconds, 5 at most. That
  note does not move `lastClockCommandAt`.
- The gone-run rules get their own module beside `slice-clock-slices.mjs`. The
  record's description in `slice-clock-record.mjs` gains the new fields in the
  slice that adds them.

## Ordered slices

Every slice uses this focused proof, and writes its new case to fail before the
change:

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/slice-clock*.test.mjs
```

Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) when the
selector enables it for an edited file. Failures follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
A slice that adds a script file also owes the
[added-file proof](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect).

### 1. A stop that `run` can handle records the command's end

Type: Behavior
Status: done

Behavior: a slice runs and a `run` has been going for one minute → the `run`
process receives `SIGTERM` → its command ends, the exit file holds `143`, the
run record has `endedAt` and `exitStatus`, and `status` eight minutes later
shows eight active minutes with no `estimatedCommandEnds`.

`run` passes `SIGTERM`, `SIGINT` and `SIGHUP` on to its command and ends as it
does for a command that ends by itself.

Proof: a new case in `slice-clock-run.test.mjs` signals only the `run` process,
so the command ends because `run` passed the signal on. When the executing host
is Claude Code, repeat the second premise's observation once with the changed
source script and keep its result here.

Accepted: `slice-clock-run.test.mjs`, "SIGTERM | SIGINT | SIGHUP to a run after
one minute ends its command and records the end, …", red before the change.
Host observation, 2026-12-31, Claude Code 2.1.358: a background
`slice-clock.mjs run … -- sleep 611` stopped by the host left exit file `143`,
a run record with `endedAt` and `exitStatus: 143`, its clock entry ended within
1 ms of it, 0.1 elapsed minutes at `pause`, and no `sleep`.
Learning: later cases that kill a real `run` keep one launcher local to
`slice-clock-gone-run.test.mjs` and write the pid file by rename.

### 2. A `run` that is gone stops counting as running

Type: Behavior
Status: done

Behavior: a slice runs, a `run` starts at minute 6 and its process is killed
outright → `status` at minute 14 → the command no longer counts as running, the
report carries `estimatedCommandEnds: 1`, and the record needs no repair. A
second `status` reports the same count. `pause` and a diagnosis round report the
same way.

Interim behavior: the estimated end is the command's start, so the command's own
time counts as active. Slice 3 replaces it.

Accepted: `slice-clock-gone-run.test.mjs`, "eight minutes after a run is killed,
every report of its slice | diagnosis round …" (red first), plus the reused-PID,
unreadable-table and other-namespace cases on the module. Added-file guards ran
green: installation payload and import closure, native import closure.
Learning: `run` is identified by PID, a `slice-clock-run:<id>` process title and
its PID namespace, because `ps` prints a command line differently per locale.

Proof: new cases in a new `slice-clock-gone-run.test.mjs`. The command of the
killed `run` must not outlive the case. The premise table's live-run case and
the ended-session case stay green.

### 3. An estimated end is the last moment `run` was alive

Type: Behavior
Status: done

Behavior: a slice starts at minute 0, a `run` starts at minute 6, the clock
reads minute 7 when `run` last notes that it is alive, and its process is killed
outright → `status` at minute 15 → 14 active minutes, one estimated end, and the
command entry ends at minute 7. From minute 16 the report carries
`overrun: true`.

Also, when the process table cannot answer for a `run`, its command counts as
running while the last note is at most a minute old, and as gone, ended at that
note, once it is older.

Proof: a case in `slice-clock-gone-run.test.mjs` moves the clock time, waits for
the record to show the note, then kills `run`. The slice 2 cases keep their
counts with the new end. Direct cases on the module cover both sides of the
minute for a table that cannot answer.

Accepted: `slice-clock-gone-run.test.mjs`, "a run killed after it was last alive
at minute 7 …" (red first), the case that keeps `lastClockCommandAt`, three
unanswerable-table cases, and a live `run` replacing a wrong estimate.
Observed on macOS, 2026-12-31, every clock command under `sandbox-exec`, which
refuses `ps`: a live `run` stayed outside active time, and after `SIGKILL` at
its last note at minute 2 of a slice, `status` at minute 10 reported 9 active
minutes and one estimated end.

### 4. The hook tells the agent of an overrun behind a gone `run`

Type: Behavior
Status: done

Behavior: a slice's `run` was killed at minute 1 and the clock reads minute 17 →
an agent's tool call runs the host hook → the hook answers with the overrun
message once for that agent, and the story counts one overrun. With a live
`run` the hook answers `{}`.

The hook reads the process table only while the running slice has an open
command, and still never fails a tool call.

Proof: new cases in `slice-clock-hook.test.mjs`.

Accepted: "an agent past the limit behind a killed run is told once …" (red
first) and "a tool call while a run is alive passes without a message", which
fails when a live `run` is taken for gone. The pid file of the older killed-run
case in `slice-clock-ended-session.test.mjs` is now also written by rename, so
its reader cannot see it empty.

### 5. Guidance says what a stopped command leaves

Type: Behavior
Status: done

Behavior: an implementer stops its own proof command and reads
[Track active time](../../../Distribution/src/skills/dough-execute-plan/references/oversized-slice.md#track-active-time)
→ it learns that time after the stop counts as active, that the clock needs no
repair, what `estimatedCommandEnds` means, and that a `run` killed outright
leaves no exit file.

Follow [author-open-dough-skills](../../../.agents/skills/author-open-dough-skills/SKILL.md)
and its behavior review. Edit `oversized-slice.md`, and remove the wording that
the change makes untrue. Amended after the slice: `proof-evidence.md` "Read the
run record" gains one sentence, because it told a reader to continue the
existing command whenever a record has no `exitStatus`, against this slice's
promise that a killed `run` leaves no result.

Proof: the behavior review, walked for an implementer that stops a hung proof
command at minute 5 of a slice. `cursor-proof-wait.test.mjs` stays green.

Accepted: the review walked both stops with the source clock in a scratch
repository, signal at minute 5 and `status` at minute 8. `SIGTERM`: exit file
`143`, finished run record, 3 active minutes, no estimate. `SIGKILL`: no exit
file, no `exitStatus`, 3 active minutes, one estimated end, and the command
itself still running, so the text says to end it before a new run. Payload link
and inventory checks and `cursor-proof-wait.test.mjs` are green.

## Execution complete

Product advice: no change. The delivered behavior matches the story's goal,
scope and key examples, and no queued story depends on it. Its Evaluation waits
for later executions after a release, and stays recorded at ODF-539.

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| A stop `run` can handle ends the command with exit file and run record | 1 | New case; host observation on Claude Code |
| Time after that stop is active, with no estimate reported | 1 | New case |
| A gone `run` stops counting as running in the same session, without repair | 2 | New cases |
| Every report of that slice says an end was estimated | 2 | New cases: `status` twice, `pause` |
| The same for a diagnosis round | 2 | New case |
| The estimate is the last moment `run` was alive, never later | 3 | New case |
| The overrun is reported once the limit is passed | 3, 4 | New cases for `status` and the hook |
| A command still running stays outside active time | 2, 4 | Existing overlapping-commands case; new hook case |
| A command that ends normally reports as today | 1 to 4 | Existing clock cases stay green |
| An ended session settles as today | 2 | Existing ended-session cases stay green |
| Agents know what a stopped command leaves | 5 | Behavior review |

## Story obligations

### G1. A command that ignores the passed-on signal
Reported: slice 1 — "Untested: a command that ignores the signal. `run` now keeps waiting for it, where before `run` died and left it behind."
Story clause: "A command that is still running stays outside active time, as today."
Disposition: no user cost "After a proof command is stopped, the coordinator still sees the slice's real active time": that command is still running, so its time stays outside; when the host then kills `run` outright, slice 2 settles the entry.

### G2. A second signal during the final writes
Reported: slice 1 — "Untested: a second signal during the final writes. The handlers stay installed to cover it."
Story clause: "The exit file and the run record are written too."
Disposition: no user cost "After a proof command is stopped, the coordinator still sees the slice's real active time": the handlers stay until `run` exits and the writes are synchronous, so a second signal cannot interrupt them.

### G3. The estimated end is the command's start
Reported: slice 2 — "The interim end is set in one place, `estimatedEnd` in `slice-clock-gone-run.mjs`."
Story clause: "Its command ends at the last moment the clock knows `run` was alive"
Disposition: proved by slice 3: `slice-clock-gone-run.test.mjs`, the minute-7 case, where the entry ends at minute 7

### G4. A gone run is never noticed where the process table cannot answer
Reported: slice 2 — "if a `run` is killed together with its own namespace, a reader outside it never settles the command. Time after that kill stays uncounted there, as with an unreadable process table."
Story clause: "A `run` that is gone without a recorded end is noticed by the next clock command"
Disposition: proved by slice 3: the three unanswerable-table cases in `slice-clock-gone-run.test.mjs` and the `sandbox-exec` observation recorded in slice 3

### G5. An overrun counted from a wrong estimate stays counted
Reported: slice 3 — "If a wrong estimate already made a report count an overrun, the later correction does not undo that story overrun. This can only happen where the table cannot answer."
Story clause: "A sleeping machine, an ended session"
Disposition: excluded "A sleeping machine, an ended session (`--after-ended-session`) and records already left open by earlier executions stay as they are."

### G6. A live run after a new session started
Reported: slice 3 — "If a new session starts while a wrong estimate stands, a `run` that is still alive still replaces it. This is untested."
Story clause: "A command that is still running stays outside active time, as today."
Disposition: no user cost "After a proof command is stopped, the coordinator still sees the slice's real active time": the `run` is alive, so its own end is the true one, and `noteAlive` gives it that end; an end the ended session settled itself carries no estimate mark and stays, which a case observes.

### G7. The run record guidance does not cover a killed run
Reported: slice 5 — "No result ever comes after an outright kill, so this contradicts the new text. I recommend correcting it in this story."
Story clause: "The exit file and the run record are written too."
Disposition: proved by slice 5: `proof-evidence.md` "Read the run record" now says a `run` killed outright never adds a result and links to the passage that says what to do

## Plan review

Refinement was not needed: five slices, each with one outcome and its own proof
loop, and the interim behavior of slice 2 is replaced by slice 3. This review
found no remaining slice-specific concern.
