# Prove bounded GitHub failure evidence in Node Vitest

**Identity:** SEED-413#github-failure-evidence-via-vitest

**Source:** [Prove bounded GitHub failure evidence in Node Vitest](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#github-failure-evidence-via-vitest)

**Split from:** SEED-413#github-request-lifetime-and-evidence-via-vitest
([plan 890](https://github.com/terryyin/open-dough/blob/489d36d1a027b1203366ac5eca2574a6e13bbdf9/.planning/slice-plans/890-prove-github-request-lifetime-and-evidence-on-vitest/PLAN.md)),
at its delivered slice 5.

## Goal and scope

Dashboard and CI maintainers get fast Node Vitest feedback that authenticated
GitHub reads leave bounded, safe evidence of their failures. The family's
last Chromium backend cases go, which supplies the
[runner cutover](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#retire-legacy-dashboard-backend-runner).

This plan owns the seven legacy specs (15 cases) in
`dashboard/backend-tests/observation/` at the 1 December 2026 recount
(`c20edc5a5`):

| Legacy spec | Cases | Disposition |
| --- | --- | --- |
| `authenticated-read-diagnostics` | 5 | Shared timeout, 403, rate limit and one-entry move in process (slice 1). The empty history, refusals and production mount retire: `authenticated-read-diagnostics-admission-node` proves them. |
| `authenticated-read-diagnostics-bounds` | 4 | Departure and admitted pin move in process (slice 1). Newest-100 and metadata move in process (slice 2). |
| `authenticated-read-incident-record` | 1 | Converted in place, real servers (slice 4) |
| `authenticated-read-incident-record-bounds` | 1 | Converted in place, real servers (slice 4) |
| `authenticated-read-incident-record-lifecycle` | 2 | Converted in place, real servers (slice 4) |
| `authenticated-read-incident-record-restart` | 1 | Converted in place, real restartable dev server (slice 4) |
| `authenticated-read-incident-record-stalls` | 1 | Converted in place, real server (slice 5) |

Exclusions:

- The other legacy observation specs, owned by
  [shared GitHub reads and the revision stream](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#shared-github-reads-and-revision-stream-via-vitest).
- The runner removal and the backend Playwright config.
- Production changes to diagnostics or the incident record. Change one only
  if a slice's proof finds a defect, under the failure policy.

## Key examples

1. Two readers wait on one admitted shared read and GitHub refuses it. The
   diagnostic read lists one entry with its cause, status and admitted pin.
   A reader that leaves early adds no entry.
2. After 101 failures, the history keeps the newest 100 of that source.
   Another source's list stays empty. Malformed, oversized or secret-like
   request metadata never appears.
3. GitHub answers an admitted read with more than the output bound. The
   incident history records the source, the cause `output-bound` and a local
   failure, with no status, no rate limit and no secret.
4. A replacement dashboard on the same machine lists the earlier process's
   failures, newest first, with their attribution. It reads a cleanly closed
   process as ended and a killed one as lost, and keeps the two instances of
   an in-place restart apart.
5. Stalls past the third in one window are folded into one entry, which is
   written on close.

## Architecture

- [North Star: Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Every case here leaves the backend Playwright runner.
- [North Star: Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
  The process-local cases (slices 1–3) use the production authenticated read
  middleware in process (`startInProcessAuthenticatedRead`, CLI transport),
  as the delivered `authenticated-read-shared-requests` and
  `authenticated-read-owned-bound` specs do. The process cases (slices 4–5)
  keep `startDashboardServer`. The incident record is about separate
  processes, their close, kill and restart, so a real process supplies the
  observation. Add no test-support wrapper. `diagnosticAllocationCase.ts`
  becomes a Vitest `test.extend` and loses its Playwright base.
- PFE: `sharedAllocationsPublished`, `servedHolding`, `readAt`,
  `answerSharedAllocation` and the diagnostics endpoint are reused as they
  are.

## Current decisions

- The in-process diagnostic history is one module-level list per Vitest
  worker module graph. Cases in one file share it. Assert on entries a case
  adds (a count before and after, or a source of its own), or give the
  newest-100 case its own file.
- `GitHubRequests` captures `DOUGH_READ_TIMEOUT_MS` when `ghRead.ts` is
  evaluated. The shared-timeout case sets a short bound before that module
  loads, as `authenticated-read-owned-bound.spec.ts` does, in a file whose
  other cases tolerate that bound.
- The oversized answer is the admitted shared allocation lookup's answer.
  The recorded category is that read's own, `addition`. G1's `content` named
  the read the old check used. The promise is the source, cause, local
  failure and absent status, rate limit and secret.
- A case that starts a real dashboard process, or a real `gh` writing past
  32 MiB, sets its own timeout argument inside the case. The legacy cases ran
  under Playwright's 30 s default. Use 30 s, or 60 s for the restart case.
  AGENTS.md permits an override only inside the individual test. Vitest runs
  a file's cases serially, so `test.describe.configure({ mode: "serial" })`
  goes.

## Decisive premises

All observed in this workspace at `c20edc5a5`, load average 7.5–9.9, with
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- <spec>`.
Scratch edits were reverted.

| Consumer and premise | Observation and result | Unverified remainder |
| --- | --- | --- |
| Slice 1, example 1: an admitted shared read with two waiters that GitHub refuses records one diagnostic with the admitted pin, in process. | Scratch: added a diagnostics read to `authenticated-read-shared-requests`'s refused-lookup case (two waiters, HTTP 500). Passed. `failures` held one entry: `cause: "http"`, `status: 500`, `category: "addition"`, `pin` set, `dispatched: true`. `record.failures` had length 1. | None. |
| Slice 1: a short read bound in process records a `timed-out` diagnostic. | Scratch: added a diagnostics read to `authenticated-read-owned-bound`'s own-timeout case. Passed (3.6 s). One entry: `cause: "timed-out"`, `failureCategory: "unknown"`, pin set. | None. |
| Slice 3, example 3: an oversized answer on an admitted read records `output-bound` in the incident history, in process. | Scratch spec: `startInProcessAuthenticatedRead({ ghTransport: "cli" })`, `servedHolding` with a 33 MiB answer carrying a secret marker on `shared.matches`, then released. The read answered 502. Diagnostics showed `cause: "output-bound"`, `failureCategory: "local"`, `category: "addition"`, no status, no rate limit, no marker, in both `failures` and `record.failures`. Passed in 2.9 s. A pinned content read of an unread path was refused 404 as unreachable. A content read of the seed was answered from the backlog check's cache, so no failure. | None. |
| Slices 4–5: the incident-record cases run on Node Vitest with real dashboard processes. | Scratch: swapped `pageTest.ts` for `vitest` in the five incident specs and `diagnosticAllocationCase.ts`, and raised the timeout. All 6 cases passed: record 1.8 s, bounds 1.8 s, lifecycle stall 2.6 s, clean close and kill 1.7 s, restart 6.3 s, stalls 5.3 s. At the 5 s default the stalls case timed out. Without a direct `vitest` import, the selector routed a spec to Playwright and it failed. | None. |
| Slices 1–2: the legacy diagnostics cases pass on Node Vitest as the baseline that the in-process cases replace. | Same scratch, with `test.describe.configure` removed and `describe` from Vitest: all 9 cases passed, 3 ms to 4.3 s. Newest-100 took 4.0 s and the three-cause case 4.3 s, each on a launched server. | None. |
| Proof route: `-g` filters a backend Vitest run; `-t` is refused. | `-t` exited 1: `The test:dashboard:backend command does not support: -t.` `-g "refused lookup"` ran 1 and skipped 3. | None. |

## Execution context

Story Branch Mode in the established worktree on
`codex/prove-bounded-github-failure-evidence-in-node-vi`. The starting
revision was `118e42a3b2668128cd7982a114e7985576123a22`. Origin accepted
the Take at `978009ad907b87fbb8549abcc7c47aa17780882a` on both main and
the execution branch. The publisher is `dashboard-territory.local-open-dough`,
with Eimi-chan as the assigned author.

The Codex stream observes the origin execution branch of
`terryyin/open-dough` via `ci.yml` (workflow CI). Coordinator
`codex-e6c0d8b1`, mailbox `/tmp/dough-ci-501/watch-ZY2D21`, PID 68556,
command session 86743, yielded cell `g302:21`.

## Ordered slices

### 1. Record one safe diagnostic for an admitted failure

Type: Behavior
Status: done
Estimate: 15 active minutes

Behavior: an admitted failure (shared timeout, unmarked 403, marked rate
limit) shows its typed cause, its safe evidence and its admitted pin. It
does so once per shared invocation, however many readers wait. A waiter that
departs, and a read held back before it fails, add no entry.

Proof: a new in-process Node Vitest spec over
`startInProcessAuthenticatedRead({ ghTransport: "cli" })`. It reads the
diagnostics endpoint and asserts the entries the case added. Scratch-break
`recordFailedRead` (return before `failures.push`): the cases fail. Revert
and they pass. Retire `authenticated-read-diagnostics.spec.ts` and remove the
departure and admitted-pin cases from
`authenticated-read-diagnostics-bounds.spec.ts`.

```sh
npm run --silent lint -- --authored && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:dashboard:backend -- \
  dashboard/backend-tests/observation/<new diagnostics spec> \
  dashboard/backend-tests/observation/authenticated-read-diagnostics-admission-node.spec.ts
```

Accepted proof: four in-process failure cases and three admission
equivalents passed in the focused Node command. The retained legacy bounds
spec passed its two remaining cases. Suppressing the history write failed
the three positive evidence assertions and the restored spec passed. The
runner selects the new failure and admission specs as Vitest and no longer
lists the retired diagnostics spec. Independent refactor found no change
needed. See checkout evidence `slice1-return.md`.

### 2. Keep only the newest safe diagnostic entries

Type: Behavior
Status: done
Estimate: 15 active minutes

Behavior: the history keeps the newest 100 failures of the requested source.
Another source's list stays empty. Malformed, oversized or secret-like
optional metadata is omitted and does not leak.

Proof: in-process Node Vitest cases, in their own file or ordered so the
module-level list starts empty. Assert length 100, the oldest of 101 absent,
the other source empty, and no secret, raw text, oversized request id or
rate-limit object from the bad optional fields. Scratch-break `historyLimit`
(101) and then `safeText`'s length bound: each fails its case. Retire
`authenticated-read-diagnostics-bounds.spec.ts`.

Accepted proof: both in-process cases passed. The first observes exactly
`wave-1` through `wave-100` after 101 refusals and no Pygardon history.
The second reads typed CLI and 429 failures without malformed, oversized,
or arbitrary secret-like metadata. The separate scratch changes each failed
at their intended history-length or request-ID assertion. Both files were
restored and both cases passed. The legacy bounds spec is absent from backend
discovery. Independent refactor found no change needed. See checkout evidence
`slice2-return.md`. Slice 1 was accepted on the execution branch at
`4986ad785ab50804b2189382de750bdee22ade04`.

### 3. Leave an incident-history record for an oversized answer

Type: Behavior
Status: done
Estimate: 15 active minutes

Behavior: an admitted read whose answer exceeds the output bound leaves an
incident-history record with its source, cause `output-bound` and
`failureCategory` `local`. The record has no status, no rate limit and no
secret. This settles G1.

Proof: the route in Decisive premises, asserting `record.failures` and the
private record files on disk carry no marker. Give the case 30 s inside the
case. Scratch-break `failureCategoryOf` so `output-bound` falls to the
default: the case fails. Revert and it passes.

Accepted proof: the 33 MiB admitted allocation lookup returns 502 and the
diagnostics endpoint returns its `output-bound` incident with source, pin,
`addition` category and `local` classification. Upstream status, rate-limit
metadata and the synthetic marker are absent. The same failed-read entry
appears in the private on-disk record and its files omit the marker. The
classification scratch change produced `unknown` and failed the intended
assertion. The restored Node case passed. The sole subject spec reuses the
existing middleware, MakeMe fixture and diagnostic readers, and the scope
review found no refactor candidate. See checkout evidence `slice3-return.md`.
Slice 2 was accepted on the execution branch at
`d718b169ef524778ee47223b1e471fb4ef4595e1`.

### 4. Read bounded incident evidence across processes on Node Vitest

Type: Behavior
Status: done
Estimate: 15 active minutes

Behavior: a new dashboard on the same machine reads earlier failures,
newest first, with their dispatch, failure and owner attribution and nothing
secret. The entry and byte budget keeps the newest records, counts what it
dropped, and keeps the start time and private permissions. A clean close
ends the record after its queued failure. A killed process reads as lost.
An in-place restart keeps its two instances apart. The first stall shows on
the next diagnostics read.

Proof: convert `authenticated-read-incident-record{,-bounds,-lifecycle,-restart}.spec.ts`
in place. Import `test` and `expect` from `vitest` directly, make
`diagnosticAllocationCase.ts` a Vitest `test.extend`, and give each case its
own timeout. Their assertions do not change. Scratch-break
`installIncidentLifecycle`'s close (skip `flushIncidents`): the clean-close
case fails. Revert and all six pass.

Accepted proof: five incident-record cases in four files moved to Node
Vitest with original assertions, real processes, and individual timeouts.
Fixture users import Vitest's `expect` directly for discovery and use the
existing allocation fixture extended from Vitest's `test`. Skipping the
close flush omitted `process-ended` and failed the clean-close assertion.
After restoration the nine-file consumer gate passed 15 cases with no
retries, including the one Playwright stall-folding case owned by slice 5.
Independent refactor found no change needed. See checkout evidence
`slice4-return.md`. Slice 3 was accepted on the execution branch at
`58cc2aa009932b050fb708ad62bcd554ed53011f`.

### 5. Fold excess stalls at close on Node Vitest, and close the family

Type: Behavior
Status: done
Estimate: 15 active minutes

Behavior: after three individual stalls in a window, later stalls fold into
one entry with the earliest folded time, the longest delay and the count.
Close writes that entry. No GitHub failure-evidence spec remains on the
legacy runner.

Proof: convert `authenticated-read-incident-record-stalls.spec.ts` in place
with its own 30 s timeout. Scratch-break the folding in `eventLoopWatch.ts`
(raise `writtenPerWindow` to 100): the case fails. Revert and it passes.
Print `groupFiles(backendGroup)` and record that none of the seven paths
remains, or each is marked Vitest. Run the consumer trace with the seven
legacy paths, `diagnosticAllocationCase` and `pageTest` as terms.

Accepted proof: the restored Node stall-folding case passed with no retry.
It observes three individual entries before close and a fourth persisted
entry with the folded count, delay and time afterward. Raising the
individual-stall limit to 100 exposed five visible entries and failed the
before-close assertion. The backend roster has both retired diagnostics
paths absent and all five retained incident paths on Vitest. The consumer
trace covered the seven former legacy paths, the allocation fixture and
`pageTest`; the previous observations still apply to the other paths.
The sole subject change updates the test runner and individual timeout,
with no refactor candidate. See checkout evidence `slice5-return.md`.
Slice 4 was accepted on the execution branch at
`608b5939666cb549d405de84c0793cb6432f6381`.

## Proof ownership

| Promise | Slice |
| --- | --- |
| Example 1: one safe diagnostic per admitted failure, pin, no entry on departure | 1 |
| Example 2: newest 100, source filter, safe metadata | 2 |
| Example 3 and G1: oversized-answer incident record | 3 |
| Example 4: record across processes, bounds, close, kill, restart | 4 |
| Example 5: folded stalls written on close | 5 |
| Supplier condition: no case in scope on the legacy runner | 5 |

## Plan concerns

Refinement was not needed: five slices with one proof loop each, all
premises observed, no Structure. This review identified no remaining
slice-specific concern.

## Local gate

Run each slice's focused check on a fully awake Mac on AC power under
`caffeinate -s -i` ([AGENTS.md](../../../AGENTS.md)), with
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES` and the
runner's strict reporter. Run all observation specs that import the changed
support (`diagnosticAllocationCase.ts`, `readDiagnostics.ts` support) after
slice 4. Apply post-change refactoring before each delivery. Follow the
shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for every local and CI failure. Hosted CI runs the full groups.

## Story obligations

### G1. Oversized-output incident record (first reported in slice 1 of plan 862)
Reported: slice 1 — "The incident-history record check was not carried over: source, category `content`, cause `output-bound`, no status or rate limit, and no secret in the history."
Story clause: "authenticated GitHub reads leave bounded, safe evidence of their failures"
Disposition: proved by slice 3: `dashboard/backend-tests/observation/authenticated-read-output-bound-incident-node.spec.ts` observes the admitted allocation incident through `record.failures` and independently polls its written entry before inspecting the private files.

## Execution complete

Product advice: no change. The delivered test migration keeps in-process
diagnostic proofs fast and retains real dashboard processes where process
lifecycle supplies the observation. All seven scoped legacy paths are
removed or discovered as Node Vitest. The separate runner cutover remains
the consumer of that result.

Product and proof review covered implementation through
`5f56d2803057fa10911b2c055ef8755e34ee4f49`. The migration follows
[ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
and the test North Star. Process review is deferred into wrap-up because
the retirement of the legacy admission assertions warrants the selected
Intent Coverage check. Branch CI is pending at the review boundary.
