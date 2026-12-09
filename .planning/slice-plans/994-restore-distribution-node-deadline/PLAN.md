# Restore the Distribution Node Tests deadline margin

**Identity:** SEED-472#ad-hoc-work

**Source:** [Restore the Distribution Node Tests deadline margin](../../seeds/SEED-472-ad-hoc-work.md#ad-hoc-work)

## Plan review: the 120 s target is not reachable by this redesign

The family analysis below finds about 51 s (range 40–70 s) of normalized
summed saving on the slow-runner baseline that module-level proof can remove
without losing protection. With the 4–5 s that `9f655ca86` already delivered,
that is about 55 s, less than half of the 120 s target: about 14 s of step wall
time, or a 4–5% margin instead of 10%. The remaining heavy journeys (Trunk
finish, story closure, Codex streams, startup, delivery reconciliation) each
prove a distinct real Git or observer interaction. A further 60 s would need a
larger testability redesign of `finish` (an in-process typed handler with real
Git but no installed CLI or observer process), which is a separate story.
This plan executes the reachable work as independently valuable slices and
stops for the developer at the checkpoint (see Current decisions).

Slice-plan refinement was not needed: each slice owns one family's
responsibility, the seven slices stay under the eight-slice limit, and each
fits 15 active minutes because its timing runs and stress loops run on the
slice clock. Remaining slice-specific notes, each bounded inside its slice and
not blocking: slice 4's saving depends on which source paths the comparison
reads (its step 1 settles it, with a 3.6 s local floor); slice 5 keeps its
change only behind its stress gate; slice 3 keeps the owner-notification
journey if the notification needs the worker.

## Goal and scope

Lower the Node group's summed file time by moving heavy real-Git and
CI-observer journey variants to module-level proof, keeping one real journey per
service interaction and every behavior's protection. No CI layout change, no
deadline change, no retries.

Excluded: the Shell group; CI job layout; the CI proof summary contract gap;
`format-changed-files.test.mjs` and the pre-commit hook tests, whose time is the
real `npm`/ESLint/Prettier/`tsc` run they prove (a file-selection seam in
`scripts/lint.mjs` would save about 4 s; recorded as a remaining candidate);
`trunk-closure-owner.test.mjs`, whose Cursor case is the only finish journey
that publishes while a sibling observer stays live and whose host loop also
varies the arming checkout.

Gates, for every slice:

- Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  as written to every failing or flaky test, including in delegation briefs and
  repair handoffs.
- Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) before
  changing a Node test; move proof to the
  [test boundary](../../../.claude/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary)
  that one module can own.
- Every focused proof command starts with `npm run --silent lint -- --authored &&`
  (AGENTS.md). Run `npm run --silent format` before each commit.
- Local gate: the slice's focused command, plus every consumer of a changed
  shared fixture found with `grep -rl`, run as
  `caffeinate -s -i env PATH=/opt/homebrew/bin:$PATH bash scripts/test.sh <files>`.
  A plan's local-gate line runs long macOS checks from a fully awake machine on
  AC power under `caffeinate -s -i`. No full local suite: hosted CI runs the
  Node group on every published slice.

## Evidence

- **Job and selection.** `.github/workflows/ci.yml` job `distribution-node`
  ("Distribution Node Tests"), `OPEN_DOUGH_TEST_GROUP=distribution-node npm run test`,
  one part, about four workers; `.planning/open-dough.json` group
  `distribution-node` includes `tests/*/*.test.mjs`, `tests/skills/*/*.test.mjs`,
  `evaluation/tests/**/*.test.mjs` and the page-object browser proofs. Test
  deadline: job start + 320 s (`&distribution-deadlines`).
- **Attempts.** Failed: run 47830042938 (`b481e2d2d`), 47834787973
  (`9f655ca86`). Passed: 47827680971 (`e89f498e3`, test step 311 s, about 1 s
  under the cutoff); 47838487995 (`94f5fae1c`, test step 283 s, summed
  1,119.8 s).
- **Baseline.** Slow runner `e89f498e3`: summed 1,226.0 s over 588 files
  (`/Users/terryyin/.claude/jobs/bb370e93/tmp/art3/distribution-node-file-1.json`).
  Fast runner `4dc992ccd`: 861.0 s (`…/art2/`). On files both finished,
  `b481e2d2d` ran 7.8% slower than `e89f498e3`; `94f5fae1c` ran at 0.91 of
  `e89f498e3` on common files.
- **Gap.** `.claude/skills/dough-test-optimization/scripts/ci-proof-leads.mjs`
  ranks nothing: the summary fails its contract
  (`entries[3].evidence[0].files[0].path is not a relative path inside distribution-shell`).
  The per-file artifacts substitute; the case artifact is untimed.
- **Earlier experiments** (in
  `/Users/terryyin/git/open-dough/.git/worktrees/start-a-plan-s-execution-in-the-mode-its-plan-de/open-dough/evidence/`):
  `opt1-report.md` (excluded-revision journeys push directly; delivered in
  `9f655ca86`, about 17% of that file); `opt2-report.md` (managed-fixture
  template clone rejected, about 1 s local); `diagnosis-distribution-node-deadline.md`
  and `repair-report.md` (cause: the group sits at its deadline on trunk).
- **Local per-case timing** (2026-12-07, `0efbf6959`, Node 24.21.0, load 4–6,
  `node --test --test-concurrency=1 --test-reporter=tap` through
  `scripts/test-environment.bash`), quoted per slice below.

## Measure and saving worth keeping

- Unit: CI summed `files[].durationMs` from the published revision's
  `ci-proof-fragments-distribution-node-1-attempt-1` artifact
  (`gh run download <run> -n ci-proof-fragments-distribution-node-1-attempt-1`).
- Normalization: runner factor `r` = summed time of files unchanged since
  `e89f498e3` (no diff in the file or its imported fixtures) on the new run,
  divided by the same files on the baseline. Normalized saving of the touched
  files = `r × baseline − new`. Never compare raw sums across runs.
- Target: 120 s normalized (about 10% of 1,226 s). Smallest saving worth keeping
  per slice: a same-session local family drop with every after-run below every
  before-run (three interleaved runs each); the CI figure is recorded, not
  gated, because single-file CI variation (for example 28.7 s against 19.8 s on
  `ci-excluded-revision`) exceeds most slice savings.

## Family analysis

Slow-runner CI sums (`e89f498e3`) and local per-case costs:

| Family | CI s (cases) | Real interaction kept | Module-level owner | Movable |
| --- | --- | --- | --- | --- |
| `execution-increment-managed-delivery*` | 110.4 (58) | one journey per ownership behavior | `ci-host-bridge.test.mjs` (owner agreement per host) | Cursor or Claude copy of each host-looped journey: about 13 s |
| Trunk closure (`dough-story-wrap-up`) | 132.4 (103) | finish publish, held failure, replacement observer | `trunk-closure-completion-gate.test.mjs`, excluded-revision observer cases | five inherited-completion variants: about 7 s |
| `ci-excluded-revision` | 28.7 (31), 21.7 after `9f655ca86` | one observer journey, one completion journey, observer replacement | polled history (`createPolledHistory`) | four journey variants (about 7 s), three completion variants, 51-commit history built commit by commit (about 3 s) |
| `native-admission-reuse` | 20.4 (10) | one installed CLI comparison | the comparison module in `Distribution/evaluation/src/native-admission-reuse.mjs` | per-case CLI spawn (0.5 s) and full source-layer copy (1.1 s per case, 5 s first) |
| Managed-delivery transport | 32.0 (9) | each stage's stall | — | full 2 s bound waited by seven stall cases |
| `ci-mailbox-complete` | 10.9 (22) | real worker exit cases | `ci-mailbox-complete-retain-cases.mjs` runs `completeRevision` in process | unresolved-receipt subtests started on real observers |
| `format-changed-files`, pre-commit hooks | 39.2 (23) | the tool runs themselves | none | excluded (see scope) |

Hypotheses:

1. Host loops repeat one real journey whose only host-specific step, owner
   derivation, is already proven per host at module level.
2. Finish variants re-prove which source attempt decides an excluded closure,
   which the observer's cases and the completion gate already own.
3. Observer and completion variants need successive polls over provider facts,
   not a detached observer process and four publishes.
4. Native comparison cost is fixture copying and process spawn, not the
   comparison.
5. Stall cases spend most of their time in a test-chosen 2 s bound.

## Decisive premises

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| The Cursor delivery owner and its hook claim agree at module level. | 2026-12-07, scratch copy of `Distribution/src` and `ci-host-bridge.test.mjs` at `0efbf6959` under `/Users/terryyin/.claude/jobs/plan472/fault1`; changed `hookInput`'s `conversation_id` to `session.session_id` in `ci-host-bridge.mjs:100`; ran `node --test --test-reporter=tap` on the test. | Case 4 ("a delivery naming another session …") failed; cases 1–3 and 5 passed; the workspace stayed clean. Slice 1's survivor is settled. |
| Each other removed variant has a survivor that fails under a fault in its rule. | Read on 2026-12-07 at `0efbf6959`: the survivors named per slice exist. | Presence only. Each slice's step 2 settles each candidate before removal; a green survivor keeps the candidate, so no slice's approach or size depends on one candidate. |
| Polled history expresses successive polls with changed provider facts. | Read `ci-excluded-revision-range-cases.mjs:167` ("a failed discovery withdraws … until a poll observes the source again"), which polls twice over one history. | Settled for verdict changes. Whether a failure notification to an unregistered owner is observable without the worker is open; slice 3 keeps that case as a journey if not. |
| Native comparison cost split. | 2026-12-07, `0efbf6959`, load 5: scratch script calling the fixture's `setup` and `compare` four times. | Setup 6.1 s first, then 1.07–1.11 s; `compare` 0.50–0.56 s. Which source paths `candidateIdentity` reads is open; slice 4 step 1 settles it, and without it the slice keeps the in-process comparison only (about 3.6 s local). |
| A 1 s stall bound stays stable under load. | Not observed. | Open, bounded by slice 5's stress gate; a failing gate undoes the change and records the candidate. |

## Method for every slice

1. Before any edit, time the slice's family three times, interleaved later with
   the after-runs: `uptime; caffeinate -s -i env PATH=/opt/homebrew/bin:$PATH OPEN_DOUGH_TEST_TIMES=<tmp>/times.txt bash scripts/test.sh <files>`,
   recording wall time, case count and load. For per-case cost use
   `PATH=/opt/homebrew/bin:$PATH bash -c 'source scripts/test-environment.bash && node --test --test-concurrency=1 --test-reporter=tap <file>'`
   and sum `duration_ms` with a throwaway script outside the checkout.
2. For each candidate, apply one scratch fault to the production rule it names.
   Run the candidate and its survivor. Remove the candidate only when the
   survivor fails; otherwise keep it and record the survivor that stayed green.
   Revert and confirm `git status` shows only intended test edits.
3. Write any replacement module-level case before removing the journey.
   Delete fixtures and case exports left without callers. Update each file's
   header comment to name where the moved rules are proven.
4. Time again as in step 1. Keep the change only if every after-run is below
   every before-run; otherwise undo it and record the result.
5. After publication, compute the slice's normalized CI saving from that
   revision's per-file artifact and record it under Learnings with the local
   figures and the removal list (candidate, survivor, fault, result).

Paths are under `Distribution/tests/skills/dough-execute-plan/` unless named
otherwise; `md-` means `execution-increment-managed-delivery-`.

## Ordered slices

### 1. One real ownership journey per behavior across host routes

Type: Structure
Status: done

Expected saving: about 13 s CI (`md-resume-owner` 14.4 → about 7.2,
`md-owner` 7.2 → 3.6, `md-owner-gaps` 7.2 → about 4.6); local about 7 s
(Cursor cases 1.01 + 1.40 + 1.10 s in `md-resume-owner`, 1.20 s in
`md-owner-gaps`, about 2.5 s in `md-owner`).

Smallest change: drop the `for (const host of Object.keys(hosts))` dimension in
`md-owner.test.mjs`, `md-owner-gaps.test.mjs` and `md-resume-owner.test.mjs`,
keeping Claude in `md-owner` and `md-resume-owner` and Cursor in
`md-owner-gaps`, so both installed hook routes keep a real delivery journey.

Surviving proof: `ci-host-bridge.test.mjs` case "a delivery naming another
session or an agent_id acts for that owner …" (Cursor owner agreement, fault
settled above); "Cursor and Codex never adopt the ambient Claude session";
`ci-host-hook*.test.mjs` per-host hook claims over real observers. Fault per
removed host copy: break that host's branch in `hostInputOwner`
(`ci-observer-owner.mjs:20`).

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh` over the
three `md-*owner*` files, `ci-host-bridge.test.mjs` and `ci-host-hook*.test.mjs`.

### 2. Excluded-closure attempt rules owned by the observer and completion gate

Type: Structure
Status: done

Expected saving: about 7 s CI of 20.4; local 5.3 s (0.98, 0.99, 1.03, 1.23,
1.09 s).

Smallest change: remove from
`../dough-story-wrap-up/trunk-closure-inherited-completion.test.mjs` the three
"keeps the closure unresolved" variants, "an exact failed closure attempt wins
over its green parent", and "a failed current parent completes the closure as
that source's failure". Keep both green retire variants, the replacement
observer repeat, the two-commit exclusion edges and the unread owned failure.

Surviving proof: `ci-excluded-revision-range-cases.mjs` ("a commit mixing
product code with an ignored path …"); `-completion-cases.mjs` ("a running
source hands completion of D off as pending …", "a failed source this execution
registered completes D as that owned failure …"); `-journey-cases.mjs` ("a
rerun of the green source replaces …", "a late exact failure … wins …");
`../dough-story-wrap-up/trunk-closure-completion-gate.test.mjs` (CLI failed
receipt keeps worktree and branch; unit table for no-verdict and pending
receipts).

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-story-wrap-up/trunk-closure-inherited-completion.test.mjs Distribution/tests/skills/dough-story-wrap-up/trunk-closure-completion-gate.test.mjs Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs`.

### 3. Excluded-revision verdict changes proven over polled history

Type: Structure
Status: done

Expected saving: about 7 s CI; local about 6 s (journey cases 1.48, 1.92,
1.66, 1.78 s against about 0.2 s each when polled).

Smallest change: add polled-history cases in
`ci-excluded-revision-range-cases.mjs` or a new `-poll-cases.mjs` for: a
running source followed to its failure, a rerun replacing the inherited result,
a late exact failure winning, and a later validated descendant. Each polls the
same `createPolledHistory` twice with changed provider facts. Then remove the
matching `ci-excluded-revision-journey-cases.mjs` cases. Keep "three excluded
pushes after green A answer for D from A's run" as the real observer journey,
and keep "a running source is followed to its failure without notifying its
unregistered owner" as a journey when the notification needs the worker.
This slice also becomes the survivor chain for slice 2's removed cases.

Surviving proof: the new polled cases, each first failing under a fault in
`ci-excluded-revision.mjs` or `ci-mailbox-effective-coverage.mjs`.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs Distribution/tests/skills/dough-story-wrap-up/trunk-closure-inherited-completion.test.mjs`.

### 4. Native admission comparisons without repeated copies and spawns

Type: Structure
Status: done

Expected saving: 4–14 s CI of 20.4 (mid 7); local 3.6 s from in-process
comparison, up to about 11 s with a narrower layer.

Smallest change: step 1 traces which source paths `candidateIdentity` and the
comparison read for `publication/admission-investigation`. If they are a small
subset, `native-admission-reuse-test-fixtures.mjs` builds its immutable layer
from that subset. The gap cases then call the comparison module in process.
`native-admission-reuse.test.mjs` keeps one installed-CLI case ("complete
same-host evidence …").

Surviving proof: the CLI case for the wire; each gap case's assertions
unchanged against the in-process result.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/evaluation/tests/native-harness/native-admission-reuse.test.mjs` plus every consumer of a changed fixture.

### 5. Shorter stall bound for managed-delivery transport stops

Type: Structure
Status: done

Expected saving: about 9 s CI of 32.0; local about 7 s (seven stall cases × 1 s).

Smallest change: lower `boundMs` in `md-transport-test-fixtures.mjs` from
2,000 to 1,000 ms. Each stall case keeps its stage, its stop and its retry; no
case is removed. This shortens a test-chosen wait rather than moving proof, and
it is the route the `managed-delivery-transport-stall-bound` candidate names.

Gate: before keeping, 10 consecutive passes of `md-transport.test.mjs`,
`md-transport-push.test.mjs` and `md-resume-transport.test.mjs` while
`OPEN_DOUGH_TEST_GROUP=distribution-node npm run test` runs beside them, with
load recorded. Any `transport-timeout` on a responsive call undoes the change
and updates the candidate with the evidence.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh` over the
three transport files and `publication-transport-bound.test.mjs`.

### 6. The over-bound interval history built in one step

Type: Structure
Status: done

Expected saving: about 3 s CI; local about 2.5 s of 2.86 s.

Smallest change: give `createPolledHistory` a domain-named step that commits a
chain of planning-only edges with Git plumbing in one process, and use it in
"an interval one edge longer than the bound …"
(`ci-excluded-revision-interval-cases.mjs:60`). The observer still reads 51
real edges.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs`.

### 7. Completion receipts for variants proven in process

Type: Structure
Status: done

Expected saving: about 4.5 s CI; local about 4 s (1.01, 1.01, 1.05 s
completion cases; two unresolved subtests at about 1 s).

Smallest change: run `completeRevision` in process over polled history for
"one failed read of A's run delays completion …", "a failed source this
execution registered …" and "a failed source another writer owns …"
(`ci-excluded-revision-completion-cases.mjs`), as
`ci-mailbox-complete-retain-cases.mjs` does. Do the same for the
`evidence_unreadable` and `observation_unavailable` subtests in
`ci-mailbox-complete-unresolved-cases.mjs`. Keep "completing D behind three
excluded pushes …", the pending handoff with a replacement observer and the
ended observer's failure as journeys.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs Distribution/tests/skills/dough-execute-plan/ci-mailbox-complete.test.mjs`.

## Proof map

| Promise | Owner | Observation |
| --- | --- | --- |
| Every behavior keeps its protection | each slice's step 2 | removal list: survivor failed under the named fault |
| Family local time falls | each slice's steps 1 and 4 | every after-run below every before-run |
| Normalized CI saving recorded | each slice's step 5 | per-file artifact of the published revision |
| Job ends inside its deadline on main | last executed slice | test step time of that slice's main run |

## Current decisions

- Execute in Trunk Mode (`--trunk`); each slice publishes to main.
- Strategy (Terry, 2026-12-07): module-level proof of journey variants; no CI
  layout change, no deadline raise.
- Order is expected saving per effort. Slice 5 shortens a wait instead of
  moving proof; it keeps every case and stays behind its stress gate.
- Checkpoint rule: after each kept slice, re-rank the remaining slices from
  that revision's CI per-file artifact (normalized as above) and compare the
  remaining gap to 120 s with the remaining slices' estimates. At planning, the
  slices total about 51 s, so the checkpoint is already decisive: the plan
  continues as retained independently valuable work, each slice kept only on
  its own measured gain. After the last slice, or when a slice shows its
  family's estimate was wrong by more than half, record the measurement, the
  remaining gap, the invalidated assumption and the consequence here, and stop
  for the developer to choose: accept the margin, open a `finish`
  testability-redesign story for the trunk-closure journeys (about 60 s), or
  change the CI layout or deadline.

## Learnings

- Execution resumed 2026-12-09 by a new coordinator session under the same
  claim (Terry: accept the reduced margin for now, decide on the `finish`
  testability story at the final checkpoint, keep slice 5 behind its stress
  gate).
- Slice 1 (local, 2026-12-09, `e8f3350d2`, load 13–25): family wall 10.60 /
  10.53 / 9.62 s before against 6.33 / 6.08 / 5.40 s after; summed per-file
  20.9 / 20.1 / 18.9 s against 14.9 / 12.8 / 11.2 s. Removals: Cursor copies
  of `md-owner` and the three `md-resume-owner` cases (fault: Cursor branch of
  `hostInputOwner` reads `session_id`; ci-host-bridge case 4 and the
  ci-host-hook Cursor redelivery case failed); Claude copy of `md-owner-gaps`
  (fault: Claude branch reads `conversation_id`; ci-host-bridge case 4 and the
  ci-host-hook Claude redelivery case failed). Cursor's "--session-json with
  its conversation_id" guidance was proven only by a removed Cursor copy; the
  kept Cursor `md-owner-gaps` journey now asserts it and fails under a fault
  in that text. CI normalized saving (run 48190046386, `054b77d6e`, runner
  factor 0.647 over 565 unchanged files): 8.7 s (28.8 s baseline against
  9.9 s).
- Slice 2 (local, 2026-12-09, `054b77d6e`, load 15–25): inherited-completion
  file 19.6 / 21.3 / 25.0 / 22.4 s before against 12.7 / 15.6 / 17.8 / 14.2 s
  after. Removed, each with its survivor failing under the fault (faults in
  `Distribution/src`): "a closure changing a path the push trigger runs for"
  (drop `paths.every(isPathIgnored)` in `ci-published-exclusion.mjs`; range
  case "a commit mixing product code …" failed); "a pending current parent"
  (pending reported as success in `ci-excluded-revision.mjs`; "a running
  source hands completion of D off as pending …" failed); "an exact failed
  closure attempt wins over its green parent" (drop the `undiscovered` guard;
  "a late exact failure … wins …" failed); "a failed current parent completes
  the closure as that source's failure" (inherited `registered: false` in
  `ci-mailbox-await.mjs`; "a failed source this execution registered …"
  failed). Kept "a stale parent success replaced by a running attempt": under
  `{...current, ...run}` its named survivor stayed green. A module-level case
  asserting that the current attempt, not the listed run, decides would let
  it go later. Correction from slice 3: dropping only the `undiscovered` guard
  fails nothing, because `provenInterval`'s `if (!proven.length) return;`
  also enforces exact authority; with both dropped, the polled "late exact
  failure" case fails and is now the survivor for that removal. CI run
  48192392786 at `985096b46` hit the 320 s test deadline (this story's subject)
  and failed one dashboard-frontend case. Repair: a date time bomb, not a
  flake. `intent-summary-comparison-fixture.ts` completed Story A at the fixed
  2026-11-09 check time, which left Recently done's 30-day wall-clock window on
  2026-12-09; it now completes at `minutesAgo(5)` (reproduced at `a6bf36eb4`
  before the fix; 11 importing specs and 5 repeats green after). Other
  frontend specs use fixed `completedAt`/`markedDoneAt` dates that leave the
  window from 2026-12-16 (recently-done session attribution, published
  counterpart, card membership), 2026-12-17 (follow-up pages and
  selected-taken-follow-up), 2026-12-30 (selected-taken-terminal) and
  2027-01-02 (selected-ongoing-terminal).
- Slice 4 (local, 2026-12-09, `5cacc4a2a`): not kept. The premise that the
  comparison reads a small static subset is false: `candidateIdentity` hashes
  the admission helper set plus an import closure traced at runtime from
  `execution-start.mjs` plus supervision inputs. In-process comparison passed
  its proof with every gap assertion unchanged, but the gate failed (before
  18.6 / 17.1 / 16.9 s, after 17.2 / 16.9 / 16.5 s): nearly all of each 0.5 s
  `compare` is identity hashing, Git reads and the assessor inside
  `compareAdmission`, and in-process calls save only about 0.1 s of node
  startup per call. The estimate (4–14 s) was wrong by more than half; per the
  checkpoint rule, the invalidated assumption is recorded here and execution
  continued under Terry's 2026-12-09 decision to accept the reduced margin. A
  real saving needs a cheaper or shared candidate identity, a production seam
  outside this story.
- Slice 5 (local, 2026-12-09, `7ab5f477b`, load 2–3): `boundMs` 2,000 → 1,000
  ms. The three transport files summed 25.7 / 25.8 / 25.6 s before against
  16.8 / 16.5 / 16.7 s after. Stress gate: 10 of 10 consecutive passes beside
  a full `distribution-node` group run (load 7–10, group exit 0); no
  responsive call hit `transport-timeout`. The group only raised load to
  about 10, so heavier CI load remains the real test of the 1 s window. The
  `managed-delivery-transport-stall-bound` and
  `managed-delivery-per-host-ownership-journeys` (slice 1) candidates are
  deleted as delivered.
- CI after slices 1–3 (run 48194798686, `5cacc4a2a`, runner factor 0.653
  over 563 unchanged files, test step 202 s): the six touched files 79.5 s
  baseline against 29.6 s, 22.3 s normalized. Inherited-completion (slice 2)
  4.2 s; `ci-excluded-revision` (slice 3, plus the earlier `9f655ca86`) 8.5 s.
- Slice 6 (local, 2026-12-09, `b68bd6e14`, load 6–13): the interval case
  1392 / 1479 / 1512 ms before against 571 / 649 / 666 ms after.
  `planningEdges(count)` writes the chain with one `git fast-import`; a
  scratch comparison against commit-by-commit history matched parents,
  changed paths, trees and subjects for all 52 commits. The case fails with
  `edgeBound` raised to 51. Imported edges share one committer timestamp and
  update only the index and ref, which the observer does not read.
- Slice 7 (local, 2026-12-09, `eeb6853ba`): `ci-excluded-revision` 12.6 /
  11.0 / 11.8 s before against 9.2 / 9.3 / 9.4 s after; `ci-mailbox-complete`
  7.6 / 7.5 / 7.3 s against 6.6 / 6.7 / 6.8 s. Polled history is now a real
  mailbox with an in-process `complete(sha)`. Moved to it, each failing under
  its fault: the registered and other-writer failed sources (inherited
  `registered` flipped either way in `ci-mailbox-await.mjs`) and the delayed
  failed read (`currentAttempt`'s catch returns a failure instead of
  `InheritedSourceReadFailed`). The `evidence_unreadable` and
  `observation_unavailable` subtests run over a mailbox with no worker (fault:
  keep the observer for any unresolved reason). Without a worker the success
  receipt's shutdown is unconfirmed, so a confirmed stop on inherited success
  stays proven by the kept "three excluded pushes" journey; the unread
  `CI_FAILURE` rule stays in `ci-mailbox-complete-retain-cases.mjs`. The
  narrowed candidate is renamed `claim-agent-push-race-journeys`.
- Slice 3 (local, 2026-12-09, `985096b46`): `ci-excluded-revision` file 16.8 /
  17.4 / 16.5 / 16.3 / 16.0 / 16.9 s before (load 13–20) against 13.1 / 13.1 /
  13.9 / 13.3 s after (load 9–15), about 3.3 s rather than 6 s. New
  `ci-excluded-revision-poll-cases.mjs` (running source to failure, rerun
  replaces the inherited result, late exact failure wins, later validated
  descendant), each failing under a fault: pending as success; outcome from
  the listed run instead of the current attempt (only the polled rerun case
  failed; the journey copy stayed green); both exact-authority guards
  dropped; integrated-success branch disabled in
  `ci-mailbox-effective-coverage.mjs`. Removed the matching three journeys;
  kept "three excluded pushes …" and the unregistered-owner journey (its
  no-notification check needs the worker). `createPolledHistory` and
  `currentFacts` moved to `ci-excluded-revision-polled-history-fixtures.mjs`
  (fixtures file 258 → 194 lines).

## Execution complete

Product advice: keep the delivered savings and accept the reduced margin for
now. Locally the kept slices cut the touched families by about 30 s; CI after
slices 1–3 measured 22.3 s normalized, short of the 120 s target. Further
margin needs either a cheaper shared candidate identity for native admission
comparisons or the `finish` testability redesign for trunk-closure journeys
(about 60 s), both outside this story. Before 2026-12-16, move dashboard
frontend fixtures with fixed `completedAt`/`markedDoneAt` dates inside
Recently done's 30-day window to clock-relative dates (or confirm they do not
depend on it): recently-done session attribution, published counterpart and
card membership (window ends 2026-12-16), follow-up pages and
selected-taken-follow-up (2026-12-17), selected-taken-terminal (2026-12-30)
and selected-ongoing-terminal (2027-01-02). Process review is deferred into
wrap-up behind its Intent Coverage check.
