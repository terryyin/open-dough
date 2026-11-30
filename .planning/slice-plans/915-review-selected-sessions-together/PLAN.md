# Review the combined changes of selected sessions

**Identity:** SEED-418#review-selected-sessions-together

**Source:** [Review the combined changes of selected sessions](../../seeds/SEED-418-review-published-session-changes.md#review-selected-sessions-together)

## Goal and scope

A story reviewer chooses several of the story's sessions in Intent's existing
review-scope picker and sees their net effect: every published range of each
chosen session, applied in recorded order, with work between chosen ranges
left out. A later edit that cannot be applied without left-out work is
explained, naming the sessions, with each chosen session's own comparison
offered instead. One chosen session behaves as today. Proof for a combined
comparison names the chosen ranges' measured revisions and offers each
range's own evidence.

Exclusions: per-line session attribution, combining Whole story with
sessions or several stories, and the Recently done sidebar's cross-project
review-status limit.

## Current decisions

- **Combination rule.** Order the chosen sessions by `closedAt` and their
  ranges in recorded order. Start from the first range's base and candidate.
  For each later range, keep the tree when its base equals the current tree's
  candidate; otherwise apply it as `git merge-tree --write-tree
  --merge-base=<range base> <current tree> <range candidate>`. Compare the
  first base to the final tree. A conflicted step makes the selection
  inseparable and names the session whose range conflicted. Reuse
  [`mergeTreeOutput`](../../../dashboard/server/mergeTreeOutput.ts) and the
  merge-tree call shape in
  [`storyReviewComparison.ts`](../../../dashboard/server/storyReviewComparison.ts)
  (PFE: the review already writes merge trees into the Review repository and
  compares trees). Single-range and adjacent cases are the same rule.
- **One chosen-scope value.** The chosen scope is one value, a list of session
  keys, empty for Whole story. `sessionChosen` and `session` in
  [`useStoryComparison.ts`](../../../dashboard/src/useStoryComparison.ts) and
  [`IntentStorySummary.tsx`](../../../dashboard/src/IntentStorySummary.tsx)
  derive from it; no parallel multi-session value is added.
- **One read per choice.** Several chosen published sessions are one review
  request naming their UUIDs, so the Review scope control's pending-read
  disabling still covers one read. The published-session subject in
  [`reviewedWorkSubject.ts`](../../../dashboard/src/reviewedWorkSubject.ts)
  carries the chosen UUIDs; a single UUID keeps today's per-range answer and
  run switch.
- **File admission.** A combined comparison's file read is admitted only when
  its baseline and tree equal the recomputed combination of the named
  sessions, as
  [`admitPublishedSessionFile`](../../../dashboard/server/publishedSessionReview.ts)
  admits one recorded pair today.
- **Picker.** Keep [`IntentScopeSelect`](../../../dashboard/src/IntentScopeSelect.tsx)
  as the one Review scope control: Whole story clears the choice, a session
  option toggles its membership, and the closed control names every chosen
  session. A session without a published record, chosen with others, makes
  the combination unreadable with today's "published no comparison"
  explanation for that session.
- **North Star and ADR.** Published records and objects are read through
  [shared published Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  under [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state);
  no local launch history is needed. The control follows
  [Review in Intent](../../../docs/dashboard-ux-ui-north-star.md#review-in-intent)
  ("including several together"). Tests follow
  [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [acting as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  and the [Vitest and Playwright boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e);
  browser control knowledge stays in the existing Intent page objects.

## Decisive premises

Observed on 30 November 2026 in the owned preparation checkout at
`470e78da6` with Node 24.21.0 and `git version 2.50.1 (Apple Git-155)`, the
Git the backend runs through `execFile` in
[`gitRunner.ts`](../../../dashboard/server/gitRunner.ts).

| Consumer and premise | Observation and result |
| --- | --- |
| The combination rule yields examples 1–3 from Git alone. | Scratch repository in the job's tmp: base → exec (line 2 → `B-exec`) → unrelated trunk commit adding `t.txt` → fix (line 2 → `B-fixed`). `git merge-tree --write-tree --name-only -z --merge-base=<trunk> <exec> <fix>` exited 0; `git diff --stat <base> <tree>` listed only `f.txt` and line 2 read `B-fixed` (examples 1, 2). A follow-up adding a line that a later fix edits, skipped: the same call reported `CONFLICT (content): Merge conflict in f.txt` with exit 1 (example 3). |
| The backend proof route builds published sessions with gaps on a real repository. | `published-session-ranges.spec.ts` builds a session's two pairs with another writer's revision between them through `aDoneCaptureCase` and `recordPublished`. Baseline: `npm run test:dashboard:backend -- 'backend-tests/review/published-session-(review|ranges)\.spec\.ts$'` passed 15 tests. |
| The mounted proof route chooses sessions and reads per-range CI comparisons. | `intent-story-compare-sessions`, `-session-runs`, and `-session-evidence` specs mount Intent with session records and keyed review answers, and the evidence spec answers `readSelectedComparison` per range. Baseline: `npm run test:dashboard:frontend -- 'frontend-tests/intent/intent-story-compare-session(s|-runs|-evidence)\.spec\.ts$' --reporter=dot` passed 13 tests. |
| The E2E route reviews a published session on a machine without its launch. | After `npm ci` and `node scripts/setup-native.mjs browser` and `check` (Chromium 158.0.8127.18) in this worktree: `npm run test:e2e -- e2e/intent/intent-session-scope.spec.ts` exited 0. |

## Ordered slices

### 1. The chosen review scope is one list of sessions

Type: Structure
Status: done
Estimate: 12 active minutes

Replace the single chosen-session key in
[`useStorySessionScope.ts`](../../../dashboard/src/useStorySessionScope.ts),
the card opening, and the summary's `sessionChosen`/`session` with one list
of chosen session keys, holding at most one entry for now. Behavior is
unchanged. Enables slice 3.

Proof: the session scope, runs, evidence, opening, and details mounted specs
listed under Proof and local gate pass unchanged; `npm run typecheck:dashboard`.

### 2. A review of several published sessions answers their net comparison

Type: Behavior
Status: done
Estimate: 15 active minutes

Pre-condition: a story's execution and fix sessions are published, with
another writer's revision or a skipped session's range between them.
Trigger: a review request names both UUIDs. Result: one comparison from the
first range's base to the combined tree holding the fix's version of a
twice-changed line once and none of the in-between work (examples 1, 2); a
file read of that pair is admitted and one of another pair is refused.

Proof: new backend spec beside `published-session-ranges.spec.ts` on a real
Git fixture: adjacent pair, gapped pair, and a session with two ranges
chosen with another session.

Learnings: the published-session subject carries the other chosen UUIDs as
optional `together` (query `together`, comma-joined) beside `published`;
without it the request takes today's single-session path. A conflicted step
already answers `landing-unavailable` naming the session's UUID through
`restatedPoint`'s inseparable paths (slice 4 owns
its wording, proof and offered sessions). Follow-up reads
(`StoryAnchoredFollowUp`, follow-up file admission) still pass only
`published`; slice 3 carries `together` there when the client sends it.
`backend-tests/support/publishedSessionCase.ts` sits at the 250-line limit.
Four `story-review-*` backend cases timed out at 5 s under load ~20 and passed
together at load ~10; they do not reach the changed path.

### 3. Choose several sessions in Intent and see their combined comparison

Type: Behavior
Status: done
Estimate: 15 active minutes

Pre-condition: Intent shows a Done story with execution and fix sessions.
Trigger: the reviewer chooses both in the Review scope control. Result: the
control names both sessions, the comparison is the combined answer, refresh
and the other comparison controls keep both chosen, and choosing only the
fix shows its own comparison with its range switch (examples 1, 4). Whole
story clears the choice.

Proof: extend `intent-story-compare-sessions.spec.ts` through its page
object with keyed answers for the combined and single requests; assert the
request names both UUIDs.

Learnings: a session option toggles membership, so choosing another session
adds it; specs that switched sessions now remove the first. A file Follow up
on a combined comparison carries `together` and is admitted only on the
combined pair (`agent-launch-follow-up-file-admission.spec.ts`); no mounted
case clicks it yet. The E2E `expectSessionChosen(position)` matches one
option's exact text, so slice 6 needs a several-session expectation.
`intent-story-compare-page.ts` is over the 250-line limit; reorganize it by
responsibility before growing it. At phone width with Whole story chosen, the
reopened scope list showed its lower options only partly on screen
(uninvestigated).

### 4. An inseparable selection explains the gap and offers each session

Type: Behavior
Status: done
Estimate: 14 active minutes

Pre-condition: the fix edits lines only a skipped follow-up introduced.
Trigger: the reviewer chooses execution and fix. Result: the review answers
an unavailable comparison naming the fix as needing left-out work, and
offers the execution's and the fix's own comparisons as actions that narrow
the choice to that session (example 3).

Proof: backend spec case on a real Git fixture for the conflicted
combination's answer; mounted case for the explanation and the narrowing
actions.

Learnings: `landing-unavailable` carries optional `inseparable` (the session
needing left-out work and every chosen session, oldest first); the client
names the session by its scope label through `inseparableExplanation` and
offers each chosen session as a narrowing button behind the details eye. The
explanation names the session needing left-out work, not which left-out work.
The Review scope members of the compare page object moved to
`intent-review-scope-page.ts`. `IntentStoryComparison.tsx` sits at 250 lines.

### 5. Proof for a combined comparison names its ranges' evidence

Type: Behavior
Status: done
Estimate: 14 active minutes

Pre-condition: execution and fix are chosen and combined. Trigger: the
reviewer opens Proof. Result: Proof says the combined changes have no build
of their own, lists each chosen range by session with its measured
revisions, and choosing one shows that range's selected CI comparison, as a
single chosen session does today (example 5).

Proof: extend `intent-story-compare-session-evidence.spec.ts`: the combined
choice asks no combined measurement, lists both ranges, and choosing one
asks `readSelectedComparison` for exactly that range.

Learnings: the chosen ranges come from the published records the client
already holds (`SessionScope.ranges`), in the Review scope's list order, so
they also show for an inseparable choice. Story Home's CI comparison lists
them; a file's Proof tab shows the no-build text or the chosen range's
measurement without the list. CI-view and file-Proof page-object members moved
to `intent-story-evidence-page.ts`.

### 6. A second machine combines published sessions

Type: Behavior
Status: done
Estimate: 13 active minutes

Pre-condition: a configured Dashboard on a machine with no launch history
for the project, whose trunk publishes an execution and a fix record with an
unrelated commit between them. Trigger: open the story in Intent and choose
both sessions. Result: the combined comparison lists the sessions' changed
files only and the corrected line's final version; reload keeps the story
reviewable (example 2, boundary assumption).

Proof: extend `e2e/intent/intent-session-scope.spec.ts` through the existing
Intent page objects.

Learnings: the E2E found that the HTTP review and file query adapters
refused `together` (400): handler-level backend specs and keyed mounted
answers skip those adapters, so a new query field needs an adapter-level case
(`story-review-file-request.spec.ts`). Reload keeps the story reviewable;
the session choice itself is page state and is chosen again after reload.

## Proof and local gate

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and carry it into any delegation or repair. Apply the selected MakeMe and
page-object conventions before test edits. A delegated focused command
starts with `npm run --silent lint -- --authored &&`. Keep default test
timeouts. Run long commands on a fully awake Mac on AC under
`caffeinate -s -i` per [AGENTS.md](../../../AGENTS.md).

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:backend -- 'backend-tests/review/published-session-.*\.spec\.ts$'
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- 'frontend-tests/intent/(intent-story-compare-session.*|intent-session-(review-opening|scope-titles)|intent-story-session-details(-kept)?|intent-done-story-page)\.spec\.ts$' --reporter=dot
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- e2e/intent/intent-session-scope.spec.ts e2e/sessions/recently-done-published-sessions.spec.ts
```

Run `npm run typecheck:dashboard` and `npx tsc --noEmit -p e2e` for changed
contracts and page objects. Re-run the consumer trace for
`ReviewedPublishedSessionSubject`, `published` request fields,
`sessionChosen`, and `onSession` against the actual diff and add reached
specs. Apply post-change refactoring before publication. Hosted CI runs the
full groups.

| Seed example | Owner | Observable proof |
| --- | --- | --- |
| 1. Execution and adjacent fix show the corrected line once | 2, 3 | Backend combined answer; mounted combined comparison |
| 2. Skipped follow-up and trunk commit are left out | 2, 6 | Backend gapped fixture; E2E second-machine journey |
| 3. Inseparable fix explained, sessions offered | 4 | Backend conflicted answer; mounted explanation and narrowing |
| 4. Refresh keeps the choice; narrowing shows one session | 1, 3 | Mounted choice through refresh and narrowing |
| 5. Proof lists each range's evidence | 5 | Mounted Proof and per-range CI request |

## Preparation review

Refinement was not needed: the six slices share one combination rule and one
chosen-scope value, each slice has its own proof loop, and all fit the slice
size. No remaining slice-specific concern was found within these boundaries.

## Execution complete

Product advice: Order anything in SEED-418 that combines or orders published
records by Git history, not session `closedAt`: the combined comparison drops
a session's changes when close order differs from landing order, corrected by
[Keep combined session comparisons faithful to history](../../seeds/SEED-418-review-published-session-changes.md#order-combined-sessions-by-history),
and [Recover expired session reviews](../../seeds/SEED-418-review-published-session-changes.md#recover-expired-session-reviews)
should plan the same way. The toggling Review scope makes switching from one
session to another take two picks and closes after each pick; consider an
"only this session" action or a list that stays open while choosing several
before more of the seed builds on it. A new review query field needs a case
at the HTTP request-parser layer, since handler specs and keyed mounted
answers skip it.
