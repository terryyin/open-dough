# Keep registered inherited failures unread

**Identity:** SEED-474#keep-registered-inherited-failures-unread

**Source:** [Keep registered inherited failures unread](../../seeds/SEED-474-keep-registered-inherited-failures-unread.md#keep-registered-inherited-failures-unread)

## Goal and scope

Protect the coordinator's existing actionable-failure delivery guarantee when
an excluded revision completes on a failed inherited source this execution
registered. Close the confirmed missing proof path from
[SEED-472's Intent Coverage finding](../../done/SEED-472_ad-hoc-work.json)
at `bff77b058`. No delivered product defect was found: test-only work
unless the new proof exposes one. Preserve existing exact, unregistered,
success and recovery behavior; no broader observer/host changes.

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
throughout. Local gate (AGENTS.md): run long macOS checks from a fully awake
machine on AC power under `caffeinate -s -i`; check `pmset -g batt` and
`uptime` before launch. Use the repository runner, authored lint and
format/guarded delivery gates; no broader local suite needed for a
case-only edit, because no production surface, fixture or test selection
changes. Hosted CI runs the full groups.

## Architecture and PFE

- [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md):
  inexpensive discriminating unit proof of the existing domain rule, without
  duplicated implementation or recreating worker journeys.
- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  reuse the existing polled-history case arrangement and mailbox store
  operations; do not create or extend support wrappers.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  the existing distribution Node unit boundary is sufficient, no new browser
  or subprocess journey.
- The completion handler `completeRevision` is the production entry behind
  the installed command; its failure return precedes the shutdown/unread
  scan. `ci-excluded-revision-poll-cases.mjs` already derives inherited
  ownership from actual registered Git history, whereas the exact-failure
  retention case observes delivery state only on an exact revision.
  Reuse `createPolledHistory(t)`, `publishMailboxEvent`,
  `readDeliveryProgress`, and `readMailboxEvents`; no new model or production
  consumer. The fixture's `complete(tip)` calls that real handler with a
  requested SHA, isolated Git root and mailbox storage, injected
  worker-liveness result and cancelled wait to read the settled result
  immediately. The poll accepts provider run facts (head SHA, attempt,
  run ID, conclusion and context); only GitHub acquisition and worker
  liveness are substituted. Real Git, coverage, receipt and mailbox
  persistence remain in the proof. This does not claim a fresh end-to-end
  host delivery or live-worker observation, which kept journeys own.

## Decisive premises and baseline

Observations 2026-12-11 in the preparation workspace at `c80cca2a5`,
macOS on AC, Node v24.21.0, Homebrew Bash 5.3.20. Fresh scratch
observations were necessary since the old coverage report; the case was
removed and the handler restored before any planning write.

| Premise | Consuming operation and result |
| --- | --- |
| Existing registered inherited history actually reaches the failure/retained completion with a real unread event. | Scratch added one distinct case to `ci-excluded-revision-poll-cases.mjs`: register `history.pushed`, register a planning-only tip, poll A as failed, publish its `CI_FAILURE` with actual source SHA/run ID/attempt, capture delivery progress and verify its sequence exceeds the cursor. Call `history.complete(tip)`; verify receipt from registered A, failure, retained shutdown, unchanged progress and the event in the unread suffix using the *post*-completion cursor. Command below: 8/8 passed. |
| The case discriminates the missing transition, rather than merely restating setup or receipt data. | In scratch only, immediately before the failure/cancelled return of `completeRevision`, for failure with inherited registered evidence, call `recordDeliveryProgress` for each observer in `observationChain` through its last event sequence (the original finding's fault). Same command: exit 1; 7 existing cases passed, only new case failed at equality of delivery progress (expected `{deliveredThrough: 0}`, actual `{deliveredThrough: 1}`); earlier receipt/retention assertions passed. Restore unmodified handler: same command 8/8 passed. Restore case file; clean Git status. |
| Both maintained aggregate checks work in this profile. | After restoring scratch, below aggregate runner command, 32/32 excluded-revision and 21/21 mailbox-complete cases passed. The former imports poll and completion cases, the latter imports exact retain cases. `scripts/test-jobs.sh` with `OPEN_DOUGH_TEST_DIR=Distribution/tests` selected both named Node checks. No affected product/test/runner changes between `c80cca2a5` and fetched `46f5af89f`. |

Scratch observation command (exit 0/1/0, case outcome report counted as
above):

```sh
caffeinate -s -i env PATH=/opt/homebrew/bin:$PATH bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-excluded-revision-poll-cases.mjs
```

Restored aggregate baseline:

```sh
caffeinate -s -i env PATH=/opt/homebrew/bin:$PATH bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs Distribution/tests/skills/dough-execute-plan/ci-mailbox-complete.test.mjs
```

## Outside-in proof

| Promise | Owning slice and observation |
| --- | --- |
| Completing excluded D on registered failed A keeps failure actionable | 1: actual completion receipt references A, registered, failure, retained; capture the real unread A event before completion and find it afterwards with the current delivery cursor, which has not moved. |
| Proof catches acknowledgment without losing receipt/retention | 1: the same production fault fails the new unread assertion; revert fault and rerun green. |
| Keep existing behavior and proof | 1: retain all existing cases, including the exact-failure and unregistered-source boundaries; both imported aggregate checks green. |

## Slices

### 1. Registered inherited failures stay unread

Type: Structure
Status: done

Correction: add the one missing test-suite observation while preserving the
existing production behavior. In
`Distribution/tests/skills/dough-execute-plan/ci-excluded-revision-poll-cases.mjs`
(currently 147 lines), add a distinct case with the scratch arrangement
above. Setup creates the failed source and an actual pending event, not the
desired outcome. Assert the source's sequence was unread before completion,
and its identity still appears in `readMailboxEvents(directory,
after.deliveredThrough)` after completion; comparing only the full event log
would miss the regression. Assert delivery progress remains unchanged.
Retain the current receipt/retention cases (their other-owner variant and
receipt details remain useful). Keep the test's name about leaving the
registered inherited failure unread. No new fixture or support module;
existing builders used through the polled-history/provider fixture. Shared
test-entry selection at preparation: case file `makeMe:false`,
`pageObjects:false`; aggregate `ci-excluded-revision.test.mjs`
`makeMe:true`, `pageObjects:false`. Reapply dough-makeme at implementation
before editing, and retain its selected convention for the aggregate's
fixtures.

Proof: first run the focused case file, then apply the described scratch
fault to the handler, run the focused case again and confirm the new case
fails for delivery-progress advancement (not setup, verdict, or retention);
revert **all** mutation code before running formatted green proof. No
mutation may be delivered. If clean production instead fails, diagnose and
repair through the failure policy before acceptance; reassess if this
cannot fit the bounded slice. Final focused proof:

```sh
npm run --silent lint -- --authored && caffeinate -s -i env PATH=/opt/homebrew/bin:$PATH bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs Distribution/tests/skills/dough-execute-plan/ci-mailbox-complete.test.mjs
```

The expected green count is 33 excluded-revision cases (one added) and 21
mailbox-complete cases. No existing test is removed or renamed.

## Planning review

Slice-plan refinement not needed: one bounded retro proof correction, one
common completion rule, no new responsibility or hidden preparatory slice.
The scratch witness reached the exact observation and caught the fault;
the 15 active-minute slice budget fits this small local edit and proof.
No remaining slice-specific concern identified.

## Execution context and accepted proof

Story Branch Mode, established checkout `/Users/terryyin/git/open-dough/.worktrees/keep-registered-inherited-failures-unread`,
branch `codex/keep-registered-inherited-failures-unread`, publisher
`dashboard-territory.local-open-dough`, agent Nana-chan. Starting revision
`0a176272bbc50019289d8c8a72ed72f8c03368a2`; accepted Take and initial
candidate `6ca312fbf54c2648654dfd6346450a1c9258c6b9` on origin/main and
the origin execution branch. Native checkout-local locked dependencies and
prerequisite validation succeeded (Node 24.21.0, Chromium 158.0.8127.18);
machine awake on AC. Trunk claim CI unobserved. Origin execution branch
observer: GitHub CI (`ci.yml`, CI, workflow ID 351271804),
coordinator `seed-474-8284c2b3`, cell `g12:11`, session 15581, PID 53547,
directory `/tmp/dough-ci-501/watch-QwAJ1Q`, bound to this checkout.

Slice 1: one new test `completing an excluded revision leaves its registered inherited failure unread`,
using actual completion over polled Git history and mailbox persistence.
Asserted pre-completion sequence unread, inherited source identity/registration,
failure verdict, observer retention, unchanged delivery progress and exact
source failure in the suffix from the post-completion cursor. The temporary
planned fault advanced delivery progress from 0 to 1 without changing the
receipt; only the new assertion failed, and all seven preexisting cases
passed. The handler was restored byte-for-byte (matching HEAD blob
`06624500acd346bafa55eef7735d5b5411c7d00e`). Focused case passed 8/8;
restored aggregate proof passed 33/33 excluded-revision and 21/21 mailbox-complete,
with the authored lint/typecheck prefix and planned runner/wrapper. Decisive
observations and terminal run records retained in the worktree Git evidence
directory: `slice1-report.md`, `slice1-focused-green.log.run.json`,
`slice1-mutation.log.run.json`, `slice1-aggregate-green.log.run.json`.
No remaining proof gaps. No production or fixture change; all existing cases
unchanged. Independent refactor disposition: subject test only, existing
domain operations/fixture reused, no new duplication, naming, boundary or
size candidate found; no separate pass needed. No generation needed.

Retrospective: attributable delivered implementation `c8e13609c171d7522e2e29e6320b41c5d95a4431`
on the origin execution branch; the Take is provenance only. Review confirmed
the one unit case exercises the actual completion handler and persisted event
and is complementary, not redundant, to the exact-revision subprocess
retention journey and inherited receipt/ownership cases. No E2E was added or
removed; a live-worker journey remains independently useful for its actual
worker/command interaction. No architecture, product, or proof correction
needed. The planned fault settles the protection risk; no existing test or
discovery rule was changed, so automatic Intent Coverage is not selected.
Process review of the available coordinator and implementation record: setup
was performed in the correct checkout before implementation; the first
unbounded locked npm install was superseded by the documented bounded native
setup, an avoidable small duplication (3s install), no material new process
finding or change proposed. No proof rerun solely for review; CI still pending
at review.

## Execution complete

Product advice: no change — the bounded regression proof supports the existing
intent protection direction, with no new product behavior or backlog priority.
