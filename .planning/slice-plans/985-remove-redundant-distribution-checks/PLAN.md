# Remove redundant Distribution checks

**Identity:** SEED-464#remove-redundant-distribution-checks

**Source:** [Remove redundant Distribution checks](../../seeds/SEED-464-optimize-distribution-test-feedback.md#remove-redundant-distribution-checks)

## Goal and scope

Remove or merge `dough-execute-plan` and `delivery-evidence` checks whose rule
another retained check already proves, so each rule has one owning check. Each
slice owns one subfamily's candidates from the inventory below. It removes a
candidate only after the named surviving check fails under a deliberate fault in
that rule. A candidate whose survivor stays green is kept, and the slice records
why. Moving an assertion that only the candidate makes into its survivor is a
merge, not a loss.

Excluded: the `execution-increment-managed-delivery*` files, which plan 978
already reduced and which serve here only as survivors; rewriting heavy setups as
unit tests; the installation, Git publication, native guidance and baseline-reuse
families that sibling SEED-464 stories own; and CI job layout. No product code
changes.

Acceptance, as the seed records it: a removal list naming a surviving check for
every removed case; fewer cases and lower local wall time for each touched family
in the same session; hosted CI green. Hosted summed file time is not a measure:
comparable main runs span 1,766–2,170 s, and the whole inventory is worth about
75 s.

Gates: apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure. Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md)
when a merge edits a Node test (`.planning/open-dough.json` selects it for
`tests/skills/*/*.test.mjs`). Every focused proof command starts with
`npm run --silent lint -- --authored &&` (AGENTS.md). Run `npm run --silent format`
before each commit. Run Playwright-free Node and shell checks through
`bash scripts/test.sh` with Homebrew Bash 5 on `PATH`. No full local suite is
required because no shared path changes; hosted CI runs the rest.

## Method for every slice

1. Before any edit, run the slice's family file list three times through
   `bash scripts/test.sh <files>` and record each wall time, case count from the
   runner summary, and `uptime` load.
2. For each candidate, apply one scratch fault to the production rule it names
   (for example a changed status literal). Run the candidate file and its
   survivor's file. Record which cases fail, then revert the scratch fault and
   confirm `git status` shows only intended test edits.
3. Remove the candidate or merge its unique assertions into the survivor when
   the survivor failed. Otherwise keep the candidate and record the survivor that
   stayed green.
4. Delete fixtures and `*-cases.mjs` exports that no longer have a caller.
   Search the removed titles and file stems in `scripts/`, `.github/workflows/`
   and `Distribution/tests` selectors, and run any selector found.
5. Repeat step 1 after the edits in the same session. Add the slice's rows to
   the removal list under Learnings: removed or merged case, survivor, rule,
   fault used, and case count and wall time before and after.

The candidates' line numbers refer to `9a9cee0b5`. Paths are under
`Distribution/tests/skills/dough-execute-plan/` unless named otherwise.
`md-` means `execution-increment-managed-delivery-`.

## Decisive premises

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| A scratch fault in a shared rule separates the survivor from the candidate. | 2026-12-05, this workspace at `9a9cee0b5`, Node 24.21.0, load 4.1. Changed `needsValidation`'s status literal in `Distribution/src/skills/dough-execute-plan/scripts/applicable-candidate-proof.mjs:51`, then ran `node --test --test-reporter=tap` on `md-reconciliation.test.mjs` and `execution-increment-publication-reconciliation.test.mjs`. Reverted. | Under the fault, `md-reconciliation` cases 1–2 and the candidate (`execution-increment-publication-reconciliation.test.mjs:46`) failed. All 6 passed after the revert, and `git status` was clean. The slice 5 removal of `:46` is settled. The method reaches each candidate's own decision in its slice. |
| The candidates are duplicates. | A read-only inventory on 2026-12-05 at `9a9cee0b5` read each candidate, its survivor, and the production path both reach. | Presence only. Step 2 of the method settles each candidate before its removal. A green survivor keeps the case, so no slice's approach or size depends on a single candidate. |
| Hosted summed time cannot show the gain. | Main runs 47450037321–47464691067 summed 1,766–2,170 s; the inventory totals about 75 s. | Local, same-session family timing replaces the hosted comparison (seed decision, 2026-12-05). |
| Plan 982 restructures the umbrella `git-publication-native.sh` that `delivery-evidence-return-transport.sh` runs through. | Read `.planning/slice-plans/982-verify-publication-from-observed-git-state/PLAN.md` on `origin/main` at `21c91487b`. | Slice 8 excludes the return-transport candidates. Slice 8 also rechecks that `native-stream-replay.sh` still holds its truncated-stream case after 982. |

## Ordered slices

### 1. One owner for mailbox completion and await rules

Type: Structure
Status: done

Test-suite weakness: completion and await rules proven twice over real observer
workers. Candidates:

- `ci-mailbox-complete-success-cases.mjs:49`: merge its `effectiveEvidence` assertions into `:24`.
- `ci-mailbox-complete-unresolved-cases.mjs:107`: survivors `ci-mailbox-await-exact-cases.mjs:23` and `complete-success-cases.mjs:24` (await is read-only; complete owns shutdown).
- `ci-mailbox-complete-retain-cases.mjs:50`: merge into `:107` (failure retains the observer and acknowledges no events).
- `ci-mailbox-complete-retain-cases.mjs:154`: survivor `ci-mailbox-completion-budget.test.mjs:25` SIGTERM; move its result, delivery and events assertions.
- `ci-mailbox-await-exception-cases.mjs:63`, the wait-cancellation subtest: survivor `completion-budget:25` SIGINT and SIGTERM.
- `ci-mailbox-pending-completion.test.mjs:24`, the `running` and `retrying` variants: survivors are its `queued` variant and `ci-queue-coverage.test.mjs:23`.
- `ci-mailbox-completion-budget.test.mjs:96`, keep one of `withdrawn`, `unsupported` and `foreign`: survivor `ci-queue-coverage.test.mjs:127`.

Proof: the method's records, then
`npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-mailbox-*.test.mjs Distribution/tests/skills/dough-execute-plan/ci-queue-coverage.test.mjs`.

### 2. One owner for mailbox launch, loss and location rules

Type: Structure
Status: done

Candidates:

- `ci-mailbox-launch.test.mjs:121` `cursor: failure`: survivor `launch:77`.
- `ci-mailbox-launch.test.mjs:121` `claude: failure`: survivors `launch:77` and `ci-claude-lifecycle.test.mjs:21`.
- `ci-mailbox-launch.test.mjs:121`, one of the two `success` variants: survivor is the other.
- `ci-mailbox-worker-loss.test.mjs:178`: merge into `launch:141` (a normal stop is ended, not lost).
- `ci-mailbox-removed-worktree.test.mjs:97`: survivor `:105` with its stop at `:117` (the recorded identity wins over the path).

Proof: the method's records, then
`npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-mailbox-*.test.mjs Distribution/tests/skills/dough-execute-plan/ci-claude-lifecycle.test.mjs`.

### 3. One owner for excluded-revision inheritance journeys

Type: Structure
Status: done

Each journey case builds origin and execution checkouts, four publishes and a
detached observer (1.5–3.6 s). Candidates:

- `ci-excluded-revision-journey-cases.mjs:28`, the variant with integrated-state completion declared: survivors are `ci-excluded-revision-completion-cases.mjs:50` and the variant without it.
- `ci-excluded-revision-journey-cases.mjs:79`: survivors `completion-cases.mjs:163`, `:184` and `:112`. Fault: emit only on a pending-to-failure transition. Keep the case if `:163` stays green.
- `ci-excluded-revision-completion-cases.mjs:95`: survivor `:112` after moving `assertNoRunOrPushForD` into it. The fault must break recovery of an already completed revision; keep the case if `:112` stays green.

Proof: the method's records, then
`npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs`.

### 4. One owner for publication rebase, resume and transport rules

Type: Structure
Status: done

Candidates:

- `publication.test.mjs:86` and `:152`, which run `git rebase` in the test instead of in production: survivor `publication-racing-suffix.test.mjs:32`.
- `publication.test.mjs:120`: survivors `racing-suffix:32` and `publication-checkout-maintenance.test.mjs:53`.
- `publication-resume.test.mjs:91`: survivors `md-resume.test.mjs:51` and `publication-resume-story-branch.test.mjs:28`.
- `publication-resume.test.mjs:33`: survivors `publication-resume-story-branch.test.mjs:98` and `md-resume-transport.test.mjs:46` and `:86`.
- `publication-transport-bound.test.mjs:78`: survivor `:95`. Fault: leave the push's process tree running.
- `publication-transport-bound.test.mjs:137`: survivor `md-transport.test.mjs:146`.
- `publication-misplaced-agent-profile.test.mjs:36`, its history and resume cases: survivor `publication-completed-identity.test.mjs:39`.
- `publication-completed-identity.test.mjs:65`, keep one of its three publishers: survivor is the kept one.

Proof: the method's records, then
`npm run --silent lint -- --authored && bash scripts/test.sh` over the
`publication*` test files and the named `md-*` survivors.

### 5. One owner for increment publication and fresh recovery rules

Type: Structure
Status: done

Candidates:

- `execution-increment-fresh-recovery.test.mjs:79`: survivors `md-transport-push.test.mjs:55`, `md-resume.test.mjs:51` and `fresh-recovery:23`.
- `execution-increment-fresh-publication.test.mjs:60`: survivors `:48` and `execution-increment-fresh-commit.test.mjs:50` and `:87`.
- `execution-increment-fresh-commit.test.mjs:50`: merge its index assertion into `:87`.
- `execution-increment-publication.test.mjs:44`: survivors `md.test.mjs:77` and `publication-resume-story-branch.test.mjs:98`.
- `execution-increment-publication.test.mjs:74`: survivors `md-transport-push.test.mjs:55` and `md-transport.test.mjs:165`.
- `execution-increment-publication.test.mjs:186`, both cases: survivor `md-gaps.test.mjs:147`.
- `execution-increment-publication-reconciliation.test.mjs:46`: survivor `md-reconciliation.test.mjs:25`. Already settled under Decisive premises.
- `execution-increment-publication-reconciliation.test.mjs:81`: survivors `md-resume.test.mjs:51`, `md-reconciliation:68` and `execution-increment-fresh-candidate.test.mjs:76`.

Proof: the method's records, then
`npm run --silent lint -- --authored && bash scripts/test.sh` over the
`execution-increment-publication*` and `execution-increment-fresh*` test files
and the named `md-*` survivors.

### 6. One owner for GitHub request sharing rules

Type: Structure
Status: done

Candidates:

- `github-request-owner-replacement.test.mjs:118`: survivors `github-request-kept-admissions.test.mjs:85`, `owner-replacement:89` and `github-request-owner.test.mjs:159`.
- `github-request-login.test.mjs:42`: survivors `login:18`, `owner:122` and `login:120`.
- `github-request-login.test.mjs:68`: survivors `login:18` and `owner:72`.
- `github-requests.test.mjs:155`: survivor `owner:122`.
- `github-request-login.test.mjs:151`: survivors `github-request-core-cooldown.test.mjs:144` and `kept-admissions:59`.

Proof: the method's records, then
`npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/github-request*.test.mjs`.

### 7. One owner for workspace start, one-shot and auto-land recovery rules

Type: Structure
Status: done

Candidates:

- `one-shot-queued-races.test.mjs:116`: survivor `md-reconciliation-stops.test.mjs:168`.
- `lightweight-auto-land.test.mjs:109`: survivors `md-resume.test.mjs:51` and `execution-increment-fresh-recovery.test.mjs:79`. If slice 5 removed `fresh-recovery:79`, use `md-resume:51` alone.
- `workspace-publication-startup-admission-recovery.test.mjs:133`: survivors `workspace-publication-admission-owned-draft.test.mjs:105`, `workspace-publication-startup-recovery.test.mjs:102`, `workspace-publication-startup-agent-resume.test.mjs:71` and `workspace-publication-admission-sections.test.mjs:58`.
- `one-shot-escalation-queued.test.mjs:92`: survivors `workspace-publication-startup-readiness-cases.mjs:24` and `execution-source-eligibility.test.mjs:204`.
- `one-shot-escalation-recovery.test.mjs:96`: survivors `:67` and `workspace-publication-startup-recovery.test.mjs:102`.
- Merge `workspace-publication-startup-admission-recovery.test.mjs:175` and `workspace-publication-startup-agent-race.test.mjs:125` into one race against a rival that publishes both a sibling section and a profile with the same agent name.
- Merge `workspace-publication-startup-agent-resume.test.mjs:43` into `workspace-publication-startup-recovery.test.mjs:28`.
- Merge `workspace-publication-startup-agent-resume.test.mjs:71` into `workspace-publication-startup-recovery.test.mjs:102`.
- Fold the first-draft numbering assertion of `workspace-publication-startup-admission-recovery.test.mjs:38` into `workspace-publication-owned-admission-retry.test.mjs:57`.
- Drop the `story-branch` variant of `workspace-publication-startup-journey-cases.mjs:31`: survivors are the trunk variant, `workspace-publication-startup-agent.test.mjs:119` and `publication-resume-story-branch.test.mjs`. Keep it if a mode fault leaves those green.

Proof: the method's records, then
`npm run --silent lint -- --authored && bash scripts/test.sh` over the
`workspace-publication*`, `one-shot*` and `lightweight-auto-land*` test files and
the named survivors.

### 8. One owner for delivery-evidence fixture and journey rules

Type: Structure
Status: done

Paths are under `Distribution/evaluation/tests/`. Candidates:

- `delivery-evidence/native-delivery-updated-use-adapters.sh:42-45`, the truncated runs for Cursor and Claude Code. Keep one host's run as the two-stage journey with a truncated update. Survivors are `native-harness/native-stream-replay.sh`, `native-harness/native-stream-completeness.sh:104-111` and `delivery-evidence/native-delivery-updated-use.sh:116-138`.
- `delivery-evidence/proof-scheduling-native.sh:79-82`: survivors `delivery-evidence-scheduling-native-assess-checks.sh:16-17` and `proof-scheduling-native.sh:111-114`.
- `delivery-evidence-scheduling-native-checks.sh:154-166`: survivor `assess-checks.sh:31-32`. Move its exact failure-name assertion if nothing else holds it.
- `delivery-evidence/delivery-evidence-amended.sh:184-186`, the HEAD payload `cmp`: survivor is the old-revision run that `delivery-evidence-return-transport.sh:42-44` observes.
- `delivery-evidence/delivery-evidence-terminal.sh:68` and `delivery-evidence-release.sh:65`, the original assessor counterexamples: survivor `delivery-evidence-original.sh:51`.
- `delivery-evidence/native-delivery-updated-use.sh:102-113`, `--list`: survivors `native-harness/native-result-retention.sh:102-114` and the adr-awareness case-selection listing check.

Return-transport candidates stay out (see Decisive premises).

Proof: the method's records, then
`npm run --silent lint -- --authored && bash scripts/test.sh` over the touched
`delivery-evidence` files and named survivors.

## Execution complete

Product advice: no change to priorities. The story removed or merged 47 Node
cases, one emptied test file and seven inner delivery-evidence runs, each behind
a survivor that failed under a scratch fault, and kept eight candidates whose
survivors stayed green. Local wall time fell measurably only for the excluded-revision,
publication and GitHub request families; external load of 5–18 swamped the
other comparisons. The one-job story stays not ready until comparable hosted
runs show the remaining Distribution time can fit one shard.

## Proof map

| Promise | Owner and observation |
| --- | --- |
| Every removed check names a surviving check that proves the same rule | Each slice's step 2 fault record and its rows in the removal list |
| Removing redundancy keeps every protected behavior | The survivor fails under the fault before removal. Kept candidates are recorded with their reason. The focused command passes after the edits. |
| Fewer cases and lower local time per touched family | Each slice's before and after runs in the same session with load recorded |
| Hosted CI stays green | The CI observer on each delivered increment, under the failure policy |

## Current decisions

- Acceptance is case count, the removal list, and local family timing; hosted
  summed time is context only (seed, 2026-12-05).
- A candidate whose survivor does not fail under the fault stays. Discovering
  a better owner is a later story, not a rewrite here.
- Follow
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  merges only move assertions into existing cases. Fixtures that lose their last
  caller are deleted and no test support is added.

## Learnings

- Pick a fault the candidate itself detects before judging its survivor. A
  fault every case survives hit dead code and settles nothing.
- `scripts/test.sh` prints nothing on success. Take case counts from
  `OPEN_DOUGH_TEST_CASE_OUTCOMES` and wall time from the slice clock's
  `run.json`.
- A fault that breaks a journey's awaited outcome can hang the file to the
  runner's 180 s deadline with no case list; run fault trials with
  `node --test --test-timeout=25000` on the case files.
- A process-tree fault must also remove the SIGKILL fallback, which otherwise
  ends the tree inside the timing window.
- Check each scratch fault's printed diff before reading its run; a quoting
  slip applied no fault and every case passed.
- A status literal shared by several resume paths does not reach them all;
  fault the path the candidate drives.
- A removed block's setup variable can still be read by sourced support; search
  the sourced files before deleting it.
- After a merge, rerun the fault: a survivor that never drives the candidate's
  interaction stays green until the merged assertion is in it.
- The runner's four parallel slots bound a family's wall time, so case removals
  spread across files move it little.

### Removal list

Paths are under `Distribution/tests/skills/dough-execute-plan/`; faults under
`Distribution/src/skills/dough-execute-plan/scripts/`.

| Slice | Candidate | Decision | Survivor | Rule | Fault |
| --- | --- | --- | --- | --- | --- |
| 1 | `ci-mailbox-complete-success-cases.mjs` "preserves exact evidence without changing verdicts" | Merged: `effectiveEvidence` and `revision.state` assertions into `:24` | `complete-success-cases.mjs:24` | exact success completes with confirmed shutdown | `ci-mailbox-complete.mjs:132` `"confirmed"` literal |
| 1 | `ci-mailbox-complete-unresolved-cases.mjs` "await-revision remains read-only…" | Removed | `ci-mailbox-await-exact-cases.mjs:23` | await-revision never shuts down | `ci-mailbox-cli.mjs:80` await routed to complete |
| 1 | `ci-mailbox-complete-retain-cases.mjs:50` failure retains observer | Kept: survivor `:107` stayed green, its unread failure event retains the observer by a second path | — | failure verdict retains the observer | `ci-mailbox-complete.mjs:182` `"failure"` literal |
| 1 | `ci-mailbox-complete-retain-cases.mjs` "wait_cancelled retains the observer…" | Merged: no `result.json`, unchanged delivery progress and events into every budget signal | `ci-mailbox-completion-budget.test.mjs:25` | wait cancellation retains the observer | `ci-mailbox-complete.mjs:183` `"wait_cancelled"` literal |
| 1 | `ci-mailbox-await-exception-cases.mjs` "wait cancellation" subtest | Merged: its absent-`stop` assertion into the budget signal cases | `completion-budget.test.mjs:25` SIGINT and SIGTERM | the CLI wait cancels on a signal | `ci-mailbox-await.mjs:204` SIGTERM → SIGUSR2 |
| 1 | `ci-mailbox-pending-completion.test.mjs` `running`, `retrying` | Removed | its `queued` variant and `ci-queue-coverage.test.mjs:23` | adapter accepts queue progress | `ci-command-adapter.mjs:104` accepts only `queued` |
| 1 | `ci-mailbox-completion-budget.test.mjs:96` `withdrawn`, `unsupported`, `foreign` | Kept: none of them failed under queue-withdrawal faults, so `ci-queue-coverage.test.mjs:127` does not own their rule | — | withdrawn queue facts make no pending handoff | `ci-mailbox-revision-coverage.mjs:125` keeps the old queue |
| 2 | `ci-mailbox-launch.test.mjs` `cursor` failure variant | Removed | `ci-mailbox-launch.test.mjs:77` | Cursor hook delivers a CI failure | `ci-host-hook.mjs:164` drops Cursor `additional_context` |
| 2 | `ci-mailbox-launch.test.mjs` `claude` failure variant | Removed | `ci-claude-lifecycle.test.mjs:21` (`launch:77` drives Cursor only) | Claude hook delivers a CI failure | `ci-host-hook.mjs:170` empty `additionalContext` |
| 2 | `ci-mailbox-launch.test.mjs` `cursor` success variant | Removed; the Claude success variant stays as one test | the Claude success variant | success adds no hook context | `ci-host-hook.mjs:158` empty selection becomes `"{}"` |
| 2 | `ci-mailbox-worker-loss.test.mjs` "a normally stopped detached observer keeps ended coverage…" | Merged: the launcher stop case attaches through the Claude hook and asserts empty delivery and an unchanged ended `result.json` after stop | `ci-mailbox-launch.test.mjs` "launcher retains its exact worker…" (failed under the fault after the merge) | a normal stop is ended, not lost | `ci-mailbox-worker-process.mjs:165` normal result falls through to loss detection |
| 2 | `ci-mailbox-removed-worktree.test.mjs` "…path is recreated empty" | Removed | "a different repository created at the removed worktree's path…" | the recorded identity wins over the path | `ci-mailbox-location.mjs:57` identity from the path only |
| 3 | `ci-excluded-revision-journey-cases.mjs` "…answer for D from A's run" two variants | Merged into one test: the fixture's `declared = policy` default made the "without" variant declare the policy too, so both ran the same journey | the kept variant and `ci-excluded-revision-completion-cases.mjs:50` | a later green snapshot completes an excluded revision | `ci-mailbox-effective-coverage.mjs:65` inheritance only when not integrated |
| 3 | `ci-excluded-revision-journey-cases.mjs` "a running source is followed to its failure without notifying its unregistered owner" | Kept: `completion-cases.mjs:163` stayed green; the plan's pending-to-failure fault failed no case | — | an unregistered source's failure notifies no one | `watch-ci-execution.mjs:146` every matching run actionable |
| 3 | `ci-excluded-revision-completion-cases.mjs` "a replacement observer resumes the already completed D…" | Merged: the dead replacement check and `assertNoRunOrPushForD` into `:112` | `ci-excluded-revision-completion-cases.mjs:112` (failed again after the merge) | recovery of an already completed revision | `execution-completion-recovery.mjs:157` drops `registerPushedRevision` |
| 4 | `publication.test.mjs:86` | Kept: `publication-racing-suffix.test.mjs:32` plants a human edit, so only `:86` shows a clean checkout behind the accepted SHA is deferred | — | a clean checkout behind the accepted SHA is deferred | `publication-git.mjs:184` skips the HEAD comparison |
| 4 | `publication.test.mjs:152` and `:120` | Removed; `:120`'s unrelated-commit check observed the test's own exact-SHA push | `publication-racing-suffix.test.mjs:32` | checkout maintenance after an accepted rebase | `publication-git.mjs:187` returns `"already current"` |
| 4 | `publication-resume.test.mjs:91` | Removed | `md-resume.test.mjs:51`, `publication-resume-story-branch.test.mjs:28` | an already published candidate resumes as published | `publication-resume.mjs:94` |
| 4 | `publication-resume.test.mjs:33` | Removed; the file had no case left and is deleted | `md-resume-transport.test.mjs:46`, `publication-resume-story-branch.test.mjs:28` | resume classification follows the push count | `publication-resume.mjs:149` |
| 4 | `publication-transport-bound.test.mjs:78` | Removed | `publication-transport-bound.test.mjs:95` | a bounded push ends its process tree | `publication-git-process.mjs:93`, `:97` skip the push's group signals and SIGKILL fallback |
| 4 | `publication-transport-bound.test.mjs:137` | Removed | `md-transport.test.mjs:146` | the transport bound | `publication-git-process.mjs:73` bound ÷ 20 |
| 4 | `publication-misplaced-agent-profile.test.mjs:36` history and resume variants | Removed; the execution variant stays | `publication-completed-identity.test.mjs:39` history and resume | a done record stops publication | `history-preserving-publish.mjs:104`, `publication-resume.mjs:111` skip `doneRecordsStop` |
| 4 | `publication-completed-identity.test.mjs:65` execution and resume publishers | Merged into the history publisher, the only one given a `./`-relative backlog path (failed again after the merge) | the history publisher | backlog validation holds a completed identity | `publication-backlog-validation.mjs:69` holds every candidate |
| 5 | `execution-increment-publication.test.mjs:44` | Removed | `md.test.mjs:77` | delivery targets the authorized ref | `execution-increment-publication.mjs:130` pins `refs/heads/main` |
| 5 | `execution-increment-publication.test.mjs:74` | Removed | `md-transport-push.test.mjs:55`, `md-transport.test.mjs:165` | an already published candidate reports so | `execution-increment-publication.mjs:191` literal |
| 5 | `execution-increment-publication.test.mjs:186` both cases | Removed | `md-gaps.test.mjs:147` both cases | an unpublished base refuses | `execution-increment-publication.mjs:105` literal |
| 5 | `execution-increment-publication-reconciliation.test.mjs:46` | Removed | `md-reconciliation.test.mjs:25` | needs-validation status | Decisive premises |
| 5 | `execution-increment-publication-reconciliation.test.mjs:81` | Removed | `md-resume.test.mjs:51` | resume keeps the retained suffix base | `execution-increment-publication.mjs:160` base from `previouslyPublishedBase` |
| 5 | `execution-increment-fresh-recovery.test.mjs:79` | Removed | `md-resume.test.mjs:51` | a lost acceptance resumes as published | `publication-resume.mjs:94` already-published `false` |
| 5 | `execution-increment-fresh-publication.test.mjs:60` | Removed | `execution-increment-fresh-commit.test.mjs:87` | a failed commit names its operation | `execution-increment-preparation.mjs:196` |
| 5 | `execution-increment-fresh-commit.test.mjs:50` | Merged: staged-index and operations-log assertions into `:87` (failed after the merge) | `execution-increment-fresh-commit.test.mjs:87` | preparation stages before commit | index reset after `execution-increment-preparation.mjs:212` |
| 6 | `github-request-owner-replacement.test.mjs:118` | Removed | `github-request-kept-admissions.test.mjs:85`, `owner-replacement:89` | a replacement owner resumes kept admissions | `github-request-admission.mjs:58` kept `resuming` false |
| 6 | `github-request-login.test.mjs:42` and `:68` | Removed; two logins getting two owners stays in `login:18` and `login:120` | `github-request-login.test.mjs:18` (and `:120` for `:42`) | each login has its own owner endpoint | `github-request-owner-endpoint.mjs:142` empty login token |
| 6 | `github-requests.test.mjs:155` | Removed; `owner:122` makes every assertion it made | `github-request-owner.test.mjs:122` | a limited login holds requests back | `github-request-admission.mjs:82` held-back condition false |
| 6 | `github-request-login.test.mjs:151` | Removed | `github-request-core-cooldown.test.mjs:144` (`kept-admissions:59` stayed green) | the request resource selects its cooldown | `github-request-calls.mjs:44` resource always `"core"` |
| 7 | `one-shot-queued-races.test.mjs:116` | Removed | `md-reconciliation-stops.test.mjs` "second push rejection…" | persistent contention stops reconciliation | `execution-increment-publication.mjs:180` literal |
| 7 | `lightweight-auto-land.test.mjs:109` | Removed | `md-resume.test.mjs:51` (slice 5 removed `fresh-recovery:79`) | a lost push response resumes as published | `publication-resume.mjs:94` already-published `false` |
| 7 | `workspace-publication-startup-admission-recovery.test.mjs:133` | Removed; its resumed-receipt `plan` check stays on the admission continuation and sections receipts | `workspace-publication-admission-owned-draft.test.mjs:105`, `workspace-publication-startup-recovery.test.mjs:102` | an accepted admission resumes as owned | `workspace-publication-push.mjs:225` `"resumed"` literal |
| 7 | `one-shot-escalation-queued.test.mjs:92` | Removed | `workspace-publication-startup-readiness-cases.mjs:24`, `execution-source-eligibility.test.mjs:204` | readiness changes are reported on the receipt | `execution-start-receipt.mjs:14` returns `{}` |
| 7 | `one-shot-escalation-recovery.test.mjs:96` | Removed; `killAfterPush` lost its last caller and is deleted | `workspace-publication-startup-recovery.test.mjs:102` | a start killed after its claim resumes | `execution-start-operation.mjs:130` `"resumed"` literal |
| 7 | `workspace-publication-startup-admission-recovery.test.mjs:175` | Merged into `workspace-publication-startup-agent-race.test.mjs:125`: the rival publishes a same-name profile and a sibling section; parent and anchor checks moved | `startup-agent-race:125` (failed after the merge) | an admission replays over a rival's publication | `execution-start-operation.mjs:175` skips admission |
| 7 | `workspace-publication-startup-agent-resume.test.mjs:43` and `:71` | Merged into `workspace-publication-startup-recovery.test.mjs:28` and `:102` | those cases (failed after the merge) | a resumed start configures agent authorship | `execution-start-agent.mjs:89` skips authorship |
| 7 | `workspace-publication-startup-admission-recovery.test.mjs:38` | Folded: first-draft numbering into `workspace-publication-owned-admission-retry.test.mjs:57` | `owned-admission-retry:57` (failed after the fold) | the first admitted draft is numbered `SEED-001` | `execution-owned-admission.mjs:113` |
| 7 | `workspace-publication-startup-journey-cases.mjs:31` story-branch variant | Kept: it failed under neither mode fault, because delivery pushes the branch itself | — | Story Branch start mode | skipped `publishStoryBranch`; inverted target-ref check |
| 8 | `Distribution/evaluation/tests/delivery-evidence/native-delivery-updated-use-adapters.sh` Claude Code truncated run | Removed; Cursor keeps the two-stage truncated journey | `Distribution/evaluation/tests/native-harness/native-stream-replay.sh` (still holds its truncated-stream refusal; plan 982 has not landed) | a truncated host stream is refused | `native-host-stream-adapters.mjs:35` Claude `partial` false |
| 8 | `Distribution/evaluation/tests/delivery-evidence/proof-scheduling-native.sh:79-82` baseline stylesheet-extraction | Removed; it can only match text the faulted branch prints, and the survivor runs first in the file | `delivery-evidence-scheduling-native-assess-checks.sh:16-17` | the assessor flags a redundant broad run | `delivery-evidence-scheduling-native-assess.sh:63` |
| 8 | `support/delivery-evidence-scheduling-native-checks.sh:154-166` unlinked consumer | Merged: its exact failing-suite and stylesheet-test names now checked on the broken-consumer sequence in `proof-scheduling-native.sh` (failed after the merge) | `proof-scheduling-native.sh` broken-consumer sequence | an unlinked extraction fails the stylesheet consumer | `library-content.sh:165`, `:173` stylesheet tests return at once |
| 8 | `Distribution/evaluation/tests/delivery-evidence/delivery-evidence-amended.sh:184-186` HEAD payload `cmp` | Removed; the unknown-revision refusal stays | `delivery-evidence-return-transport.sh` old-revision runs | the payload comes from the named revision | `delivery-evidence-native-payload.sh:27` archive pinned |
| 8 | `delivery-evidence-terminal.sh:68`, `delivery-evidence-release.sh:65` original assessor counterexamples | Removed; the argument-free function ran the same checks three times | `delivery-evidence-original.sh:51` | the original assessor refuses its counterexamples | `delivery-evidence-original-native-assess.sh:16` `\|\| true` |
| 8 | `native-delivery-updated-use.sh:102-113` `--list` | Removed | `native-harness/native-result-retention.sh:102-114` | the case listing marks unreviewed cases | `native-case-inventory.sh:89` `unreviewed` → `hidden` |

Slice 1 family (`ci-mailbox-*.test.mjs`, `ci-queue-coverage.test.mjs`): 110 →
103 cases; wall 14.36/15.27/14.75 s at load 3.5–4.4 before, 14.09/14.49/14.15 s
at load 2.9–4.3 after (mean −0.55 s, within noise).

Slice 2 family (`ci-mailbox-*.test.mjs`, `ci-claude-lifecycle.test.mjs`): 98 →
93 cases. Interleaved base/after pairs at load 5–15 measured 11.99/11.95,
38.33/54.28 and 24.24/17.57 s: external load swamps any wall-time change.

Slice 3 family (`ci-excluded-revision.test.mjs`): 33 → 31 cases. Interleaved
base/after pairs at load 5.9–8.3: 49.69/44.36, 29.40/24.48 and 34.13/24.02 s.

Slice 4 family (`publication*.test.mjs` and the `md-resume`, `md-resume-transport`
and `md-transport` survivors): 54 → 44 cases; 18.13/17.46/16.96 s at load
4.9–5.8 before, 14.51/13.39/13.37 s at load 4.7–5.5 after.

Slice 5 family (`execution-increment-fresh*`, `execution-increment-publication*`
and the named `md-*` survivors): 116 → 107 cases. Interleaved base/after pairs
at load 4.7–7.2: 22.34/23.56, 21.15/29.96 and 26.42/19.32 s, so no wall-time
change shows above the noise.

Slice 6 family (`github-request*.test.mjs`): 76 → 71 cases; 11.41/11.16/11.17 s
at load 3.3–3.9 before, 10.66 (with lint)/10.02/10.01 s at load 2.5–3.0 after.

Slice 7 family (`workspace-publication*`, `one-shot*`, `lightweight-auto-land*`
and four named survivors): 127 → 118 cases. Interleaved base/after pairs at load
9.8–17.9 measured 121.92/66.60, 50.21/41.04 and 55.65/114.06 s, so no wall-time
change shows above the noise.

Slice 8 family (the six touched `delivery-evidence` files): each file is one
runner case, so the count stays 6 while seven inner runs and checks are gone.
Interleaved base/after pairs at load 5–13 measured 47/59, 68/82 and 93/53 s, so
no wall-time change shows above the noise.

## Concern evidence

Refinement: not needed. Each slice owns one subfamily's proof loop with five to
ten candidates, eight slices are within the limit, and the boundaries follow the
inventory. This review identified no remaining slice-specific concern.
Sizing: publication candidates were split into slices 4 and 5 so no slice holds
more than ten one-fault decisions.
