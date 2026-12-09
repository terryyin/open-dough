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
| every family using `makeMe.aRepository` | 290.8 s of builds | each process rebuilds a history another process built | 3 |
| evaluation one-shot journeys | 147.7 s / 3 | shared counterexample set run for three journeys; two `node` processes per observation | 4 |
| evaluation delivery-evidence transport and scheduling | 81.3 s / 2 | to attribute: payload install per scenario, whole-tree hashing per replay | 5 |
| evaluation native-guidance supplier checks | 80.9 s / 3 | starting state rebuilt per check (75 Git calls); recorded candidate `paused-supplier-starting-state` | 6 |
| lint and format tool runs | 62.4 s / 36 | real ESLint, Prettier and tsc runs to prove file selection; recorded candidate `format-changed-files-file-selection` | 7 |
| unreferenced code | none | one script, two exports | 8 |

Recorded candidates this plan leaves live because each needs a typed
in-process entry point for an installed CLI: `trunk-closure-finish-journeys`,
`native-admission-candidate-identity`, `claim-agent-push-race-journeys`, and
`repository-history-build-per-revision` (slice 3 removes its repeated builds,
not the per-revision cost).

## Decisive premises

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| One identity read per checkout per process leaves every mailbox, hook, delivery, wrap-up and landing test green. | 2026-12-09, `4539a40ab`: scratch memo of `checkoutIdentity` by root in `ci-mailbox-location.mjs`, then `bash scripts/test.sh` over `Distribution/tests/skills/dough-execute-plan/*.test.mjs`, `dough-story-wrap-up/*.test.mjs` and `dough-land/*.test.mjs` with the caller trace. | See Learnings, "Premise run for slice 1". |
| `git rev-parse` answers several `--git-path` questions in one process. | 2026-12-09, Git on this machine, scratch repository: `git rev-parse --git-path rebase-merge --git-path rebase-apply`. | Printed `.git/rebase-merge` and `.git/rebase-apply` on two lines. Settled. |
| The same repository description is built by many processes of one run. | 2026-12-09, temporary timing lines in `repositoryTemplate` over the whole Node group. | 440 builds, 242 distinct keys, 44 keys built 242 times. Settled. Whether a copied template from another process is indistinguishable to its tests is bounded by slice 3's whole-group run. |
| The shared one-shot counterexample set runs for more than one journey. | Read `git-publication-native-substitute-one-shot.sh:76-91` and the `*_state_counterexamples` definitions: the result, queued and auto-land journeys have no own set and fall through to `run_one_shot_state_counterexamples` (17 rejections). | Presence of the repetition is settled. That each signal is journey-independent is settled per signal by slice 4's fault step; a signal whose fault stays green on the retained journey keeps its repeat. |
| Slices 5 to 7 name a removable cause. | Not yet attributed below the check. | Open, bounded by each slice's first step: attribution decides the change or records the stop. No later slice depends on them. |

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
Status: planned

Expected saving: at least 600 of the 1,472 traced `gitPath` processes
(`rebase-merge` 638 and `rebase-apply` 631 are asked as a pair), more if one
CLI run checks the state repeatedly.

Smallest change: in
`Distribution/src/skills/dough-product-backlog/scripts/product-backlog-git-operation-state.mjs`,
ask both rebase state paths in one `rev-parse`, and where the caller trace
shows one CLI run checking operation state several times, read it once for
that run. Git is still asked; no path is assumed.

Surviving proof: the `product-backlog-git-*.test.mjs` rebase, merge and
operation-state tests keep their assertions unchanged.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-product-backlog/*.test.mjs Distribution/tests/skills/dough-story-refinement/*.test.mjs`

### 3. Described repositories built once per run

Type: Structure
Status: planned

Expected saving: about 200 of 440 template builds; 123.6 s of 290.8 s traced
build time; `commitDeclaredRevision` processes roughly halved.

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

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/repository-*.test.mjs Distribution/tests/test-runner/*.test.mjs && OPEN_DOUGH_TEST_GROUP=distribution-node bash scripts/test.sh`

Local gate: the whole-group run above takes about ten minutes; run it once,
after the focused files pass, from a fully awake machine on AC power under
`caffeinate -s -i`, with `NO_COLOR`, `FORCE_COLOR` and
`GIT_ALTERNATE_OBJECT_DIRECTORIES` unset. Check with `pmset -g batt` and
`uptime`; above load 20 the run's failures are classified against a rerun of
the failing files before any repair.

### 4. One-shot counterexamples run once per shared assessor

Type: Structure
Status: planned

Expected saving: at least 30 s of the 147.7 s the three one-shot checks take
locally.

Smallest change: under
`Distribution/evaluation/tests/git-publication/support/`, the result journey
runs `run_one_shot_state_counterexamples`; the queued and auto-land journeys
keep their passing run, their own stream counterexamples and the declared
text counterexamples. Then, if xtrace attribution shows the two `node`
observers dominating an observation, read both from one process in
`git_publication_fixture_observe_one_shot`'s test-side callers without
changing what the observation prints.

Surviving proof: for each of the 17 signals, a scratch fault in that signal's
rule in `Distribution/evaluation/cases/git-publication/git-publication-native-one-shot.sh`
fails the result journey's counterexample run. A signal whose fault stays
green there keeps its run on the journey that catches it.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/evaluation/tests/git-publication/git-publication-native-one-shot-results.sh Distribution/evaluation/tests/git-publication/git-publication-native-one-shot-reviews.sh Distribution/evaluation/tests/git-publication/git-publication-native-one-shot-workspaces.sh`

### 5. Delivery-evidence transport and scheduling replays without repeated setup

Type: Structure
Status: planned

Expected saving: at least 15 s of the 81.3 s
`delivery-evidence-return-transport.sh` and `proof-scheduling-native.sh` take
locally.

Smallest change: first attribute both checks by line with the xtrace timer.
Then remove the largest repeated setup it shows and nothing else: the
payload installed per scenario becomes one install copied per scenario, or
`proof_state` hashes only the files a replay step can change. If neither
holds 15% of its check, stop and record the attribution.

Surviving proof: both checks keep every case and scenario and every
assertion; only how their starting state is produced changes.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/evaluation/tests/delivery-evidence/delivery-evidence-return-transport.sh Distribution/evaluation/tests/delivery-evidence/proof-scheduling-native.sh`

### 6. Supplier checks start from one built state

Type: Structure
Status: planned

Expected saving: at least 15 s of the 80.9 s the paused-supplier,
unblocked-supplier and supplier-watch checks take locally.

Smallest change: the recorded candidate `paused-supplier-starting-state`:
`supplier-fixture.sh` builds its starting repositories once per check and
each scenario copies them, instead of replaying about 75 Git calls per
scenario. If attribution shows another cause holding more, take that one and
record the difference.

Surviving proof: the three checks keep every scenario and assertion.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/evaluation/tests/native-guidance-checks/native-guidance-check-paused-supplier.sh Distribution/evaluation/tests/native-guidance-checks/native-guidance-check-unblocked-supplier.sh Distribution/evaluation/tests/native-guidance-checks/native-guidance-check-supplier-watch.sh`

### 7. Lint and format file selection proved without the tools

Type: Structure
Status: planned

Expected saving: at least 20 s of the 62.4 s the lint and format tests take
locally.

Smallest change: the recorded candidate
`format-changed-files-file-selection`: `scripts/lint.mjs` and the changed-file
formatter expose which files each tool receives as a function of the changed
paths; selection variants move to cases over that function. One real run per
tool per entry point stays, so ESLint, Prettier and tsc are still proven to
run and to fail the command.

Surviving proof: per moved variant, a scratch fault in the selection rule
fails the new selection case; the retained real run fails when its tool is
given a file with a real violation.

Proof: `npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/lint-authored.test.mjs Distribution/tests/support/format-changed-files.test.mjs Distribution/tests/support/pre-commit-lint-hook.test.mjs Distribution/tests/support/pre-commit-typecheck-hook.test.mjs Distribution/tests/support/lint-file-set.test.mjs`

### 8. Unreferenced code removed

Type: Structure
Status: planned

Expected saving: none claimed; less code to read and keep green.

Smallest change: delete `scripts/product-backlog-insert.mjs` (no reference in
any tracked file; `product-backlog.mjs add` is the maintained entry), the
unused export `publishSettings` in
`workspace-publication-startup-test-fixtures.mjs`, and `identityLine` in
`product-backlog-identity.mjs` with the cases that only read it, unless a
production reader turns up. Repeat the reference scan after slices 1 to 7
and delete what they orphaned.

Surviving proof: `npm run typecheck:distribution` and the importing test
files stay green; a repeated scan finds no reference to a deleted name.

Proof: `npm run --silent lint -- --authored && npm run --silent typecheck:distribution && bash scripts/test.sh Distribution/tests/skills/dough-product-backlog/*.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup*.test.mjs`

## Proof map

| Promise | Owner | Observation |
| --- | --- | --- |
| The same Git question is asked once per operation (key example 1) | slices 1, 2 | traced process count for the named caller, before and after, over the proof files |
| One run builds a described repository once and copies stay independent (key example 2) | slice 3 | the new two-process case; whole Node group green |
| One journey runs the shared counterexamples and each signal still fails under a fault (key example 3) | slice 4 | removal list: fault per signal failed the retained run |
| Every removed or narrowed test keeps a failing-under-fault survivor | each slice's step 2 | removal list in the slice return |
| The touched family is faster by the saving worth keeping | each slice's steps 1 and 4 | alternated before and after figures with load |
| Slow costs already recorded get a new approach or stay recorded with what was tried | slices 5 to 7 and the candidate record at close | `.planning/TEST-OPTIMIZATION-CANDIDATES.md` |
| No reference remains to deleted code | slice 8 | repeated reference scan |

## Current decisions

- Execute in Trunk Mode; each kept slice publishes to main on its own.
- Order: the three Node-wide causes first, because they reach 321 files that
  hold slow cases; then the shell families by local time; deletions last so
  they include what earlier slices orphan.
- No target time was given. Checkpoint rule: after slice 3, read the
  published revision's CI artifacts and re-rank. Slices 4 to 7 are
  independent of that result and of each other; each is kept only on its own
  measured gain, and a slice whose attribution finds no removable cause
  stops with its finding recorded in the candidate record.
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

## Story obligations
