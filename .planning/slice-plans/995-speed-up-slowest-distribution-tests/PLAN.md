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
| unreferenced code | none | one script, two exports | 5 |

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

### 5. Unreferenced code removed

Type: Structure
Status: planned

Expected saving: none claimed; less code to read and keep green.

Smallest change: delete `scripts/product-backlog-insert.mjs` (no reference in
any tracked file; `product-backlog.mjs add` is the maintained entry), the
unused export `publishSettings` in
`workspace-publication-startup-test-fixtures.mjs`, and `identityLine` in
`product-backlog-identity.mjs` with the cases that only read it, unless a
production reader turns up. Repeat the reference scan after slice 4 and
delete what the earlier slices orphaned.

Surviving proof: `npm run typecheck:distribution` and the importing test
files stay green; a repeated scan finds no reference to a deleted name.

Proof: `npm run --silent lint -- --authored && npm run --silent typecheck:distribution && bash scripts/test.sh Distribution/tests/skills/dough-product-backlog/*.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup*.test.mjs`

## Proof map

| Promise | Owner | Observation |
| --- | --- | --- |
| Both rebase state directories come from one Git process with the same answers (key example 1) | slice 2 | traced process count before and after; the apply-backend case |
| One run builds a described repository once and copies stay independent (key example 2) | slice 4 | the new two-process case; whole Node group green |
| Local runs start the developer-tool Git directly and every test stays green (key example 3) | slice 3 | the new runner case; whole suite green; wall time against the baseline |
| Every removed or narrowed test keeps a failing-under-fault survivor | each slice's step 2 | removal list in the slice return |
| The touched family is faster by the saving worth keeping | each slice's steps 1 and 4 | alternated before and after figures with load |
| Slow costs already recorded get a new approach or stay recorded with what was tried | slice 3 for their Git calls; the candidate record at close | `.planning/TEST-OPTIMIZATION-CANDIDATES.md` |
| No reference remains to deleted code | slice 5 | repeated reference scan |

## Current decisions

- Execute in Trunk Mode; each kept slice publishes to main on its own.
- Order: the suite-wide causes first, because they reach 321 files that
  hold slow cases and every shell check; then the shell families by local
  time; deletions last so they include what earlier slices orphan.
- No target time was given. Checkpoint after slice 3 (2026-12-09): the
  whole suite fell 14.3% locally. Measured against that result, the three
  shell-family slices first planned no longer hold a saving worth keeping
  (see Learnings), so they are withdrawn and their findings go to the
  candidate record. Slice 4 remains as the one independent Node-wide cause;
  slice 5 removes unreferenced code. After slice 4, read the published
  revision's CI artifacts and record the CI figures.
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
