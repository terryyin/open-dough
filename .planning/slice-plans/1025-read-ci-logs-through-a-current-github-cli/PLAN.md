# Read failed CI logs through a current GitHub CLI

**Identity:** SEED-010#read-ci-logs-through-a-current-github-cli

**Source:** [Read failed CI logs through a current GitHub CLI](../../seeds/SEED-010-learn-from-execution-retrospectives.md#read-ci-logs-through-a-current-github-cli)

## Goal and scope

An agent repairing a failed GitHub Actions job reads its log through the
installed CI diagnostic with GitHub CLI 2.108.0 as with 2.76.2. A CLI failure
the diagnostic does not handle reports the CLI's exit status and GitHub's HTTP
status in place of a bare "gh failed".

Excluded:

- Which failure lines the diagnostic recognises in a log it has read
  ([ODF-570](../../../docs/maintainer/findings/ODF-570.md), Vitest's lines).
- Which CLI a machine or an already running request owner resolves.
- Remembering across calls that a CLI needs the flag. A coloured log on a
  refusing CLI costs one refused call and one repeat each time.

## Preserved promises and constraints

- Nothing the CLI printed on its error stream reaches a report: it can carry
  tokens and private paths.
  [ci-github-diagnostic-logs.test.mjs](../../../Distribution/tests/skills/dough-execute-plan/ci-github-diagnostic-logs.test.mjs)
  guards this with a secret in every failing answer, and keeps doing so.
- The request owner's endpoint accepts the same requests as today
  (`fixedRequest` in
  [github-request-owner-wire.mjs](../../../Distribution/src/skills/dough-execute-plan/scripts/github-request-owner-wire.mjs)):
  a caller still cannot pass a flag of its own.
- A log without escape sequences is one `gh` call, with the arguments it has
  today.
- Test rules and the lint-first proof command from
  [AGENTS.md](../../../AGENTS.md#test-automation). Failures follow the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Decisive premises

Observed 2026-12-21 in this plan's worktree at `f0e09b0e2`, with
`/opt/homebrew/bin/gh` 2.108.0 and `/Users/terryyin/.nix-profile/bin/gh`
2.76.2.

| Premise | Slice | Observation | Result |
| --- | --- | --- | --- |
| The symptom reproduces through the diagnostic with 2.108.0 | 1 | The real-CLI command under [Outside-in proof](#outside-in-proof), `GH_BIN=/opt/homebrew/bin` | Settled: exit 0, all four failed jobs `logUnavailable` "… failed: gh failed", four `log-unavailable` gaps |
| The same command with 2.76.2 reads all four logs | 1 | The same command, `GH_BIN=/Users/terryyin/.nix-profile/bin` | Settled: four excerpts, no escape character in the output, job 156024717224 lists `FAIL: e2e/sessions/agent-launch-session-state-pace.spec.ts:117`; job 156024717075 lists no failure (`no-recognized-failure`, ODF-570) |
| 2.108.0 marks the refusal recognisably and answers with the flag | 1 | `gh api --include [--allow-escape-sequences] repos/terryyin/open-dough/actions/jobs/156024717075/logs`, the owner's own call form | Settled: without the flag, exit 1, the 200 head on stdout (1001 bytes) and "the response contains terminal escape sequences; pass --allow-escape-sequences to output it anyway" on stderr; with it, exit 0 and 373656 bytes |
| 2.76.2 needs no flag and rejects it | 1 | The same two calls | Settled: 373656 bytes without the flag; with it, exit 1, no stdout, "unknown flag: --allow-escape-sequences" |
| The real-CLI proof route runs from this worktree without the shared owner | 1 | The command below with a mode-700 `DOUGH_GITHUB_REQUEST_OWNER_ROOT` and the chosen CLI first on `PATH` | Settled: both runs answered through their own owner. A directory open to other users is refused ("its endpoint is open to other users") |
| The test fixture's `gh` accepts only `api --include ROUTE` | 1 | Read [instrumented-github-test-fixtures.mjs](../../../Distribution/tests/skills/dough-execute-plan/instrumented-github-test-fixtures.mjs): any other argument list exits 2 "unexpected gh call" | Known work for slice 1, which teaches the fixture both CLI behaviours |
| Only the diagnostic's log tests assert the "gh failed" wording | 2 | `grep -rn -B6 "gh failed" Distribution/tests dashboard` | Settled: `ci-github-diagnostic-logs.test.mjs` asserts it for the no-head "failed" case. [ci-github-diagnostic.test.mjs](../../../Distribution/tests/skills/dough-execute-plan/ci-github-diagnostic.test.mjs) and [ci-github-acquisition-owner.test.mjs](../../../Distribution/tests/skills/dough-execute-plan/ci-github-acquisition-owner.test.mjs) assert its absence from owner-unavailable reports, which slice 2 leaves alone; the dashboard match is the words "through failed" |

## Outside-in proof

| Promise | Owner | Proof |
| --- | --- | --- |
| A coloured job log is read through a CLI that refuses escape sequences by default | Slice 1 | New cases in `ci-github-diagnostic-logs.test.mjs` against the fixture `gh` in refusing mode: the job's entry carries the excerpt without escape sequences, and the journal shows the plain call, then the same call with `--allow-escape-sequences` |
| The same log through a CLI that does not know the flag | Slice 1 | Fixture `gh` in flag-rejecting mode: the excerpt, and one call without the flag |
| A log without escape sequences is one call | Slice 1 | Refusing mode with a plain log: one call, today's arguments |
| Both real CLIs read run 50565268200 attempt 1 | Slice 1 | The real-CLI command below for each `GH_BIN`: no `logUnavailable`, and job 156024717224 lists the `FAIL:` line at 117 |
| An unhandled CLI failure reports exit status and HTTP status, and nothing the CLI printed | Slice 2 | The "failed" case of `ci-github-diagnostic-logs.test.mjs`, extended with a 200 head: `logUnavailable` names exit 1 and HTTP 200, the no-head case names exit 1 alone, and stdout still omits the secret |

Focused command, both slices:

```sh
npm run --silent lint -- --authored && PATH=/opt/homebrew/bin:$PATH bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-github-diagnostic-logs.test.mjs Distribution/tests/skills/dough-execute-plan/ci-github-diagnostic-coloured-logs.test.mjs Distribution/tests/skills/dough-execute-plan/ci-github-diagnostic.test.mjs Distribution/tests/skills/dough-execute-plan/github-request-answer.test.mjs Distribution/tests/skills/dough-execute-plan/github-requests.test.mjs Distribution/tests/skills/dough-execute-plan/ci-github-acquisition-owner.test.mjs
```

Real-CLI command, read-only and unpaid, run once per `GH_BIN`
(`/opt/homebrew/bin`, then `/Users/terryyin/.nix-profile/bin`):

```sh
O=$(mktemp -d) && chmod 700 "$O" && DOUGH_GITHUB_REQUEST_OWNER_ROOT="$O" PATH="${GH_BIN}:/usr/bin:/bin:$(dirname "$(command -v node)")" node Distribution/src/skills/dough-execute-plan/scripts/ci-github-diagnostic.mjs failure terryyin/open-dough 50565268200 1
```

GitHub keeps these logs for 90 days from 2026-12-20. Hosted CI has one CLI
version, so this command is the only proof against both real CLIs; record its
two results in the plan.

## Current decisions

- The request owner's own `gh` call repeats once with
  `--allow-escape-sequences` when the CLI refuses for escape sequences, inside
  the same turn, and its answer is the repeat's. The owner is the one place
  that runs `gh`, so callers and the endpoint's accepted requests stay as they
  are, and an older CLI never sees the flag.
- The refusal is recognised from the CLI's fixed sentence about terminal
  escape sequences on its error stream, read where other printed failures are
  classified. It stays inside the request modules: no new failure kind reaches
  the dashboard's failure messages.
- The unhandled failure keeps kind `failed` and gains the exit status as
  optional data. The report words it from that and the answer's HTTP status.
- [github-request-answer.mjs](../../../Distribution/src/skills/dough-execute-plan/scripts/github-request-answer.mjs)
  and
  [github-request-calls.mjs](../../../Distribution/src/skills/dough-execute-plan/scripts/github-request-calls.mjs)
  are each 250 lines, the file-size limit. Slice 1 owns their cohesive split
  where it adds to them: the classification of what `gh` printed about a
  failure (`classify`, with the new recognition) as its own module, and the
  single `gh` run with its repeat (`#ran`) as its own module. Callers and the
  existing request tests keep their imports' behavior.
- North Star: no topic bears on this work.

## Slices

### 1. A coloured job log is read whichever CLI runs
Type: Behavior
Status: done
Proof: the focused command with the three new fixture cases, then the real-CLI command for both `GH_BIN` values with their results recorded here.

Accepted 2026-12-21: the focused command passes with the three cases. The
real-CLI command with 2.108.0 and with 2.76.2 exits 0 and prints identical
output: no `logUnavailable`, no escape character, and job 156024717224 lists
`FAIL: e2e/sessions/agent-launch-session-state-pace.spec.ts:117`; job
156024717075 lists no failure (`no-recognized-failure`, ODF-570). The repeat
applies to reads only, so a workflow rerun is never sent twice, and not while a
rate-limit wait met meanwhile stands.

Behavior: a failed job's log holds terminal escape sequences → the agent runs
`ci-github-diagnostic.mjs failure` on a machine whose CLI refuses them by
default, or one that does not know the flag → the job's entry carries its
excerpt and failure inventory without escape sequences. A log without them is
one call with today's arguments.

### 2. An unhandled CLI failure says how the CLI and GitHub answered
Type: Behavior
Status: done
Proof: the focused command, with the extended "failed" cases.

Behavior: `gh` exits non-zero for a reason no category covers → the diagnostic
reports the job's log unavailable with the CLI's exit status, and GitHub's HTTP
status when GitHub had answered, and with nothing the CLI printed.

Accepted 2026-12-21: the focused command passes. `logUnavailable` ends "gh
failed with exit status 1 after GitHub answered HTTP 200" with a 200 head and
"gh failed with exit status 1" without one, and stdout omits the secret in
both. Every report worded from a `GitHubAcquisitionFailed` gains the statuses,
the CI observer's included. The coloured and plain log cases moved to
`ci-github-diagnostic-coloured-logs.test.mjs`.

## Story obligations

### G1. A login change or departure between the two runs has no test
Reported: slice 1 — "no test covers a login change or a requester leaving between the two runs."
Story clause: "the agent repairing it reads the failing assertion through the installed CI diagnostic"
Disposition: no user cost "the agent repairing it reads the failing assertion through the installed CI diagnostic": in `AdmittedCalls` the repeat asks the same `#refusalToRun` as the first run and then ends in the same unanswered path, so the requester has left or its login no longer stands and no result is owed to it.

### G2. An older running owner's failure is proved on the error class only
Reported: slice 2 — "This is asserted on the error class only, not against a real older owner."
Story clause: "which CLI an already running request owner resolved, stay as they are"
Disposition: no user cost "whichever supported GitHub CLI version the machine has": an owner started before this change sends `failed` without an exit status, and the report then says "gh failed", with the HTTP status when GitHub answered; the next owner sends it.

## Refinement and readiness

Refinement not needed: two bounded slices, each with one proof loop and mapped
proof. Remaining concern: none identified in this review.

## Execution complete

Product advice: no change. The delivered reads meet both key examples, and the
unrecognised Vitest lines stay with ODF-570. Installed projects and request
owners already running get the fix with the next release and update.
