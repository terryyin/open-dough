# Speed up the slowest Distribution tests

**Identity:** SEED-475#ad-hoc-work

**Source:** [Speed up the slowest Distribution tests](../../seeds/SEED-475-ad-hoc-work.md#ad-hoc-work)

## Goal and scope

Developers running the Distribution tests wait less for the same protection.
This is a `dough-test-optimization` pass over both Distribution CI groups,
aimed at the slowest 30% of tests by case count, the costs already recorded
in `.planning/TEST-OPTIMIZATION-CANDIDATES.md`, redundant coverage, and code
that protects nothing.

Preserved promises: every removed or narrowed test keeps a named survivor
that fails under a deliberate fault in its rule; each production change
answers the same question with fewer processes and changes no answer; the
runner's hermetic environment, default timeouts and job layout stay.

Excluded: the CI job layout and deadlines, the local default of four runner
jobs, retries, paid native host runs, the dashboard and end-to-end suites,
and in-process entry points for the installed CLIs (see Current decisions).

Failures and flakes in any slice follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Evidence

- **Attempt and selection.** CI run 48200231077 attempt 1 (success) at
  `f60e61c8a`, three record-only commits before the plan's base `4539a40ab`.
  `.github/workflows/ci.yml` jobs `distribution-shell` (91 files, 507.5 s
  summed) and `distribution-node` (590 files, 786.3 s summed, 2,661 cases).
  Read with `node Distribution/src/skills/dough-test-optimization/scripts/ci-proof-leads.mjs --scope Distribution`.
- **Gaps.** CI times Node files, not cases, so cases cannot be ranked from
  CI. The installed lead reader under `.claude/skills/` rejects this summary
  (`entries[3].evidence[0].files[0].path is not a relative path inside distribution-shell`);
  the source reader reads it.
- **Local per-case profile** (requested ranking by case; 2026-12-09,
  `4539a40ab`, Node 24.21.0, four runner jobs, load 5–11, wall 690.7 s,
  user 1,239.7 s, sys 1,006.9 s). 2,752 tests (2,661 Node cases and 91 shell
  checks) total 2,590.7 s. The slowest 30% are 826 tests of 588 ms or more
  and hold 2,375.7 s (92%); the slowest 1% (28) hold 753 s; the median is
  138 ms.
- **Cause profile** (same revision, Node group, load 17–39, compare shares
  only). Test processes spend 87% of wall time with a child process alive
  (2,885 s of 3,324 s traced). 12,311 `git` processes were traced by caller:
  `gitCommonDir` in `ci-mailbox-location.mjs` 3,241 (26.3%; 177.7 s of child
  time), `gitPath` in `product-backlog-git-repository.mjs` 1,472 (12.0%;
  79.3 s), `commitDeclaredRevision` 929 (7.5%), `storePath` in
  `git-path-json-store.mjs` 504, `createBareFixtureRemote` 272,
  `recordPath` in `slice-clock-record.mjs` 169. Repository templates: 440
  builds in 281 processes for 242 distinct descriptions, 290.8 s; 44
  descriptions are built 242 times, 123.6 s of that repeatable; 932 copies
  take 71.6 s.
- **Shell profile** (bash xtrace and process counts). The three one-shot
  checks take 147.7 s; `git-publication-native-one-shot-workspaces.sh` alone
  starts 1,170 `git` and 278 `node` processes and observes its fixture 66
  times. `proof-scheduling-native.sh` spends about 10 s of 34 s in `git` and
  `node`; the rest is shell work in the replay and `proof_state` hashing.
- **Rejected at discovery.** `node --test --test-isolation=none` gives no
  per-file startup gain. `NODE_COMPILE_CACHE` gives none on CLI start
  (175 ms cached against 171 ms). A reference scan of every tracked file
  finds one unused export (`publishSettings`), one export read only by tests
  (`identityLine`) and one unreferenced script
  (`scripts/product-backlog-insert.mjs`); static dead code is nearly absent.
- **Working tools** (throwaway, in the execution job's temp directory, not in
  the repository): a `NODE_OPTIONS=--import` preload that counts `git`
  processes by calling function, a child-lifetime preload, and a bash xtrace
  line timer. A slice that needs one receives its path in the brief.

## Measure and saving worth keeping

- **Process counts** are load-independent and decide the Node slices: traced
  `git` processes for the named caller over the slice's proof files, before
  and after.
- **Family time** decides the shell slices and confirms the Node ones: three
  before-runs and three after-runs of the slice's files, alternated in one
  session, `uptime` recorded, compared as ratios. This machine carries other
  sessions' load, so absolute seconds are not compared across sessions.
- **CI** records the result: summed per-file time of the published
  revision's `distribution-node` and `distribution-shell` artifacts,
  normalized by the runner factor of files the slice left untouched.
- **Smallest saving worth keeping.** Node slice: the named caller's process
  count falls by the count its slice states and the proof files stay green. Shell slice: every after-run below every
  before-run and a median drop of at least 15% of the touched checks.
  A change that passes its tests without that gain is undone and recorded.

## Family analysis

Local seconds are from the per-case profile; "top" counts tests in the
slowest 30%.

| Family | Local time / top tests | Removable cause | Slice |
| --- | --- | --- | --- |
| `dough-execute-plan` CI observer and delivery journeys | 697 s / 393 | checkout identity asked per mailbox per listing | 1 |
| `dough-story-wrap-up`, `dough-land`, `dough-story-refinement` | 397 s / 138 | same identity reads; backlog rebase-state asked twice per check | 1, 2 |
| every family using `makeMe.aRepository` | 290.8 s of builds | each process rebuilds a history another process built | 4 |
| every test and CLI that starts `git` by name | 12,311 traced in the Node group; every shell check | Apple's launcher asks `xcrun` on each call | 3 |
| evaluation delivery-evidence transport and scheduling | 81.3 s / 2 | payload install per scenario is 7.5–9 s of the transport check | none: see Learnings |
| evaluation native-guidance supplier checks | 80.9 s / 3 | starting state rebuilt per check (75 Git calls); recorded candidate `paused-supplier-starting-state` | none: see Learnings |
| lint and format tool runs | 62.4 s / 36 | real ESLint, Prettier and tsc runs; recorded candidate `format-changed-files-file-selection` | none: see Learnings |
| `execution-increment-managed-delivery` journeys | 138.4 s / 53 cases | a rule proved again by a second journey or by a module-level case | 5 |
| unreferenced code | none | one script, two exports | 6 |

Recorded candidates this plan leaves live because each needs a typed
in-process entry point for an installed CLI: `trunk-closure-finish-journeys`,
`native-admission-candidate-identity`, `claim-agent-push-race-journeys`, and
`repository-history-build-per-revision` (slice 4 removes its repeated builds,
not the per-revision cost).

## Decisive premises

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| One identity read per checkout per process leaves every mailbox, hook, delivery, wrap-up and landing test green. | 2026-12-09, `4539a40ab`: scratch memo of `checkoutIdentity` by root in `ci-mailbox-location.mjs`, then `bash scripts/test.sh` over `Distribution/tests/skills/dough-execute-plan/*.test.mjs`, `dough-story-wrap-up/*.test.mjs` and `dough-land/*.test.mjs` with the caller trace. | See Learnings, "Premise run for slice 1". |
| `git rev-parse` answers several `--git-path` questions in one process. | 2026-12-09, Git on this machine, scratch repository: `git rev-parse --git-path rebase-merge --git-path rebase-apply`. | Printed `.git/rebase-merge` and `.git/rebase-apply` on two lines. Settled. |
| The same repository description is built by many processes of one run. | 2026-12-09, temporary timing lines in `repositoryTemplate` over the whole Node group. | 440 builds, 242 distinct keys, 44 keys built 242 times. Settled. Whether a copied template from another process is indistinguishable to its tests is bounded by slice 4's whole-group run. |
| The developer-tool Git started directly is the binary the launcher runs and is faster. | 2026-12-09, this machine: `xcrun -f git` names `/Library/Developer/CommandLineTools/usr/bin/git`; 80 calls of `rev-parse --git-dir` each way; alternated runs of four tests with that directory placed before `/usr/bin` on `PATH` in a scratch copy of `ed3446d2c`. | 13.8 ms against 5.0 ms per call; all four tests passed both ways with the timings in slice 3. Settled for those four; every other consumer is bounded by slice 3's whole-suite run. |

## Method for every slice

1. Measure before any edit, as the slice's measure says. Alternate before
   and after runs in one session and record `uptime` with each.
2. For each test or case the slice removes or narrows, apply one scratch
   fault to the rule it names, run the survivor, and remove only when the
   survivor fails. Revert the fault and confirm `git status` shows only
   intended edits.
3. Make the smallest change that removes the cause. Delete fixtures, helpers
   and exports left without callers. Apply
   [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) before
   changing a test or its data builders.
4. Measure again. Keep the change only when it meets the saving worth
   keeping; otherwise undo it and report the measurement.
5. Run the slice's proof command and return uncommitted changes with the
   before and after figures, the removal list (candidate, survivor, fault,
   result) and anything left unverified.

Proof commands run as written, from the workspace root, with Homebrew bash
first on `PATH` (`PATH=/opt/homebrew/bin:$PATH`).

## Ordered slices

### 1. One checkout identity read per mailbox listing and per hook call

Type: Structure
Status: done

Expected saving: at least 1,000 of the 3,163 `gitCommonDir` processes traced
over the proof files (816 from listings, 269 from the hook's second read);
about a third of that caller's 177.7 s of traced child time.

Smallest change: in
`Distribution/src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs`
and `ci-mailbox-match.mjs`, a listing resolves the asking checkout's identity
once and compares each mailbox's arming identity with that value; the host
hook resolves it once and uses it for both its owner and its attached
mailbox. Every other operation keeps its own fresh read, so the long-lived
stream worker and dashboard server never hold a stale identity. The identity
rule, its fallback for a checkout without Git, and the refusal of another
checkout's mailbox stay. This enables the later Behavior of every observer
listing and host hook answering sooner in real projects with many retained
mailboxes.

Surviving proof: `ci-mailbox-removed-worktree.test.mjs`,
`ci-cursor-worktree-hook.test.mjs` and the mailbox matching and owner tests
keep their assertions unchanged.

Result: rejected and undone; no product change. See Learnings.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/*.test.mjs Distribution/tests/skills/dough-story-wrap-up/*.test.mjs Distribution/tests/skills/dough-land/*.test.mjs`

### 2. Backlog operation state asked of Git once

Type: Structure
Status: done

Expected saving: about half of the 1,289 traced rebase-state `gitPath`
processes (`rebase-merge` 638 and `rebase-apply` 631 are asked as a pair).

Smallest change: in
`Distribution/src/skills/dough-product-backlog/scripts/product-backlog-git-operation-state.mjs`,
ask both rebase state paths in one `rev-parse`. Git is still asked on every
check; no path is assumed and nothing is cached.

Surviving proof: the `product-backlog-git-*.test.mjs` rebase, merge and
operation-state tests keep their assertions unchanged, plus one new case in
`product-backlog-git-rebase.test.mjs` for a rebase stopped under the apply
backend (it lives in `product-backlog-git-rebase-state.test.mjs` after the
refactor pass split the file at 250 lines).

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/product-backlog-*.test.mjs Distribution/tests/skills/dough-story-refinement/*.test.mjs Distribution/tests/skills/dough-land/*.test.mjs`

### 3. Tests start the developer-tool Git directly on macOS

Type: Structure
Status: done

Expected saving: at least 10% of local wall time on Git-heavy tests; no CI
effect, because Linux has no launcher. Measured at planning (2026-12-09,
scratch copy of `ed3446d2c`, load 8–10, three alternated runs, launcher then
direct): `git-publication-native-one-shot-workspaces.sh` 33.1, 34.3, 34.3 s
against 28.6, 25.1, 25.5 s; `product-backlog-git-rebase.test.mjs` 3.25, 2.44,
2.51 s against 1.75, 1.40, 1.35 s; `native-guidance-check-paused-supplier.sh`
18.2, 14.8, 14.3 s against 14.9, 12.4, 12.4 s; `trunk-closure-owner.test.mjs`
10.1, 9.1, 8.9 s against 10.0, 7.9, 8.1 s.

Smallest change: on macOS, Apple's `/usr/bin/git` is a launcher that asks
`xcrun` for the developer-tool Git on every call (13.8 ms against 5.0 ms for
`rev-parse --git-dir` here), and every test and installed CLI under test
starts `git` by name. `scripts/test-environment.bash`, which only
`scripts/test.sh` sources, resolves that developer-tool Git once per run
when the launcher is the first `git` on `PATH`, and places its directory on
`PATH` immediately before `/usr/bin`, so the same binary the launcher would
run starts directly and anything earlier on `PATH` still wins. Linux, a Git
earlier on `PATH`, and an unresolved developer tool leave `PATH` as it is. A
symlink to that Git is not used: through one, Apple's Git reports another
`--exec-path`.

Surviving proof: every test keeps its assertions; tests that name the
launcher or `xcrun` (`publication-git-executable.test.mjs` and the fixtures
that set their own `PATH`) stay green unchanged. One new runner case in
`Distribution/tests/test-runner/` shows a job's `git` is not the launcher on
macOS and that a `git` placed earlier on `PATH` still wins.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/test-runner/*.sh Distribution/tests/skills/dough-execute-plan/publication-git-executable.test.mjs && bash scripts/test.sh`

Local gate: the whole-suite run above takes about eleven minutes; run it
once after the focused files pass, from a fully awake machine on AC power
under `caffeinate -s -i`, with `NO_COLOR`, `FORCE_COLOR` and
`GIT_ALTERNATE_OBJECT_DIRECTORIES` unset, and record its wall time and
`uptime` against the baseline (690.7 s at load 5–11 on `4539a40ab`). Check
with `pmset -g batt` and `uptime`; above load 20 the run's failures are
classified against a rerun of the failing files before any repair.

### 4. Described repositories built once per run

Type: Structure
Status: done

Expected saving: about 200 of 440 template builds; 123.6 s of 290.8 s traced
build time; `commitDeclaredRevision` processes roughly halved. On CI this
slice is the first repair of the Node group's run deadline (see Current
decisions): the published revision's `test-times-distribution-node` sum
shows how much of the 77 s it removes.

Smallest change: `repositoryTemplate` in
`Distribution/tests/support/repository-fixture.mjs` takes its template from a
store shared by the run when the runner names one: `scripts/test.sh` creates
the store in its private run directory, exports its path to every job, and
removes it with the run. The first process to need a description claims it
by exclusive creation, builds it there and writes its facts (revisions,
trunk and candidate SHAs) last; other processes wait for the facts and copy.
Without a named store, as under a direct `node --test`, a process builds its
own template as today. A failed build removes its claim so a waiting process
builds instead of hanging.

Surviving proof: `repository-fixture.test.mjs`,
`repository-history-reads.test.mjs` and the snapshot tests unchanged, plus
one new case in `repository-fixture.test.mjs`: two processes given one store
materialize the same description, the history is built once, and each copy
is independent.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/repository-*.test.mjs Distribution/tests/test-runner/*.sh && OPEN_DOUGH_TEST_GROUP=distribution-node bash scripts/test.sh`

Local gate: the whole-group run above takes about ten minutes; run it once,
after the focused files pass, from a fully awake machine on AC power under
`caffeinate -s -i`, with `NO_COLOR`, `FORCE_COLOR` and
`GIT_ALTERNATE_OBJECT_DIRECTORIES` unset. Check with `pmset -g batt` and
`uptime`; above load 20 the run's failures are classified against a rerun of
the failing files before any repair.

### 5. Redundant managed-delivery journeys removed

Type: Structure
Status: done

Expected saving: 16.1 s of the family's 138.4 s local case time from nine
cases whose rule a named survivor already proves, and up to 36.6 s when the
eight further candidates pass the same check. Each case drives the installed
delivery CLI through a real publication, about 2.6 s a case.

Smallest change: in
`Distribution/tests/skills/dough-execute-plan/execution-increment-managed-delivery*.test.mjs`
(`md-` below), for each candidate apply the named fault to the production
rule, run the survivor, and remove the candidate only when the survivor
fails; revert the fault. A read of the tests and production branches
(2026-12-09, no fault applied yet) names these, candidate then survivor then
fault:

1. `md-gaps` "managed delivery returns needs-validation when a racing remote
   tip changes the candidate"; `md-reconciliation` "unvalidated reconciled
   candidate does not push and returns needs-validation";
   `reconcileAndRequireProof` pushing a rewritten candidate without proof.
2. `md` "a second managed delivery reuses its coordinator's live observer";
   same file, "a fresh Claude coordinator's taught deliver command attaches,
   receives its CI failure, and reuses the observer"; `establishObservation`
   ignoring a live owned observer.
3. `md-resume` "missing observation attachment recovers its coordinator's
   live observer without another push"; `md-resume-owner` "a claude
   coordinator's resume registers its accepted increment once on its own
   observer"; resume dropping `registerPushedRevision`.
4. `md` "managed Claude delivery uses the Claude runtime when both roots are
   installed"; `ci-deployment-layout.test.mjs` "each host resolves its
   runtime when both roots are installed" and `md-gaps` "a Claude delivery
   whose hook does not confirm readiness"; `resolveCheckoutRuntime` choosing
   `.agents` for Claude.
5. `md-gaps` "an unavailable host bridge reports unobserved coverage and
   preserves acceptance"; `md-owner-gaps` "a cursor coordinator with only
   foreign or unclaimed observers"; `verifyHostBridge` proceeding without a
   host identity.
6. `md-gaps` "local-only authority does not push"; `md-gaps` "the installed
   deliver command keeps a local-only increment unpublished and unobserved",
   which takes over the null receipt and observation assertions; the
   `authority !== "publish"` early return removed.
7. `md-reconciliation-stops` "conflict stops and preserves recoverable work
   without pushing"; `publication-racing-suffix.test.mjs` "conflicting
   backlog intent preserves the rejected candidate and does not retry the
   push"; continuing after a failed replay.
8. `md-codex` "a Codex delivery before any stream is armed keeps publication
   and names arming"; `md-codex-owner-gaps` "a Codex delivery without its
   retained coordinator and directory" and the `md-codex-owner` journey;
   `retainedStream` adopting a stream when inputs are absent.
9. `md` "Trunk Mode managed delivery establishes observation, attaches the
   accepted SHA, and delivers a delayed failure"; `md-session` "observed in
   its real generation, without the deliver receipt in the hook output",
   which takes over the assertion that `exec/story` is not pushed in Trunk
   Mode; deliver not registering the SHA. (Executed otherwise: that
   survivor stays green when registration is dropped, so registration rests
   on the fresh Claude case and the session case answers for the observer
   binding; see Learnings.)

Further candidates, removed only on the same check and otherwise left with
the reason: `md-reconciliation-stops` "sibling backlog change preserves
backlog semantics through the rebase adapter"; `md-resume-lifecycle` "unread
failures survive resume and a later failure is delivered" and "undiscovered
revision through completion reports truthful unproved coverage";
`md-reconciliation` "validated reconciled candidate pushes and attaches the
exact accepted SHA"; `md-codex` "a late identity from the documented Codex
stream supplies the observer"; and in
`dough-story-wrap-up/trunk-closure-inherited-completion.test.mjs` the
"without integrated-state completion" twin of its declared case. Three cases
that would need a new module-level row (`md-resume-owner` unidentified half,
`md-resume-lifecycle` ended observer receipt, `md-resume-codex` without
retained inputs) move only where an existing typed seam takes the row.
Delete fixtures, flags and imports the removals orphan (`yieldBeforeOutput`,
the `installedStream` export).

Surviving proof: every named survivor, shown failing under its fault; the
transport, owner and single-coverage cases of the family stay unchanged.

Measure: the family's summed file time, three before-runs and three
after-runs alternated, every after-run below every before-run.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/execution-increment-*.test.mjs Distribution/tests/skills/dough-execute-plan/publication-racing-suffix.test.mjs Distribution/tests/skills/dough-execute-plan/ci-deployment-layout.test.mjs Distribution/tests/skills/dough-story-wrap-up/trunk-closure-inherited-completion.test.mjs`

### 6. Unreferenced code removed

Type: Structure
Status: done

Expected saving: none claimed; less code to read and keep green.

Smallest change: delete `scripts/product-backlog-insert.mjs` (no reference in
any tracked file; `product-backlog.mjs add` is the maintained entry), the
unused export `publishSettings` in
`workspace-publication-startup-test-fixtures.mjs`, and `identityLine` in
`product-backlog-identity.mjs` with the cases that only read it, unless a
production reader turns up. Repeat the reference scan after slice 5 and
delete what the earlier slices orphaned. Slice 5's refactor pass named two
leftovers in the Codex test fixtures for this scan: the `branch` argument of
`installedStream`, `armStream` and `isLiveStream` that no caller passes, and
the exports `documentedCodexHostBinding` and `documentedCodexStopBinding` in
`ci-notify-codex-test-fixtures.mjs` that nothing outside the file reads.

Surviving proof: `npm run typecheck:distribution` and the importing test
files stay green; a repeated scan finds no reference to a deleted name.

Proof: `npm run --silent lint -- --authored && npm run --silent typecheck:distribution && bash scripts/test.sh Distribution/tests/skills/dough-product-backlog/*.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup*.test.mjs`

## Execution complete

Product advice: The pass cut local Distribution file time by about 12% on a
114-file back-to-back sample (shell files 18.6% less, Node files 5.6% less)
and left the CI `distribution-node` sum where it was (786.3 s before, 785.0 s
after slice 5). What remains in the Node group is the cost of starting the
installed scripts as child processes, which no test-support change removes.

- Decide the Node group's margin against its 320 s deadline: slow runners
  still miss it. Raising the deadline to about 400 s is the cheapest repair;
  splitting the group takes a CI job slot; typed in-process entry points for
  the installed scripts are the only option that removes the time
  (`installed-cli-child-processes` in the candidate record).
- Reorganize `product-backlog-agent-profile.mjs` by responsibility (rotation,
  Git identity, published profile document) before its `agentActivities`
  export can be withdrawn.
- The macOS direct-Git rule now lives in `scripts/test-environment.bash` and
  in `bindSelectedGit` of `dashboard/test-support/support/serviceRunSetup.ts`;
  the two agree today and a change to one needs the other.

## Proof map

| Promise | Owner | Observation |
| --- | --- | --- |
| Both rebase state directories come from one Git process with the same answers (key example 1) | slice 2 | traced process count before and after; the apply-backend case |
| One run builds a described repository once and copies stay independent (key example 2) | slice 4 | the new two-process case; whole Node group green |
| Local runs start the developer-tool Git directly and every test stays green (key example 3) | slice 3 | the new runner case; whole suite green; wall time against the baseline |
| Every removed or narrowed test keeps a failing-under-fault survivor | each slice's step 2 | removal list in the slice return |
| The touched family is faster by the saving worth keeping | each slice's steps 1 and 4 | alternated before and after figures with load |
| Slow costs already recorded get a new approach or stay recorded with what was tried | slice 3 for their Git calls; the candidate record at close | `.planning/TEST-OPTIMIZATION-CANDIDATES.md` |
| No reference remains to deleted code | slice 6 | repeated reference scan |

## Current decisions

- Execute in Trunk Mode; each kept slice publishes to main on its own.
- Order: the suite-wide causes first, because they reach 321 files that
  hold slow cases and every shell check; then the shell families by local
  time; deletions last so they include what earlier slices orphan.
- No target time was given. Checkpoint after slice 3 (2026-12-09): the
  whole suite fell 14.3% locally. Measured against that result, the three
  shell-family slices first planned no longer hold a saving worth keeping
  (see Learnings), so they are withdrawn and their findings go to the
  candidate record. Slice 4 remains as the one independent Node-wide cause.
  After slice 4, read the published revision's CI artifacts and record the
  CI figures.
- Slice 5 (added 2026-12-09) takes the developer's request to reduce
  redundant coverage to the slowest Node family, which is also Node-group
  work the CI repair needs removed; slice 6 removes unreferenced code.
- **CI repair owed (2026-12-09).** Run 48220090011 on `bd3d01a39` failed:
  the Distribution Node group exhausted its 320 s run deadline with 540 of
  590 files finished. The cause is not slice 3 (Linux keeps its `PATH`; the
  shell group passed with the new check): the runner was slow, every file
  taking 1.44–2.00 times its time in run 48200231077 (median 1.75). The
  group has no margin for that: 6 of the last 19 main runs reached 302–313 s
  and 5 of them failed. Four job slots stay full (file-time sum over step
  time is 3.95), so on a 1.7 times runner the group fits 305 s only when its
  sum on an ordinary runner is at most 709 s, against 786.3 s: at least 77 s
  less. Repair by removing Node-group work, slice 4 first; after its
  publication read the group's sum from CI and, while it stays above 709 s,
  take the next Node-group cause before any other work. A further CI job or
  a longer deadline is a maintainer decision and is not taken here.
- **Decisive checkpoint after slice 4 (2026-12-09).** CI run 48226162194 on
  `4351d59d2` passed (Node step 204 s). Its Node file-time sum is 804.1 s
  against 786.3 s in run 48200231077; the 437 files that do not name the
  repository fixture ran 3.0% slower and the 153 that do ran 0.1% faster, so
  shared templates remove about 7 s on CI. Remaining gap to 709 s: about
  70 s. Slice 5 holds at most about 20 s on CI (37 s local in a family whose
  CI time is about half its local time) and slice 6 none, so the recorded
  slices cannot close it. The invalidated assumption is that repeated
  fixture work is a large share of the Node group on Linux; there the time
  is the installed CLIs and their Git calls, each started as a real process.
  Decision: slices 5 and 6 continue on their own value, the developer's
  request to reduce redundant coverage and delete unreferenced code. The
  deadline margin itself needs a choice this story's scope excludes (the CI
  job layout, the 320 s deadline, or typed in-process CLI entry points) and
  goes to the developer at wrap-up as a queued story with this evidence.
- The remaining cost after this plan is the installed CLIs run as real child
  processes (about 2,000 `node` CLI starts in the Node group). Removing it
  means typed in-process entry points per CLI, which changes where process
  boundaries are proved; that is a developer decision and a separate story,
  recorded as live candidates at close.
- The local default of four runner jobs on this 16-core machine stays: it is
  a recorded decision bounding concurrency across worktrees
  (`4aaad6fda`).

## Learnings

- **Premise run for slice 1** (2026-12-09, `4539a40ab`, load 13): with
  `checkoutIdentity` memoized by root for the life of each process, all 329
  files of the slice's proof command passed. 1,209 `gitCommonDir` processes
  remained in those files, one per process that needs the identity; the
  whole Node group had 3,241 before. A per-process memo is therefore safe
  for every current consumer and is the floor a per-operation read can
  reach. Settled.

- **Slice 1 first attempt stopped on a false premise** (2026-12-09, no
  edits). Baseline over the proof files: 3,163 `gitCommonDir` of 7,599 traced
  `git` processes, read in 1,052 processes. Listings hold 816 (25.8%), not
  most: the rest is one read per operation (`observerOwner` 661,
  `createMailbox` about 494, stop 280, hook attach 270, worker 246, await
  137, completion state 114, CLI 89). A process-life memo is unsafe: the
  stream worker re-reads the identity at stop to refuse a changed checkout,
  and the dashboard server calls `observerOwner` for its whole life. The
  slice is retargeted to listings and the hook's double read with a keep
  line of 1,000 fewer processes. Removing the remaining reads means reading
  `.git` and `commondir` directly instead of asking Git, which changes the
  answer under `GIT_DIR`, `safe.directory` refusals and unusual layouts;
  that is a developer decision and goes to the candidate record.

- **Slice 1 retargeted attempt rejected** (2026-12-09, undone). With one
  read per listing and per hook call, `gitCommonDir` fell from 3,163 to
  2,493 over the proof files (670 fewer, 21%; all traced `git` 7,599 to
  6,930), suite green, short of the 1,000 keep line. The hook gave its full
  270; listings gave about 400 because a listing still reads once and
  fixtures call `isLiveMatchingMailbox` for single mailboxes (103). The
  change needed optional identity arguments in five production modules for
  under 2% of this family's child time, so it is not kept. Its hook half
  halves the Git processes of every host hook call in a real session, which
  is a product latency question, not a test one; it goes to the candidate
  record with the measurement.

- **Slice 2 result** (2026-12-09): one `rev-parse` for both rebase state
  paths took the traced rebase-state processes from 744 to 373 over its 48
  measure files (all traced `git` 1,764 to 1,393), proof green. The plan's
  first proof glob matched no file; the backlog tests live in
  `Distribution/tests/support/product-backlog-*.test.mjs`.
- **One-shot counterexample slice replaced** (2026-12-09). Stamped timing in
  a scratch copy (load 11–14): the three one-shot checks spend about 60 s in
  journeys and 102 s in counterexamples, but the set shared by the result,
  queued and auto-land journeys costs 11.5 s, part of 23.8 s and 5.4 s.
  Running it once removes about 13 s of 148 s (9%), under the 15% worth
  keeping, and the queued journey has its own closure branch inside the
  shared set. The seven journeys with their own sets hold the rest. The
  slice gave way to slice 3; the finding goes to the candidate record. The
  story's third key example is no longer pursued by this plan.
- **Apple's Git launcher** costs about 9 ms per call on this machine, and
  the product already avoids it for its own publication calls
  (`git-executable.mjs`). Tests and the CLIs they start do not, which is
  what slice 3 removes for local runs.
- **Slice 3 result** (2026-12-09, `a12606e30` plus the change). Whole
  Distribution suite, four jobs: 591.7 s wall (user 1,010.8 s, sys 935.2 s,
  load 11–16), 683 of 683 files passed, against 690.7 s (user 1,239.7 s, sys
  1,006.9 s, load 5–11) on `4539a40ab`: 99.0 s less (14.3%) at a higher
  load. Alternated subset of Git-heavy files, before then after: 63.0, 64.5,
  74.2 s against 57.1, 45.8, 53.0 s; median 17.9% lower. The four
  `dough-execute-plan` fixtures that call `/usr/bin/git` by absolute path
  still pay the launcher. Proof command note: `Distribution/tests/test-runner/`
  holds shell checks only.
- **Refactor follow-up from slice 3** (not taken): the dashboard harness
  already applies the same rule in `bindSelectedGit`
  (`dashboard/test-support/support/serviceRunSetup.ts`), with weaker
  validation and no dedicated check. One home for both harnesses changes
  what every dashboard service run receives, so its proof is the dashboard
  groups; it goes to wrap-up as a follow-up.
- **Three shell-family slices withdrawn at the slice 3 checkpoint**
  (2026-12-09). Transport and scheduling: by-line timing of
  `delivery-evidence-return-transport.sh` after slice 3 (28.5 s, load 6)
  puts 7.5–9 s in the payload install each of its 20 family-entry runs
  performs; sharing one install across those separate processes needs a
  cross-process cache in the evaluation tool for under 1% of the shell
  group. Supplier checks: their recorded cost is the fixture's 75 Git
  calls, which slice 3 already made cheaper (paused-supplier 18.2, 14.8,
  14.3 s to 14.9, 12.4, 12.4 s), and a lighter starting state changes the
  case basis that saved native baselines rest on. Lint and format tool
  runs: the candidate record already sizes a file-selection seam at about
  4 s; the first plan's 20 s had no measurement behind it.
- **Slice 4 result** (2026-12-09, `f4bd663ad` plus the change). Over 88
  family files `commitDeclaredRevision` processes fell from 444 to 206 and
  `git init` from 233 to 102, the same in three runs each. Summed file time,
  alternated before then after: 299.7, 314.3, 285.7 s against 295.2, 305.2,
  273.6 s (load 7–16); every pair lower, median 1.5% lower. The time gain is
  far below the 123.6 s first traced: that trace was taken with Apple's
  launcher on every Git call, and the copies and waits remain. Whole Node
  group 591 of 591 files in 381.7 s at load 13, whole shell group 92 of 92
  in 232.8 s. Too small to settle the Node group's deadline on its own.
- **Slice 5 result** (2026-12-09, `4351d59d2` plus the change). Twelve
  managed-delivery journeys and one trunk-closure twin removed, three
  module-level rows added: family 53 to 41 cases, 13 test files, 82 lines
  added and 538 removed, no production change. Every removal saw its
  survivor fail under a fault; item 9's named survivor stayed green when
  registration was dropped, so that rule rests on "a fresh Claude
  coordinator's taught deliver command attaches, receives its CI failure,
  and reuses the observer", and the session case fails when the observer is
  reported attached without binding. Kept because no survivor failed: the
  rebase-adapter case and the validated-candidate case. Not reached: the two
  remaining `md-resume-lifecycle` cases and the `md-resume-owner`
  unidentified half. Family file time at four jobs, load rising 5 to 10:
  88.1, 73.7, 57.4 s against 64.4, 84.9, 62.3 s, which misses the line; the
  untouched files alone ranged 34.1–54.7 s in that session. Edited files
  over untouched files in the same runs: 0.79, 0.69, 0.68 against 0.49,
  0.55, 0.42. At one job, load 5–7: 53.2, 50.3, 53.4 s against 45.7, 39.6,
  47.2 s, every after-run lower.
- **Slice 5 refactor pass.** The two cases left in `md-codex` and the two
  retired-flag cases of `md-gaps` now share
  `execution-increment-managed-delivery-argument-refusal.test.mjs`; `md-codex`
  is gone. Titles and assertions are unchanged (104 titles before and after).
  Follow-up not taken: the Trunk Mode `exec/story` assertion sits in the
  Cursor session case; a case titled for the Trunk Mode target would be its
  truer home.
- **Slice 5 on CI.** Run 48231077554 on `f5753b37f` passed. The Node files
  the slice touched summed 25.9 s against 35.2 s in run 48226162194, with
  untouched files at 0.987 of their earlier time: about 9 s less. Group sum
  785.0 s.
- **Slice 6 result** (2026-12-09, `f5753b37f` plus the change). Deleted:
  `scripts/product-backlog-insert.mjs` and `parseEntryLine`, which only it
  read; `identityLine`, whose three readers composed test input and now
  write the line themselves; `publishSettings`; two unread names in
  `scripts/frontend-test-proof.mjs`; the Codex fixtures' unused `branch`
  argument and arming variant. A scan that leaves the installed copies out
  found 82 exports nothing outside their file reads (30 in shipped scripts);
  81 lost their `export`. 72 files, no test case removed. The one left is
  `agentActivities` in `product-backlog-agent-profile.mjs`: that file is 275
  lines on main, and dividing it by its three responsibilities (name
  rotation, Git identity, published profile document) changes imports in 22
  files across `dashboard/server` and `dashboard/src`, so it goes to wrap-up
  as a follow-up with that analysis. The refactor pass also collapsed
  `recordedCompletion` into `recordedVerdict` in `ci-mailbox-await.mjs` and
  built one test's seed with the existing `renderStorySeed`; its follow-up
  not taken is a shared renderer for the whole-document identity home that
  about 15 test and support files write by hand. Kept: 54 files the scan names that are loaded by glob or
  computed name, among them three `adr-awareness` Codex entry scripts with
  no static caller; 40 shipped exports read by their own unit tests; five
  read by the test runner. Whole Distribution suite 685 of 685 files, in
  867.8 s at load 11–15: per file a median 1.43 times the slice 3 run, shell
  checks and Node files alike, so the wall time says nothing about the
  slices and the closing comparison is run again.
- **Closing comparison** (2026-12-09, `df6fdbbf7`). The whole suite on the
  final tree passed 685 of 685 files in 704.8 s (user 1,089.4 s, sys
  1,020.7 s, load 6 rising to 14), against 591.7 s after slice 3 and 690.7 s
  at the start: in that run the shell checks, which slices 4 to 6 leave
  alone, took 1.29 times their slice 3 time, so whole-suite wall times on
  this machine do not compare across sessions. Three alternated runs of a
  one-in-six sample (114 files, four jobs) swung more than the effect: 488.5,
  668.7, 487.8 s before against 605.0, 459.3, 526.8 s after. Run file by
  file instead, each file back to back on a copy of `a12606e30` and a copy
  of the final tree, one job, order alternating, load 8–11: 328.7 s against
  288.7 s, 12.2% less; shell checks 165.8 to 135.0 s (18.6% less), Node
  files 162.9 to 153.7 s (5.6% less); of the 81 files of half a second or
  more, 49 were faster and the median ratio was 0.95. CI, where Apple's
  launcher never ran: `distribution-node` 786.3 s at the start, 785.0 s
  after slice 5 with slices 4 and 5 worth about 16 s between them.

## Story obligations

### G1. Apply-backend rebase state has no retained proof
Reported: slice 2 — "No test under `Distribution/tests` runs `git rebase --apply`. The apply and both-directories answers rest only on the unretained scratch observation."
Story clause: "removes repeated work without changing an answer"
Disposition: proved by slice 2: `Distribution/tests/support/product-backlog-git-rebase-state.test.mjs`, "rebase stopped under a project's apply backend is reported in progress and identified by real revisions", which fails when `rebase-apply` is dropped from the paths asked or the two names are swapped

### G2. A Git directory path holding a newline is misread
Reported: slice 2 — "`gitPaths` splits Git's answer by line, so such a path would be misread by `rebaseStateDirectory` where the old single calls were not."
Story clause: "removes repeated work without changing an answer"
Disposition: no user cost "Developers running the Distribution tests wait less for the same protection": only a checkout whose own Git directory path holds a newline character is affected; no supported setup or key example creates one

### G3. The developer-tool directory brings more names than Git
Reported: slice 3 — "`stapler` is the exception and is now shadowed. 62 names were not on `PATH` before and now are (for example `scalar`, `clang-format`, `python3.9`, the `swift-*` tools)."
Story clause: "The runner starts the developer-tool Git the launcher would run directly"
Disposition: no user cost "Developers running the Distribution tests wait less for the same protection": the whole suite passed with those names present, the 74 names shared with `/usr/bin` start the same developer tools their launchers start, and a link to Git alone is not an option because Apple's Git reports another `--exec-path` through one

### G4. Linux keeps its PATH unobserved on Linux
Reported: slice 3 — "Linux is unverified by a real Linux run; CI on the published revision is the real observation."
Story clause: "On macOS a local run's first `git` is Apple's launcher"
Disposition: proved by slice 3: `Distribution/tests/test-runner/test-runner-git-executable.sh`, which passed in the Distribution Shell Tests job of CI run 48220090011 on `bd3d01a39` (Ubuntu 24.04), where it asserts the check's `PATH` is the caller's

### G5. Two unchanged-PATH branches have no case
Reported: slice 3 — "Two unchanged-`PATH` branches have no case and are covered by reading the code only: `xcrun` answering nothing usable, and `/usr/bin` absent from `PATH`."
Story clause: "The runner starts the developer-tool Git the launcher would run directly"
Disposition: no user cost "Developers running the Distribution tests wait less for the same protection": an unusable `xcrun` answer returns before `PATH` is assigned and a `PATH` without `/usr/bin` is reassigned its own value, so such a run keeps the caller's `PATH` exactly as every run had it before this slice

### G6. Nothing shows the runner names the store
Reported: slice 4 — "Nothing proves `scripts/test.sh` exports the store. If the export line were deleted, every test would still pass; only the count measurement shows it."
Story clause: "The run builds it once; each process copies it and gets an"
Disposition: proved by slice 4: `Distribution/tests/test-runner/test-runner-template-store.sh`, which fails with "record has no line matching: state=directory" when the runner's export and creation of the store are removed

### G7. A vanished builder's waiters have no retained case
Reported: slice 4 — "No committed case for the vanished-builder fallback."
Story clause: "The run builds it once; each process copies it and gets an"
Disposition: proved by slice 4: `Distribution/tests/support/repository-template-store.test.mjs`, "a process builds its own template at once when the builder holding the claim was killed", which fails with "waited 15003 ms for a builder that is gone" when a vanished builder is answered as building

### G8. The wait limit on a live builder is unverified
Reported: slice 4 — "The 15 s wait-limit branch is unverified, as is the withdrawal of an unfinished claim on normal process exit."
Story clause: "The run builds it once; each process copies it and gets an"
Disposition: no user cost "Developers running the Distribution tests wait less for the same protection": a waiter that never gave up would end in the runner's reported timeout for its file, and a claim left by an exited builder is the vanished-builder case G7 returns, so neither changes a test's answer silently

### G9. A shared template carries its builder's environment and dates
Reported: slice 4 — "The key does not cover the process environment."
Story clause: "independent repository with the same revisions"
Disposition: no user cost "Developers running the Distribution tests wait less for the same protection": the runner gives every job the same Git state and `PATH`, both whole Distribution groups passed on shared templates, and a description matched by a registered prefix stays its process's own

### G10. The Codex resume gap's unregistered half has no shown survivor
Reported: slice 5 — "I relied on the inventory's claim that the Claude resume-gap journeys cover it."
Story clause: "Every removed or narrowed test keeps its behavior protected by a named"
Disposition: proved by slice 5: `Distribution/tests/skills/dough-execute-plan/execution-increment-managed-delivery-resume-owner.test.mjs`, "a claude resume without its coordinator's identity, or with another coordinator's reports the gap and never registers on the live sibling", which fails on the sibling's coverage when a resume registers on a gap, a decision that does not read the host; and `execution-increment-observation.test.mjs`, "a Codex resume without its retained coordinator and directory reports that gap beside its own live stream, naming the inputs and the arming that recover it", which fails when a Codex gap is returned as recovered

### G11. The inherited-completion survivor fails by running out its time
Reported: slice 5 — "the survivor fails by hanging, so a regression there would surface as a timeout rather than an assertion."
Story clause: "Every removed or narrowed test keeps its behavior protected by a named"
Disposition: no user cost "Developers running the Distribution tests wait less for the same protection": the regression is still reported, as the runner's timeout naming `trunk-closure-inherited-completion.test.mjs`, and the closure it breaks is one that waits for a completion that never arrives

### G12. The family's time gain shows only without other load
Reported: slice 5 — "not met at the runner's default four jobs; met only at one job."
Story clause: "locally, traced Git process"
Disposition: no user cost "Developers running the Distribution tests wait less for the same protection": the twelve removed journeys no longer run at all, and within the four-job session the edited files fell against the untouched files in every run (0.79, 0.69, 0.68 to 0.49, 0.55, 0.42)

### G13. The dashboard groups did not run on the changed test support
Reported: slice 6 — "The dashboard backend and frontend groups and the rest of e2e were not run."
Story clause: "Code and tests that protect nothing go with them."
Disposition: proved by slice 6: `dashboard/test-support/catalogProjectRecords.ts` and the other changed files ran under every job of CI run 48235744149 on `df6fdbbf7`, where dashboard-backend, dashboard-frontend and the six e2e shards passed
