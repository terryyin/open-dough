---
id: SEED-349
status: active
planted: 2026-11-14
trigger_when: selected from the product backlog
scope: story
---

# SEED-349 — Native admission substitute ends with an empty stream

<a id="explain-native-admission-substitute-empty-stream"></a>

### Explain and repair an empty native admission substitute stream

**Identity:** SEED-349#explain-native-admission-substitute-empty-stream
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/892-explain-native-admission-substitute-empty-stream/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"89d92fb05262c52ea1a9c15719fbb866a48cf54408e43ef31f661d96f7d2631d","plan":"fe1b1208881e7446a6c530a5275115883bb09f54a25620f607a115a02609ef74"}}
```

**Goal.** A developer running `npm test` gets the same native admission
result every time, locally and in CI, instead of an occasional unexplained
"incomplete or stale native stream (missing)" failure. This restores trust in
the repository suite's native publication checks; it does not promise that
other load-sensitive jobs become stable.

**Evidence so far.** In a full `npm test` on 2026-11-13 (22:11–22:53 +0800,
load falling from a 15-minute average of 77 to 14),
`git-publication-native-admission-correction.sh` and `-investigation.sh`
(`Distribution/evaluation/tests/git-publication/`) failed with that reason:
the substitute host admitted the claim but left `events.jsonl`, `response.md`
and `stderr.log` empty. A direct run minutes later failed the same way; about
570 later targeted runs and the next full gate passed. Inducing SIGTERM on the
host's bash reproduces the signature. SEED-334 added host-exit diagnostics
(`NATIVE_AGENT_EXIT_LOG`, `<run>/host-exit.log`, printed on failure) that name
a caught signal, an errexit command and line, a KILL, or a host still running.
No recurrence has been seen since: no failing `main` CI run among the last
100 (2026-11-26 to 2026-11-29) reports it, and none of about 2,700 retained
local `host-exit.log` records shows a host ending early (checked 2026-11-29).

A first loaded probe on 2026-11-29 ran 427 admission-check invocations from
eight workers beside a full local suite for 60 minutes with no recurrence.
Its load reached only a 15-minute average of 32, against 77 on 2026-11-13,
and load was sampled only at start and stop. Terry then kept the story at the
front of the queue rather than closing it. The substitute buffers its whole
stream and writes it only after the last command, so any end of the host
after admission leaves all three files empty; the empty `stderr.log` points
at a signal or a command that fails silently.

**Scope.**

- Required: name the cause from a recurrence's host-exit record or from a
  deterministic reproduction, then repair it with a test that fails first on
  that cause, or show with evidence that the cause lies outside this
  repository.
- Required: the next recurrence attempt reaches load comparable to
  2026-11-13, a 15-minute average near 77, and keeps running the two checks
  while that load falls, recording load each minute. Reaching it may use
  deliberate local load (a full local suite beside repeated runs of the two
  checks); it is unpaid and touches no shared system.
- Scope limits: other load-sensitive jobs and the 180 s job deadline, unless
  the cause is shared; real (paid) native host runs; changing what the
  assessor accepts as a complete stream.
- Safe stopping point: a confirmed cause with its evidence, before the repair.

**Key examples.**

1. The two admission checks run repeatedly beside a full local suite at a load
   near 2026-11-13's → one run fails with the empty stream → its printed
   `host-exit.log` names how the host session ended (for example "caught
   SIGTERM", or "stopped by status 1 at line N: <command>"), which points at
   the code or process that ended it.
2. That cause is induced deterministically in a focused test (for example the
   named command failing, or the named signal arriving at the named point) →
   the test fails on the current code → after the repair it passes, and the
   two admission checks pass under the same load.
3. The record names an end no repository code causes (for example the OS
   killing the process under memory pressure, with its system log entry) →
   the evidence is recorded in this story and it closes without a code
   change.
4. The 2026-11-29 probe peaks at a 15-minute average of 32 with no
   recurrence → it does not test the 2026-11-13 condition, so the story stays
   open for an attempt at that load.
5. A bounded run that holds a 15-minute average near 77 and continues as load
   falls produces no recurrence → the run count, per-minute load and duration
   are reported; whether to close with the diagnostics kept or to keep the
   story waiting for a natural recurrence is Terry's decision
   (recommendation: close, since the diagnostics already name any future
   recurrence's cause).
