# Cut managed delivery test time

**Identity:** SEED-464#run-distribution-tests-in-one-fast-ci-job

**Source:** [Cut managed delivery test time](../../seeds/SEED-464-optimize-distribution-test-feedback.md#run-distribution-tests-in-one-fast-ci-job)

## Goal and scope

Cut the CI time of the `execution-increment-managed-delivery*` Distribution
tests while every distinct delivery behavior keeps its proof. Most of their
cases build a real repository, sibling checkouts, real observer workers and
host hooks, then run installed `deliver` or resume, only to reach one
selection rule. That rule chooses the observer or session a delivery uses.
Prove those rules in Node over prepared mailboxes and session inputs, and
keep the real journeys the seed names.

Included: a liveness input on observer classification so it is directly
testable; direct tests of observer and session selection; removing real
cases whose regression those tests or a surviving journey detect; removing
overlap among the transport stall cases; and a CI timing comparison.

Excluded: other `dough-execute-plan` families, including
`execution-increment-fresh*` and `workspace-publication*`. Also excluded:
the CI matrix and shard patterns, which the sibling
[Run Distribution tests in one fast CI job](../../seeds/SEED-464-optimize-distribution-test-feedback.md#merge-distribution-tests-into-one-ci-job)
owns. No product behavior change.

Gates: the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
applies to every failure. A delegated focused proof command starts with
`npm run --silent lint -- --authored &&` (AGENTS.md). Run
`npm run --silent format` before each commit. Apply
[`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md): the
Distribution entry in `.planning/open-dough.json` selects it for
`tests/skills/*/*.test.mjs`. Local timing comparisons are relative, before
and after in the same session, with the load average recorded. No full
suite is required: no shared path changes, and hosted CI runs the rest.

## Baseline

Mean of `files[].durationMs` from `distribution-file-1.json` in the
`ci-proof-fragments-distribution-tests-1-attempt-1` artifact of main runs
[47352509136](https://github.com/terryyin/open-dough/actions/runs/47352509136) (`c97cc3403`),
[47334311132](https://github.com/terryyin/open-dough/actions/runs/47334311132) (`e6e0399a4`)
and [47319107104](https://github.com/terryyin/open-dough/actions/runs/47319107104).
Family totals were 91.0 s, 146.8 s and 90.2 s.

| File (`execution-increment-managed-delivery-…`) | Mean s |
| --- | --- |
| `transport` | 14.6 |
| `resume-owner` | 10.7 |
| `resume-owner-gaps` | 9.6 |
| `resume-transport` | 9.2 |
| `owner-gaps` | 7.5 |
| `transport-push` | 6.1 |
| `owner` | 5.9 |
| `codex-owner-gaps` | 5.4 |
| `recipient` | 4.2 |
| `reconciliation-stops` | 4.1 |
| `gaps` | 4.0 |
| (base) `managed-delivery` | 3.8 |
| `resume-codex` | 3.7 |
| `session` | 3.6 |
| `codex-owner` | 3.4 |
| `reconciliation` | 3.3 |
| `resume-lifecycle` | 3.2 |
| `codex` | 2.9 |
| `resume` | 2.8 |
| `resume-ownership` | 1.4 |
| Family total | 109.3 |

## Decisive premises

Observed at `247aa6393` in this preparation workspace on 2026-12-04.

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| Observer selection is decided by `classifyOwnedObservation` and `classifyRetainedStream` over mailbox directories. | Read `Distribution/src/skills/dough-execute-plan/scripts/ci-mailbox-match.mjs`. The owner claim filters candidates (`listOwnedMailboxes`), then `classifyObservers` returns `missing`, `live`, `ambiguous`, `ended`, `lost` or `unavailable`. The retained stream also returns `missing`, `foreign`, `wrong-target`, `detached` or `unclaimed`. `execution-increment-observation-gaps.test.mjs` already proves each kind's reason text. | Selection is reachable without delivery. Liveness is not injectable: `isLiveMatchingMailbox` calls `checkMailboxWorkerLiveness(identity, directory)`, which needs a running process whose command matches the worker. Slice 1 adds a liveness input. |
| A test mailbox needs no Git repository. | A scratch Node script in job tmp called `createMailbox({mode:"execution", repo, branch, root, identity: checkoutIdentity(root)}, {root, storage})` on a plain temporary directory, then `readMailbox(dir, root, storage)`. | It returned the request in 40 ms. `checkoutIdentity` falls back to the resolved path. |
| Session selection is pure over typed input. | Read `ci-host-bridge.mjs`: `withExplicitSession({sessionJson})` parses explicit JSON and throws on malformed input; `resolveHostSession({host, session, env})` prefers the explicit session, otherwise the host's own variable from `hostIdentity` (such as `CLAUDE_CODE_SESSION_ID`) from the supplied `env`. `hostInputOwner` in `ci-observer-owner.mjs` derives the owner from `session_id`/`conversation_id` and `agent_id`. No Distribution test imports `ci-host-bridge.mjs` directly. | Slice 4 tests these directly; no contract narrowing is needed. |
| Transport stall cases are wait-bound. | Read `execution-increment-managed-delivery-transport-test-fixtures.mjs`. | Each stall waits for `boundMs = 2_000` after real setup, so stall time falls only when a case is removed. |

Each new direct test's discrimination (fails with its rule disabled) is
observed during its slice by a scratch disable.

## Ordered slices

### 1. Classify observers directly in Node

Type: Structure
Status: done

Give `classifyOwnedObservation` and `classifyRetainedStream` an optional
typed `liveness(identity, directory)` input. It defaults to
`checkMailboxWorkerLiveness` and is passed through `classifyObservers` and
`isLiveMatchingMailbox`. Production callers stay unchanged. Add
`Distribution/tests/skills/dough-execute-plan/ci-mailbox-match.test.mjs`. Each
case creates mailboxes with `createMailbox` under a temporary storage and
root, with a recorded `identity`, a `worker.json`, an owner claim via
`claimMailbox`, and an optional `result.json`. Cover owned observation:
none claimed, one live, two live (ambiguous), ended, lost, unavailable, a
foreign or unclaimed observer never returned, and another target never
matched. Cover retained stream: missing, other checkout, wrong target,
detached worker, unclaimed, foreign claim, and live. Build mailboxes through a
MakeMe builder step in `Distribution/tests/support/ciMakeMe.mjs`, the only
test-support change allowed by the
[testability North Star](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).

Enables slices 2 and 3: their real cases that only reach a classification
become redundant.

Proof: each case fails under a scratch disable of its branch, then passes.
`npm run --silent lint -- --authored && scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-mailbox-match.test.mjs Distribution/tests/skills/dough-execute-plan/execution-increment-observation-gaps.test.mjs`

### 2. Keep one real ownership journey for deliver

Type: Behavior
Status: done

Behavior: installed `deliver` with only foreign or unclaimed observers of
its target reports the ownership gap. With its coordinator identity, it
establishes its own observer and never registers on a sibling's observer.
A Codex delivery registers only on the stream its coordinator armed and
retained.

Review `owner`, `owner-gaps`, `codex-owner` and `codex-owner-gaps`. Keep the
journeys above, one per host route the hook bridge distinguishes. Remove the
cases whose only distinction is a classification that slice 1 asserts: two
live observers, ended stream, unclaimed or wrong-directory retention, and
claims from another worktree. Record each removal and its covering case in
Learnings. Fold the remaining fixtures into fewer files only when that
removes setup.

Proof: `npm run --silent lint -- --authored && scripts/test.sh` over
`ci-mailbox-match.test.mjs` and the four files, with local elapsed time
before and after.

### 3. Keep one real ownership journey for resume

Type: Behavior
Status: done

Behavior: a resume recovers its coordinator's observer by owner claim and
registers its accepted increment once. A resume with no owned observer
reports the gap and registers on no stream, including a Codex resume.

Review `resume-owner`, `resume-owner-gaps`, `resume-ownership` and
`resume-codex` the same way as slice 2. Keep the recovery journey and one
gap journey per route. Remove classification-only cases (two live
observers, another target branch, ended own stream) that slice 1 covers,
and record each pairing.

Proof: `npm run --silent lint -- --authored && scripts/test.sh` over
`ci-mailbox-match.test.mjs` and the four files, with local elapsed time
before and after.

### 4. Choose the delivery session directly in Node

Type: Behavior
Status: done

Behavior: explicit session JSON, with its owner metadata, wins over an
ambient Claude session. Malformed explicit JSON is refused, not replaced.
Cursor and Codex delivery never adopt the ambient Claude session. A
delivery that names another session or an `agent_id` uses that owner.

Add `Distribution/tests/skills/dough-execute-plan/ci-host-bridge.test.mjs`
over `withExplicitSession`, `resolveHostSession` (with a supplied `env`) and
`hostInputOwner` in `ci-host-bridge.mjs` and `ci-observer-owner.mjs`. Keep one installed-`deliver` case in
`recipient` proving a named session's failure reaches that session's hook
and never the caller's. Remove the `session` file's real deliveries that
the direct tests cover.

Proof: the direct cases fail under a scratch disable of each rule, then
`npm run --silent lint -- --authored && scripts/test.sh` over `ci-host-bridge.test.mjs`,
`execution-increment-managed-delivery-session.test.mjs` (if retained) and
`execution-increment-managed-delivery-recipient.test.mjs`.

### 5. Remove overlap among transport stall cases

Type: Behavior
Status: done

Behavior: a stalled fetch, a push stalled before acceptance, a push accepted
with its answer lost, and a stalled post-push confirmation each stop with
the candidate preserved, and the retry publishes once. Each also holds under
resume, where resume runs its own transport path. A missing retained base
still refuses before Git transport.

Review `transport`, `transport-push` and `resume-transport`. Remove a case
only when a named surviving case reaches the same code path and assertion.
For example, the deliver command's JSON stop output can be asserted on the
stalled-fetch case it repeats. Keep "a slow but responsive transport
delivers as before". If a file shows no overlap, leave it unchanged.

Proof: `npm run --silent lint -- --authored && scripts/test.sh` over the
three files, with local elapsed time before and after.

### 6. Compare CI timings for the managed delivery family

Type: Behavior
Status: done

Behavior: comparable CI timings show the family's mean summed file time cut
by about a quarter from its 109.3 s baseline (key example 3). The comparison
names each removed case and the proof that now covers it.

Read `files[].durationMs` for the family, including
`ci-mailbox-match.test.mjs` and slice 4's new test, from at least three CI
runs of the final revision (reruns allowed). Record per-file means against
the baseline table.

Proof: the recorded table, citing the CI run IDs.

## Execution complete

Product advice: no change to priorities. The family's remaining CI time is
in the wait-bound transport stalls (about 26 s) and the per-host Claude and
Cursor ownership journeys (about 20 s). The sibling story
[Run Distribution tests in one fast CI job](../../seeds/SEED-464-optimize-distribution-test-feedback.md#merge-distribution-tests-into-one-ci-job)
is the next lever on CI wall time. Shorten the test transport bound only
with flake evidence under CI load.

## Proof map

| Promise | Slice |
| --- | --- |
| Example 1: ambiguous ownership proved directly, without Git or delivery | 1 |
| Example 2: Trunk Mode `deliver` still publishes, attaches and passes a delayed failure through a real worker (`execution-increment-managed-delivery.test.mjs`, untouched) | 2–5 keep it green |
| Scope: retained real journeys for ownership gaps, reconciled push, transport stalls and lost-push recovery | 2, 3, 5 |
| Scope: session and observer selection proved at their owning code | 1, 4 |
| Example 3: CI time cut by about a quarter, with removed cases and their covering proof | 2–5 (pairings), 6 |

## Current decisions

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  selection gains typed inputs (liveness, session sources). Test support
  gains only MakeMe builder steps, and fixtures there may only shrink.
- `reconciliation`, `reconciliation-stops`, `gaps`, `resume`,
  `resume-lifecycle`, `codex` and the base `managed-delivery` file
  (about 24 s together) stay as written. They are the real journeys the
  seed keeps, and their setup is the shared managed fixture.

## Slice 6 measurement

The developer accepted the measured reduction on 2026-12-05 and amended key
example 3 to it; halving was the original target. The final
revision `b89cd905e` measured a mean of 81.1 s against the 109.3 s baseline,
a 26% reduction. Without each side's outlier run (baseline 146.8 s, final
97.8 s), the comparable runs went from 90.6 s to 72.7 s, a 20% reduction.
Source: run [47434166287](https://github.com/terryyin/open-dough/actions/runs/47434166287)
attempts 1, 3 and 4 (`distribution-file-*.json`, all three shards). Attempt
2 also passed, but whole-run reruns hide earlier attempts' artifacts, so its
timings are unrecoverable.

| File | Baseline mean s | Attempts 1 / 3 / 4 s | Mean s |
| --- | --- | --- | --- |
| `transport` | 14.6 | 12.3 / 11.1 / 11.1 | 11.5 |
| `resume-owner` | 10.7 | 11.4 / 8.1 / 7.7 | 9.1 |
| `resume-owner-gaps` | 9.6 | 3.4 / 2.3 / 2.3 | 2.7 |
| `resume-transport` | 9.2 | 9.4 / 8.7 / 8.4 | 8.8 |
| `owner-gaps` | 7.5 | 7.1 / 4.4 / 4.6 | 5.4 |
| `transport-push` | 6.1 | 6.4 / 5.7 / 5.8 | 6.0 |
| `owner` | 5.9 | 6.4 / 4.8 / 4.6 | 5.3 |
| `codex-owner-gaps` | 5.4 | 1.6 / 1.2 / 1.2 | 1.3 |
| `recipient` | 4.2 | 2.1 / 1.5 / 1.4 | 1.7 |
| `reconciliation-stops` | 4.1 | 4.4 / 3.2 / 3.2 | 3.6 |
| `gaps` | 4.0 | 5.4 / 2.8 / 2.7 | 3.6 |
| (base) `managed-delivery` | 3.8 | 5.1 / 3.2 / 3.2 | 3.8 |
| `resume-codex` | 3.7 | 2.4 / 1.8 / 1.9 | 2.0 |
| `session` | 3.6 | 2.5 / 1.9 / 1.7 | 2.0 |
| `codex-owner` | 3.4 | 2.4 / 1.9 / 1.8 | 2.0 |
| `reconciliation` | 3.3 | 3.8 / 2.7 / 2.6 | 3.0 |
| `resume-lifecycle` | 3.2 | 3.5 / 2.5 / 2.7 | 2.9 |
| `codex` | 2.9 | 3.7 / 2.3 / 2.2 | 2.7 |
| `resume` | 2.8 | 3.4 / 2.4 / 2.2 | 2.7 |
| `resume-ownership` (deleted) | 1.4 | – | 0 |
| `ci-mailbox-match` (new) | – | 0.4 / 0.3 / 0.3 | 0.3 |
| `execution-increment-observation` (new) | – | 0.5 / 0.3 / 0.3 | 0.4 |
| `ci-host-bridge` (new) | – | 0.2 / 0.2 / 0.2 | 0.2 |
| Family total | 109.3 | 97.8 / 73.3 / 72.1 | 81.1 |

Each removed case and its covering proof are listed under Learnings.

Where the remaining time sits:

- The seven files kept as written take about 22 s.
- The transport stall files (`transport`, `transport-push`,
  `resume-transport`) take about 26 s. They are wait-bound: each stall case
  waits `boundMs = 2_000`.
- The per-host loops over Claude and Cursor in `owner`, `owner-gaps` and
  `resume-owner` take about 20 s.

## Learnings

- `scripts/test.sh` is mode 100644; focused proof runs it as
  `bash scripts/test.sh` (as `package.json` does).
- Slice 1: `ci-mailbox-match.test.mjs` (9 cases, about 0.5 s) builds
  mailboxes through `makeMe.aCiObserverMailbox`
  (`tests/support/ciObserverMailboxTestData.mjs`). Its worker records pid 0,
  so only the injected liveness reads a worker as alive. Every scratch
  disable of a classifier branch (claim filter, one live, ambiguous, ended,
  lost, unavailable, target match, liveness injection, each retained-stream
  kind) failed at least one case. `mailboxWorkerLoss` still reads real
  liveness; the pid-0 worker keeps that off real processes.
- Slice 2 removals and their cover:
  - `owner-gaps` "a coordinator owning two live observers … ambiguous":
    `ci-mailbox-match` "two live claimed observers are ambiguous" and
    `execution-increment-observation-gaps` (ambiguous reason names every
    directory). `establishObservation` now takes an optional `liveness` that
    it passes to `classifyOwnedObservation`; production callers are unchanged.
    `execution-increment-observation` "a coordinator owning two live
    observers … ambiguous gap …" proves the deliver-side mapping: state,
    ownership, `directories`, reason and `startReceipt: null`. A scratch
    disable of the branch failed it.
  - `codex-owner` "retained stream stays usable from another worktree …":
    `ci-mailbox-match` retained `foreign`/`live`. The new
    `execution-increment-observation.test.mjs` covers the foreign gap.
    `owner-gaps` "explicit session JSON selects the observer its owner claimed
    from another worktree" covers cross-worktree mailbox matching through the
    shared `readMailbox` and `observerOwner`. If slice 4 removes that case,
    keep one cross-worktree reuse.
  - `codex-owner-gaps` "retained directory is not its coordinator's live
    stream" (foreign, wrong-target, unclaimed, detached, missing) and "after
    its coordinator's stream ended … rearming": `ci-mailbox-match` retained
    kinds, plus the new direct
    `execution-increment-observation.test.mjs`. That test asserts each kind's
    gap state, ownership, reason, recovery input (`--observer-directory`, the
    stream arming command, `ci-notify-codex.md`) and directory over
    `retainedStreamObservation`, including `ended (stopped)`. Scratch
    disables of the directory field and the detached reason failed it. Reuse
    after rearming: `codex` "before any stream is armed … next delivery …
    reuses it". Codex deliver never claims or starts observers: claims come
    only from `ci-host-hook` and stream arming.
- Kept: `owner` per-host sibling journey, `owner-gaps` per-host
  foreign/unclaimed gap journey and the explicit-session case (slice 4),
  `codex-owner` sibling-stream journey, and `codex-owner-gaps` missing-inputs
  gap (the Codex route's gap journey, with CLI wording). The fixtures had no
  newly unused exports. Folding would remove no setup.
- Slice 3 removals and their cover:
  - `resume-owner-gaps` per-host "observer ended …" and "lost its worker …"
    and the Cursor "two live observers … registers on neither":
    `ci-mailbox-match` "two live claimed observers are ambiguous", "a claimed
    observer that ended reports its terminal" and "… worker was lost reports
    the loss"; `execution-increment-observation-gaps` (each kind's resume
    reason and step). `recoverObservationForResume` now takes an optional
    `liveness` for `classifyOwnedObservation`; production callers are
    unchanged. `execution-increment-observation` "a resume whose coordinator
    owns two live or one ended observer …" proves the resume mapping:
    ambiguous `directories`, ended `directory` with the no-replacement step,
    and recovery of the one live observer. Scratch disables of the liveness
    pass-through, `directory` and `directories` each failed it. Lost maps
    through the same `directory` field.
  - `resume-ownership` (file removed) "another target branch is never
    adopted …": `ci-mailbox-match` "an owner's observer of another target
    never matches".
  - `resume-codex` gap rows foreign, unclaimed and ended:
    `ci-mailbox-match` retained kinds and `execution-increment-observation`
    retained-stream gaps; Codex resume returns `retainedStreamObservation`
    unchanged with `command: "resume"`, whose wording the kept unidentified
    row asserts.
- Kept for resume: `resume-owner` per-host recovery beside a sibling, the
  replaced-coordinator journey, and the per-host identity gap (Claude/Cursor
  route; slice 4 owns its session cases); `resume-owner-gaps` verified
  older-claim recovery from the other worktree (the cross-worktree reuse);
  `resume-codex` retained-stream recovery and the missing-inputs gap (Codex
  route). Local: the four files took 15.9 s at load 2.3; the three remaining
  took 9.8 s at load 3.0. No fixture export became unused.
- Slice 4: `ci-host-bridge.test.mjs` (5 cases, about 0.2 s) selects through
  `withExplicitSession` then `resolveHostSession` with a supplied `env`, and
  compares `hostSessionOwner` with `hostInputOwner`. Scratch disables of
  explicit preference, the malformed-JSON throw, the per-host variable,
  `agent_id` in the hook input, the owner's child, and the explicit receipt
  wording each failed a case. Removals and their cover:
  - `session` "explicit session JSON, including its owner metadata, wins
    over a different ambient Claude session": `ci-host-bridge` "explicit
    session JSON … wins …"; hook isolation by session and agent:
    `ci-host-hook` "another task or worker cannot consume the coordinator's
    notification"; real explicit-with-agent delivery: `owner-gaps` explicit
    session case.
  - `session` "malformed explicit session JSON is refused …":
    `ci-host-bridge` "malformed explicit session JSON is refused …".
  - `session` "Cursor and Codex delivery never adopt the ambient Claude
    session": `ci-host-bridge` "Cursor and Codex never adopt …"; the
    unidentified wording stays in `owner-gaps` and `resume-owner`.
  - `recipient` "a Claude Code caller that names an agent_id …":
    `ci-host-bridge` owner and receipt cases (agent owner differs from the
    session's; ambient receipt names the session alone), `ci-host-hook`
    agent isolation, and `owner-gaps` real reuse by an agent-owned claim.
  - `resume-owner` malformed `--session-json` variant: `ci-host-bridge`
    malformed case (`withExplicitSession` is the one reading for `deliver`,
    `resume` and `finish`).
- Kept: `recipient` named-session journey (failure reaches the named
  session's hook, never the caller's); `session` Cursor own-Shell journey in
  its real generation, with and without the receipt (hook generation
  binding, which no direct test reaches); `owner-gaps` explicit-session case
  as the deliver-side cross-worktree reuse; `resume-owner` unidentified and
  other-coordinator identity gaps per route. No fixture export became
  unused. Local: session 2.7 → 1.7 s, recipient 2.5 → 1.5 s at load 3–3.8;
  `resume-owner` unchanged within load noise (6.6 → 7.8 s, control `owner`
  3.4 → 3.8 s).
- Slice 5: `transport` "the deliver command prints a stalled fetch's stop as
  JSON and exits 1" merged into the stalled-fetch case, which now runs the
  installed `deliver` CLI for both the stop (exit 1, JSON stop) and the retry
  (exit 0); same `fetch` stall, stop fields and retry. Kept as distinct: the
  fetch stalled after a rejected push (`fetch-after-rejection`, then
  reconciliation), the slow responsive transport, the post-push confirmation
  stall; `transport-push` (stall before vs after acceptance) and
  `resume-transport` (missing base, resume fetch, resume push) unchanged. No
  fixture export became unused. Local: `transport` 13.7 → 11.4 s at load
  3.7–4.2; others unchanged (push 5.8 → 5.9, resume 8.2 → 8.4, control
  `owner` 3.4 → 3.5 s).

## Concern evidence

Refinement not needed: six slices within the limit, each with one rule or
file group in focus and its own proof loop. Slice 5 may find no
overlap, which leaves files unchanged without widening the slice. This review
found no remaining slice-specific concern.
