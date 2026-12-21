# Leave no draft behind in the checkout that admitted it

**Identity:** SEED-010#leave-no-admitted-draft-behind

**Source:** [Leave no draft behind in the checkout that admitted it](../../seeds/SEED-010-learn-from-execution-retrospectives.md#leave-no-admitted-draft-behind)

## Goal and scope

An agent that drafts accepted work in a linked worktree admits it from there
with no cleanup: matching drafts are withdrawn whatever branch the worktree is
on, the result names each withdrawn and kept draft, a draft worktree reports
no `unexpected-branch`, and one worktree may be both `--integration` and
`--workspace`. The seed holds the full scope, limits and key examples.

Excluded: drafts committed on the worktree's branch; a worktree with commits
fetched trunk lacks; queued Take, `--owned-draft`, `--carry` and one-shot
starts; the release and client rollout that ship the response.

## Current decisions

- Product code is `Distribution/src/skills/dough-execute-plan/`; the installed
  copies under `.claude/`, `.agents/` and other tool directories change only
  through a release.
- Guidance edits follow
  [author-open-dough-skills](../../../.agents/skills/author-open-dough-skills/SKILL.md)
  and ride with the slice that changes the behavior they describe.
- Tests follow [AGENTS.md](../../../AGENTS.md#test-automation) and the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
- Draft outcome fields on the accepted result are `withdrawn` and `kept`, each
  a list of repository-relative paths drawn from `admitted`. They appear only
  on an admission that carried drafts from a supplied checkout.
- A linked worktree that is not on the target branch is not a default
  checkout: the start attempts no refresh there and reports
  `maintenance: {result: "not applicable"}`, the value a start without
  `--integration` already reports. The repository's main worktree keeps every
  present refresh outcome, including `unexpected-branch`.
- Same-worktree admission keeps the draft in place instead of parking it: the
  worktree fast-forwards to fetched trunk with its edits pending, the claim
  writes the reconciled seed and plan over the drafts and commits exactly the
  claim's paths, and everything else stays as it was, staged or unstaged. An
  interrupted start therefore still finds its draft in the working tree or in
  its candidate. Do not route this through `refs/dough/carried/`.
- When trunk moves during the claim push, a same-worktree admission rebuilds
  its claim on the newer trunk with its edits in place and never falls through
  to the rebase replay, which refuses tracked edits. It moves the branch with
  `git checkout -B <branch> <newer trunk>`, which keeps staged and unstaged
  edits and refuses to overwrite one, after taking a draft file that still
  differs from the claim commit out of the claim in the index alone
  (`git reset -q <claim>^ -- <file>`). Observed 2026-12-21 with Git 2.50 in a
  scratch repository: a sibling edit in the seed, a staged, an unstaged and an
  untracked file all survived as they were; with the seed or the edited file
  changed on trunk the checkout refused, and `git reset -q -- <file>` returned
  the index to the claim. This replaces `reset --keep`, which would unstage the
  staged file and refuse the sibling edit.
- The `integration === workspace` refusal stays for a start without `--admit`
  and for `--owned-draft`; its message then says to omit `--integration`,
  since an existing owned worktree already supplies the repository.
- Story wrap-up adds the seed's Evaluation to the
  [watch list](../../../docs/maintainer/near-term-watch-list.md) with ODF-634
  and ODF-479 as evidence; its watch starts at the first release that contains
  this response.

## Decisive premises

Observed 2026-12-21 at `d700becaf` in this preparation's worktree with a
scratch `node:test` file beside the admission tests, run through
`bash scripts/test.sh <file>`: `materializeRepository(queuedReadyRepository())`,
a linked worktree `prep` of the fixture's integration checkout on branch
`prep` holding an untracked recorded seed `.planning/seeds/N.md`, and
`startCliResult(..., admitArgs(...))` against the real start CLI. Scratch files
and edits were reverted.

| Premise | Slice | Observation | Status |
| --- | --- | --- | --- |
| Admission from a linked worktree on another branch publishes and leaves the draft | 1 | `--integration prep`, separate workspace: `status: published`, `admitted: [".planning/seeds/N.md"]`, `maintenance: {stopped, unexpected-branch}`; `git status` in `prep` still `?? .planning/seeds/N.md` | settled |
| The target-branch condition in `draftCheckoutHead` ([execution-start-maintenance.mjs](../../../Distribution/src/skills/dough-execute-plan/scripts/execution-start-maintenance.mjs)) is the only thing keeping that draft | 1 | With the line `if (branch !== target) return undefined;` removed, the same start left `prep` with empty `git status`; `maintenance` still `unexpected-branch` | settled |
| One worktree in both roles is refused before any Git work | 3 | `--integration prep --workspace prep --branch prep --admit`: `invalid-request`, `queued work requires a separate owned workspace` ([execution-start-request.mjs](../../../Distribution/src/skills/dough-execute-plan/scripts/execution-start-request.mjs)) | settled |
| Past that refusal, the next stop is workspace reuse on a pending edit, with source reading and fetch already succeeding | 3 | With the refusal removed: `setup-failed`, `existing workspace cannot continue on fetched trunk as prep: pending-edit` from `selectOwnedWorkspace`; the draft was read from the same worktree without a source refusal | settled |
| Keeping the draft in place publishes the claim and leaves other edits alone | 3, 4 | Scratch prototype: the refusal limited to non-admission; reuse continuing past `pending-edit` after `git merge --ff-only <fetched trunk>`; `commitWorkspaceClaim` ([workspace-publication-claim.mjs](../../../Distribution/src/skills/dough-execute-plan/scripts/workspace-publication-claim.mjs)) skipping its pending-change refusal and committing with `--only -- <backlog> <admitted paths> <agent profile>`. With an untracked file and a staged file beside the draft, trunk unmoved and advanced elsewhere before the start: `published`, `created: false`, the claim commit lists only the backlog, agent profile and seed, `git status` is `A  staged.txt` and `?? other.txt`, two worktrees; a repeated start answers `existing` | settled |
| A claim push rejected by a moved trunk still publishes a same-worktree admission | 5 | Same prototype with a `pre-push` hook that publishes a rival commit once. Draft only, or with an untracked file: `published` on the rival's commit. With a staged file or an unstaged tracked edit: the start stops with `recovery.replay` `cannot rebase: Your index contains uncommitted changes` / `You have unstaged changes`, the claim commit stays local, and a plain rerun stops `existing workspace cannot continue on fetched trunk as prep: diverged`. With `reselectClaimAgent` ([execution-start-agent.mjs](../../../Distribution/src/skills/dough-execute-plan/scripts/execution-start-agent.mjs)) also rebuilding through `reset --keep` regardless of status: all four `published`; the unstaged edit is intact and the staged file is present but untracked | settled |
| No existing test depends on either guard | 1, 3 | With both scratch removals applied, `bash scripts/test.sh` over `execution-start-maintenance.test.mjs`, `workspace-publication-admission*.test.mjs`, `workspace-publication-startup-*.test.mjs`, `default-checkout-session-owned-refusal.test.mjs`, `execution-start-carry.test.mjs` and `one-shot-start-refusal.test.mjs` exited 0 with no output | settled: both behaviors need new discriminating cases |

Expected edits touch no file over the 250-line check: `execution-start-operation.mjs`
229, `maintain-default-checkout.mjs` 208, `execution-start-maintenance.mjs`
192, `execution-start-request.mjs` 163, `workspace-publication-claim.mjs` 150,
`execution-start-receipt.mjs` 87. `execution-start-operation.mjs` has 21 lines
of room; same-worktree selection belongs in `workspace-publication-select.mjs`
or the claim module, not there.

## Proof ownership

| Promise (seed) | Owner | Proof |
| --- | --- | --- |
| Matching drafts are withdrawn whatever the branch; protections stay | 1 | Start CLI case from a linked worktree on its own branch ends with empty `git status` there; existing edited, re-moded, staged and sibling cases in `execution-start-maintenance.test.mjs` stay green |
| No `unexpected-branch` for a draft worktree; the main checkout off target keeps it | 1 | Same case asserts `maintenance.result` is `not applicable`; a case with the main checkout switched to a feature branch asserts the draft withdrawn and `unexpected-branch` |
| The result names each withdrawn and kept draft | 2 | Start CLI cases assert `withdrawn` and `kept` for a seed and plan, one edited after publication |
| One worktree holds the draft and is the owned workspace | 3 | Start CLI case with the same path in both roles: `published`, worktree `HEAD` is `publishedSha` on its branch, empty `git status`, no other worktree created; a repeated start answers `existing` |
| Other uncommitted edits remain, uncommitted | 4 | Same-worktree cases with an untracked file, an unstaged tracked edit and a staged file: each unchanged after the start and absent from the claim commit |
| Other edits survive a trunk move during the claim push | 5 | Same-worktree cases with a push-time rival commit and a staged file, an unstaged tracked edit and an untracked file: `published` on the rival's commit with each file's content unchanged |
| Guidance says how to admit from the worktree an agent was placed in | 3 | `admit-accepted-work.md` behavior review under author-open-dough-skills |

## Ordered slices

### 1. Withdraw matching drafts from a worktree on any branch

Type: Behavior
Status: done

Behavior: a linked worktree on its own branch holds an uncommitted recorded
seed (and plan) → `start --admit --integration <that worktree>` with a
separate workspace → the claim is published, the worktree has no pending
change, and the result's `maintenance` is `not applicable`. With the main
checkout on a feature branch instead, drafts are withdrawn and `maintenance`
stays `stopped`, `unexpected-branch`.

Work: drop the target-branch condition from the draft basis while keeping the
ongoing-operation and ancestor checks; decide refresh applicability by
whether the supplied checkout is a linked worktree off the target branch
(`mainWorktreeError` in `workspace-publication-select.mjs` already tells main
from linked). Update `maintain-default-checkout.md`, `execution-location.md`
and the "Act on the result" paragraph of `admit-accepted-work.md` to match.

Proof: new start CLI cases beside
`Distribution/tests/skills/dough-execute-plan/workspace-publication-admission-drafts.test.mjs`
using a linked worktree of the fixture's integration checkout; restoring the
branch condition fails the first.
`npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/workspace-publication-admission-drafts.test.mjs Distribution/tests/skills/dough-execute-plan/execution-start-maintenance.test.mjs Distribution/tests/skills/dough-execute-plan/publication-checkout-maintenance.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-local-copies.test.mjs`

### 2. Report each draft as withdrawn or kept

Type: Behavior
Status: done

Behavior: an admission published a seed section and plan from a supplied
checkout, and the plan was edited after the claim candidate was composed →
the accepted result (`published`, `resumed` or `existing`) carries
`withdrawn: [seed path]` and `kept: [plan path]`. A draft withdrawn on a
repeated start moves from `kept` to `withdrawn` in that start's result.

Work: `withdrawPublishedDrafts` returns the outcome per published path, with
a path already equal to the checkout's revision counted as withdrawn;
`finishAcceptedStart` and `existingClaim` report it. A failed withdrawal keeps
its present `refresh-failed` report. Describe both fields in
`execution-location.md` and `admit-accepted-work.md`.

Proof: unit cases in `execution-start-maintenance.test.mjs` assert the
returned outcome for the existing withdrawn, edited, re-moded and staged
rows; one start CLI case asserts both fields on the receipt.
`npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/execution-start-maintenance.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-admission-drafts.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-admission.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-local-copies.test.mjs`

### 3. Admit from the worktree that holds the draft

Type: Behavior
Status: done

Behavior: worktree `W` on branch `b` at or behind fetched trunk holds only an
uncommitted recorded seed (and plan) → `start --admit --integration W
--workspace W --branch b` → `published`, `created: false`, `W` is on `b` at
`publishedSha` with empty `git status`, and `git worktree list` shows no new
worktree. The same start again answers `existing`. A start without `--admit`
naming one path in both roles is refused with the message that says to omit
`--integration`; so is one with `--owned-draft` or `--carry`. A sibling
section drafted in the same seed file stays there as a pending edit.
Until slice 4, any other pending path keeps the present refusal.

Work: accept the shared path for a drafted admission in
`execution-start-request.mjs`; let workspace reuse continue on fetched trunk
with the admitted drafts pending; let the claim commit accept those pending
paths, write the reconciled content over them, and after the commit put the
drafted text back where it differs, so sibling drafts and later edits in an
admitted file survive. Skip withdrawal and refresh
for a checkout that is the workspace: its result reports the published paths
as `withdrawn` and `maintenance` `not applicable`. Rewrite "Prepare the
story" in `admit-accepted-work.md` so an agent placed in a worktree passes it
in both roles.

Proof: new start CLI cases in a new
`workspace-publication-admission-same-worktree.test.mjs`, with trunk both
unmoved and advanced elsewhere before the start (`pushFromElsewhere`);
restoring the request refusal fails them.
`npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/workspace-publication-admission-same-worktree.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-admission.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-workspaces.test.mjs Distribution/tests/skills/dough-execute-plan/default-checkout-session-owned-refusal.test.mjs Distribution/tests/skills/dough-execute-plan/execution-start-carry.test.mjs`

### 4. Keep the worktree's other edits through same-worktree admission

Type: Behavior
Status: done

Behavior: `W` also holds an untracked file, an unstaged edit to a tracked
file and a staged file, none of them the admitted seed or plan → the same
start → `published`; the claim commit changes only the claim's paths, and the
three edits are in `W` exactly as before, the staged one still staged, with
trunk unmoved or advanced before the start. When
fetched trunk changed a file `W` edited, the start stops `setup-failed` naming
the reason, with `W` and trunk unchanged. An interrupted start resumed with its
starting revision and candidate SHA is accepted with those edits pending.

Work: commit the claim by its own paths so a pre-existing index entry is
neither committed nor unstaged; carry Git's fast-forward refusal into the
existing `setup-failed` report; let `retainedCandidate`
(`execution-start-recovery.mjs`), which requires a clean workspace, accept a
same-worktree admission's other edits.

Proof: cases added to `workspace-publication-admission-same-worktree.test.mjs`
comparing `git status --porcelain` and file contents before and after, and
`git show --name-only <publishedSha>` against the claim's paths; committing
the whole index fails the staged case.
`npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/workspace-publication-admission-same-worktree.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-agent.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-recovery.test.mjs`

### 5. Publish through a trunk move with edits pending

Type: Behavior
Status: done

Behavior: `W` holds the draft and a staged file, an unstaged tracked edit or
an untracked file, and trunk gains a commit between the claim commit and its
push → the same start → `published` on top of that commit, `W` at
`publishedSha`, and each edit, a sibling draft in the admitted seed included,
as before. With only the draft pending it publishes too, also when the rival
commit changed another section of the same seed.

Work: for a same-worktree admission, rebuild the claim on the newer trunk as
the Current decision says, whatever the worktree's status. When Git refuses
because trunk changed an edited file, stop with the existing recovery naming
it, every edit intact and the claim commit still `HEAD`, so a resume continues
once that edit is settled. The rebuild can choose another agent name: check
that name's profile path and the backlog for a held edit again before moving.
A resumed start also brings the index back to the claim on the claim's own
paths (obligation G7).

Proof: cases beside `workspace-publication-admission-same-worktree-edits.test.mjs`
with a `pre-push` hook publishing a rival commit once; requiring a clean
status for the rebuild fails the staged and unstaged cases.
`npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/workspace-publication-admission-same-worktree.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-agent-race.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-race.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-admission-recovery.test.mjs`

## Execution complete

Product advice: no change. The delivered behavior matches the story, and no
correction, new story or reordering is needed.

## Local gates

Each slice runs its focused command above. The start scripts are loaded by
every admission and startup test, so before landing run the whole
`Distribution/tests/skills/dough-execute-plan` directory once through
`bash scripts/test.sh`, from an awake machine on AC power under
`caffeinate -s -i` with Homebrew Bash 5.

## Preparation assessment

Slice-plan refinement was not needed: five slices, each one outcome with its
own proof loop, and the same-worktree examples exercise one rule (commit the
claim's paths, leave the rest). No slice-specific concern remains.

## Story obligations

### G1. Other start kinds report the draft worktree the same way
Reported: slice 1 — "queued Take, `--owned-draft`, `--carry` and one-shot starts also report `not applicable` when `--integration` is a linked worktree off target."
Story clause: "queued Take, launch-owned drafts (`--owned-draft`), `--carry` and one-shot starts are unchanged"
Disposition: no user cost "is left with no cleanup": such a checkout was never refreshed, before or after; only the report's reason changes from a stop needing no action to `not applicable`. No script, dashboard code or guidance branches on a start's `unexpected-branch`.

### G2. A carried admission also names withdrawn and kept
Reported: slice 2 — "`--carry` with `--integration` now reports both fields, following the plan rule, although the seed lists `--carry` as unchanged."
Story clause: "queued Take, launch-owned drafts (`--owned-draft`), `--carry` and one-shot starts are unchanged"
Disposition: no user cost "is left with no cleanup": the withdrawal a carried admission does in its supplied checkout is the same as before; the two added lists only name its outcome, and no caller compares the whole result.

### G3. Resume with a pending sibling draft is refused
Reported: slice 3 — "resuming an interrupted start is refused until slice 4"
Story clause: "Its other uncommitted edits remain, uncommitted"
Disposition: proved by slice 4: `workspace-publication-admission-same-worktree-edits.test.mjs`, "a start interrupted … resumes with edits and a sibling draft pending", before the push and after it with the response lost.

### G4. A trunk move during the push is unproved or stops
Reported: slice 3 — "a trunk move during the push stops until slice 5. Neither is tested. Also untested: a draft-only trunk move during the push"
Story clause: "when trunk moves during the claim push a staged file may come back unstaged"
Disposition: proved by slice 5: `workspace-publication-admission-same-worktree-race.test.mjs`, the draft-only cases "… leaves the draft published and nothing pending" and "a trunk change during the push keeps every pending edit, a sibling draft included"; staging is kept too.

### G5. A sibling drafted after the new story stops the admission
Reported: slice 3 — "if trunk lacks that sibling, the start stops with `source-conflict`"
Story clause: "sibling sections, and a checkout whose `HEAD` is not an ancestor of the claim are left alone"
Disposition: no user cost "is left with no cleanup": every admission has this section-placement limit today, from any checkout. It refuses before writing anything, names the reason and leaves the drafts in place, so nothing is left behind; placing the sibling before the story admits it.

### G6. A sibling staged in the admitted seed comes back unstaged
Reported: slice 4 — "A sibling story staged inside the admitted seed keeps its text but comes back unstaged. If the staged version of that seed differs from the file, the staged version is dropped."
Story clause: "Its other uncommitted edits remain, uncommitted"
Disposition: no user cost "is left with no cleanup": the sibling's text stays in the file, uncommitted, and only the mark on a file the claim itself commits is reset, as Git does for any file committed by path; a superseded staged version is the older text of the same draft.

### G7. A kill right after the claim commit leaves its paths staged at their old text
Reported: slice 4 — "If the process is killed between the claim commit and the index update right after it, the claim's paths stay staged at their old text. A same-worktree resume now accepts that state"
Story clause: "The worktree then stands at the accepted claim with the admitted seed and plan committed in it."
Disposition: proved by slice 5: `workspace-publication-admission-same-worktree-edits.test.mjs`, "a start killed between its claim commit and the index update resumes with only its other edits pending".

### G8. A new draft edited again during the push stops a start whose trunk also moved
Reported: slice 5 — "If an admitted file that trunk lacks (a new plan or seed) is edited again after the claim commit, a trunk move stops the start instead of publishing."
Story clause: "Its other uncommitted edits remain, uncommitted"
Disposition: no user cost "is left with no cleanup": it needs an edit to the admitted file and a rival commit in the seconds between the claim commit and its push. The edit stays as written, the stop names the file and carries the claim, and the resume publishes; the race test covers that stop and resume.

## Learnings

- Slice 1: whether a start refreshes a supplied checkout is decided once, in
  `maintenance()` of `execution-start-maintenance.mjs`.
  `workspace-publication-select.mjs` stands at 242 lines, so slice 3's
  same-worktree selection needs a home elsewhere, such as the claim module, or
  a cohesive split first.
- Slice 2: draft withdrawal and its outcome live in
  `execution-admission-withdrawal.mjs`; `acceptedMaintenance()` returns the
  start's whole local report (`withdrawn`, `kept`, `maintenance`).
- Before slice 3: the plan's premises and slices named only edits outside the
  admitted files. Writing the reconciled seed over the draft would lose a
  sibling section drafted in the same seed, which the story's "other
  uncommitted edits remain" covers; slices 3 to 5 now carry it.
- Slice 3: `commitOnly()` (`workspace-publication-claim-commit.mjs`) composes
  every claim in a copy of the index and commits exactly its paths; a pending
  draft's working file is never rewritten. `request.draftsInWorkspace` is the
  one fact that says a start has one worktree in both roles, and `draftPaths`
  names what may be pending there.
- Slice 4: `draftsInWorkspace` replaced `draftPaths`; `refuseHeldClaimPaths()`
  in `workspace-publication-claim.mjs` refuses an edit to the backlog or the
  new agent profile before anything moves. A resume that still has to push
  answers `published`; one whose push was accepted answers `resumed`.
- Slice 5: `workspace-publication-claim-rebuild.mjs` rebuilds the claim beside
  pending edits; every stop there leaves the worktree at its claim commit with
  a `recovery` that resumes. Separate-workspace starts still reset and replay.
