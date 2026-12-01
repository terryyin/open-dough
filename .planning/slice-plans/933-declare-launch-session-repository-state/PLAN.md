# Declare launch and session repository state through MakeMe

**Identity:** SEED-353#declare-launch-session-repository-state
**Source:** [Declare launch and session repository state through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-launch-session-repository-state)

## Goal and scope

A developer reads each launch, start, continuation, follow-up and session case
from the named revision it starts on and the records it relates, instead of a
`rev-parse main` lookup fed back as an input, a `randomUUID()` that only ties
builder steps together, or a repository built from local `git` calls. The
launch builders keep one way to state a landing, and `startOriginPreparation.ts`
re-exports nothing. The seed's Scope and Excluded lists bound the work: the
retained-landing sibling's families and every `storyBranchIntegration.ts`
caller (including `automatic-start*`, `admitted-session-completion` and
`admitted-session-shared-checkout-completion`), the `start-origin-*` specs
owned by SEED-413, and runtime and observation fixtures stay out. No
production change and no speedup promise.

## Current decisions

- **Setup or observation, per site.** A trunk revision read before an action
  only to state a launch, attempt or expected start becomes the description's
  named revision (`origin.revision("base")` or the case's own name). A
  revision read after a real start, push or refusal stays an observation.
  The executor judges each `originGit("rev-parse", …)` site by that rule; a
  `before`/`original` that is later compared to trunk after the action is an
  observation.
- **One landing spelling.** `withLanding` moves to `LaunchOutcomeBuilder` and
  takes a finished landing or a `LaunchLandingBuilder`;
  `withCapturedLanding` and its `capturedLanding` outcome field go. Every
  launch record builder already inherits both, and the record's `landing` is
  set from the reporting facts last, so callers keep the same record.
- **Default identities.** Drop `.withId(randomUUID())` and other
  step-relating ids where each case has its own reporting home or machine;
  where cases share one, the builder derives a unique id internally.
  Explicitly different, malformed or absent ids stay.
- **Declared throwaway repositories.** A unit case that needs a repository
  for a production function builds `makeMe.aRepository` with named
  revisions and workspaces through `materializeLocalCheckout`; the
  description names its trunk `base` explicitly when a workspace starts from
  it.
- **Published fixtures belong to the description.** A case that commits and
  pushes fixture files to the project before a launch states them in its
  origin description (`originRepository` with `test.use`) instead of a
  `theWorkspace(…).commitAll(…)` chain and a push.
- **No new wrappers.** Extend MakeMe builders only for a shown need; add
  nothing to `dashboard/test-support` beyond moving an import.

## North Star

[Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
the slices remove a builder method and a re-export, add no wrapper, and
replace local `git` setup with the shared repository builder. Changed backend
specs stay on plain Vitest under
[Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).

## Decisive premises

| Premise | Consuming operation | Observation | Result |
| --- | --- | --- | --- |
| A launch record stated with `withLanding(<captured landing>)` gives the same record as `withCapturedLanding`. | Backend Intent CI comparison, landed history and kept-commits release reading the record. | Scratch `sed` of `.withCapturedLanding(` → `.withLanding(` in `ci-comparison-finality-receipts`, `-unanswered`, `landed-ci-history-comparison-run`, `landed-ci-history-pending` and `review/kept-commits-release`; run with `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- <those specs and the two below>`. 2026-12-01 at 5321cb016. Reverted. | Passed. |
| Completion cases in their own reporting homes need no random attempt id. | Installed reporting and completion admission in `sessions/agent-completion-next-story` and `-later-reports`. | Same scratch run with `.withId(randomUUID())` deleted from both. | 28 of 28 passed in 7 files. |
| A declared repository gives `lostStartArguments` the lost start's pair. | `lostStartArguments` in `launches/execution-start-result.spec.ts`. | Scratch rewrite of its `beforeEach` to `makeMe.aRepository.withRevision("base").withWorkspace("claude/x", { from: "base" }).withUnpublishedRevision("claim")` through `materializeLocalCheckout`, expecting `revisions.base`/`revisions.claim`; same backend command. Without the explicit `withRevision("base")` the builder refused “unknown trunk revision base”. Swapping the expected pair failed. 2026-12-01 at 5321cb016. Reverted. | 7 of 7 passed; discriminates. |
| The E2E origin fixture's named `base` is trunk at a recorded launch. | Dashboard launch through Playwright in `e2e/launches/agent-launch-cursor-model-verification` and `agent-launch-cursor-model`. | Scratch `revision: origin.revision("base")` in both; `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=<tmp> npm run --silent test:e2e -- launches/agent-launch-cursor-model-verification.spec.ts launches/agent-launch-cursor-model.spec.ts`. 2026-12-01 at 5321cb016. Reverted. | 3 tests; strict status passed, 12.1 s. |

Unverified remainder: origins whose description is not the default (queued
or a spec's own) name their revisions differently; each slice's proof runs
the specs it changes.

## Ordered slices

Budget for every slice: 15 active minutes, excluding commands.

### 1. A launch states its landing one way

Type: Behavior
Status: done

Behavior: a done launch stated with `withLanding(<captured landing>)` →
Intent CI comparison finality, landed history, kept-commit release, scope
history and session replay read the same comparison as before, and no
`withCapturedLanding` remains.

- Move `withLanding` to `LaunchOutcomeBuilder`; delete `withCapturedLanding`
  and `capturedLanding`.
- Migrate the five backend specs, `scopeHistoryCollection.ts`,
  `sessionsReplayRecords.ts` and `e2e/intent/intent-ci-comparison-missing-run`.

Proof: those backend specs, every spec importing the two support modules
(`grep -rl` under `dashboard/` and `e2e/`), the E2E spec, and the
Distribution checks in Local verification pass; `grep -rn withCapturedLanding`
finds nothing outside planning records.

Accepted proof at the first increment: 41 backend cases including the
opt-in Sessions replay, one mounted frontend case, 22 strict E2E cases,
nine repository check files, and the native evidence identity check.
The launch outcome resolves the explicit landing using the report's
reference and keeps the revision shorthand as its fallback.
No retired method usages remain. The independent refactor made no edits.
The checkout's Git evidence directory holds `s1-return.md` and its run records.

### 2. Start-origin importers name the installation module

Type: Structure
Status: done

Change: the thirteen importers of `dashboardDeveloper` and the one importer
of `installedStartSkills` through `startOriginPreparation.ts` import those
values from `startOriginInstallation.ts`. Remove both value re-exports.
Behavior preserved: every start origin and story history is built as before.
It enables slice 3's backend start cases to read their support without the
shim.

Proof: lint and `npm run typecheck:dashboard` pass; the backend
`launches/agent-launch-start.spec.ts` and one spec served by each of
`completedStoryHistory.ts` and `storyCiComparisonTakenFixture.ts` pass.

Against `5a835ff16b082ce7f084860b54d40ba02fddf4f1`, full lint and typecheck,
15 Vitest cases for start and completed history, the existing private origin
isolation spec, and one strict E2E CI comparison with a Taken story branch
passed.
The old value import scan was empty. The checkout's Git evidence directory
holds `s2-return.md` and its run records.

### 3. Backend starts begin from named revisions

Type: Behavior
Status: done

Behavior: a backend launch, handoff, model, held or isolated start case
states its recorded revision as the description's named revision → refusals,
handoffs, held starts and establishment answer as today, and trunk-unchanged
checks still observe trunk after the action.

- Apply the setup-or-observation rule in `admitted-session-start`,
  `agent-launch-boundary`, `-claude-handoff`, `-incomplete-reporting-settlement`,
  `-model-boundary`, `-ad-hoc-codex-recovery-boundary`, `-start-codex-recovery`,
  `execution-checkout-start-held`, `-stops`, `isolated-start-before-` and
  `-after-establishment`, `pending-input-continuation`, `ad-hoc-borrowed-start`,
  `admitted-session-competing-claim` (the losing claim stays an action) and
  `support/takenStoryReader.ts`.

Proof: every changed spec and every spec importing `takenStoryReader.ts` pass.

All 59 cases in the 17 selected Node Vitest specs passed with strict status
against `d35be352b4893ec56274db77f5ea19167e2a6a32`. Eight specs now read
their setup from named revisions, including `queued`, the incomplete and
completion-only reporting installs, and the broken formatter. Real
publication, the before/after trunk comparisons, and the visible writer in
`takenStoryReader.ts` continue to read Git. The checkout's Git evidence
directory holds the site map and terminal proof in `s3-return.md`.
The changed files are slice subject specs. A search of the fixture owners
found existing repository description and repair operations, with no
refactor candidate introduced by the spec edits.

### 4. Backend throwaway repositories are declared

Type: Behavior
Status: done

Behavior: a unit case needing a repository for a production function starts
from a declared one → the lost-start pair, the Codex workspace choice across
taken branches and folders, and the released-installation tag read answer as
today; foreign work staged after an interrupted preparation is declared
staged checkout work and Continue still refuses with it unchanged.

- Migrate `execution-start-result` (lost start), `launch-workspace` (Codex
  collisions), `released-installation-tag`, and the staged foreign draft in
  `agent-launch-preparation-continuation-refusal`; its failing hook stays a
  visible action.

Proof: those four specs pass.

All 15 cases passed with strict status against
`9c69c0834e4a6367eca68932734fd885890f7fec`. The collision case creates
three branch tips through shared checkout work so no extra worktree folders
can hide a missed branch slug. The release case materializes a real origin
with trunk and no tag. Continue checks the staged draft addition before
comparing the diff afterward. All changes are in the four subject specs and
reuse existing fixture operations. The checkout's Git evidence directory
holds `s4-return.md` and its run records.

### 5. Completion and session cases relate records without random ids

Type: Behavior
Status: done

Behavior: a completion, follow-up or session case whose attempt, session,
reporting reference and delivery come from builder defaults → receipts,
identity refusals, next-story, quiet recovery, attempt loss, returned closure
and the ad hoc session selection answer as today.

- Migrate `sessions/agent-completion-*`, `support/heldClaudeCompletion.ts`,
  `support/admittedCodexLaunch.ts` and `e2e/sessions/recently-done-sessions-select-ad-hoc`
  (its `reference` and `writeAt` fixture). Keep deliberately different ids
  explicit, such as the unknown launch in `agent-completion-identity` and
  the absent publications in `follow-up-published-session-admission`.

Proof: the changed backend specs, every spec importing the two support
modules, and the E2E spec pass; `git grep -n "randomUUID()"` under the
changed files shows only deliberate differences.

Completion and session fixtures use the fixed attempt default in isolated
homes and allocate separate identities in the builder when launches share
a store. The accepted attempt fills its reporting reference before the
kept launch and installed report consume that context. The Recently done
fixture declares the implementation file alongside the worktree's other
files. The completion gate selected 37 backend cases, the capture and
replay gate selected 34, and three E2E journeys passed with strict status.
The explicit fresh delivery and the temporary message filename remain
intentional uses of randomness.

The retained-landing sibling landed at `284265540c1ebc896ab4e82c79ef0e92cd13b257`.
This slice preserves that sibling's optional published story identity in
`AcceptedAttemptBuilder`. Eight focused cases passed with strict status
in a detached checkout combining that trunk with the execution changes.
That run exercised the sibling's unchanged retained-landing refusal and
shared-checkout specs alongside this slice's returned closure. The
checkout's Git evidence directory holds `s5-return.md` and its run records.

### 6. E2E launches begin from named revisions

Type: Behavior
Status: done

Behavior: a dashboard launch case states its recorded launch revision as the
named revision → model, effort, attachment, base CI, trust, orphan,
publication-receipt and reconciliation-refusal answers are unchanged.

- Apply the setup-or-observation rule across `e2e/launches/`:
  `agent-launch-ad-hoc-cursor-split-screen`, `-base-ci`, `-codex-effort`,
  `-codex-model`, `-cursor-model-effort`, `-cursor-model-verification`,
  `-cursor-model`, `-preparation-codex-recovery`, `-preparation-kept`,
  `-publication-receipt-failure`, `-second-server-orphan`,
  `-story-attachments`, `-start-dependencies`, `-codex-recovery`,
  `cursor-startup-trust` and `responsive-session-reconciliation-refusals`.
- The candidate audit also found setup inputs in
  `agent-launch-ad-hoc-attachments-cursor`, `agent-launch-ad-hoc-cursor`,
  `agent-launch-preparation-codex`, `agent-launch-preparation-cursor`,
  `agent-launch-start-codex`, `agent-launch-start-cursor`,
  `responsive-session-reconciliation-completed` and
  `responsive-session-reconciliation`. Use the named revision for the setup
  in that same family. Keep independently sampled before/after trunk values
  where the assertion compares them.

Proof: those E2E specs pass with strict status.

All 40 cases in the 24 selected E2E files passed with strict status
against `7a88bd6701aa7ce10b956990ddd4bd9737033ce3`. Setup in 22 specs
names the declared revision, including Codex recovery's `queued` and
card startup's `changed review`. The base CI and reconciliation refusal
specs read revisions around real publications and required no change.
The checkout's Git evidence directory holds `s6-return.md` and the
strict record. The subject spec edits reuse the existing revision
reader and preserve their actions and assertions.

### 7. E2E sessions and terminals begin from declared state

Type: Behavior
Status: done

Behavior: a session or terminal case states its launch revision as the
named revision and its published fixture backlog in its origin description →
completion, review cue, cursor recovery wait and the terminal pages answer as
today.

- Migrate `e2e/sessions/agent-completion-execution`, `-cursor`,
  `recently-done-sessions-review-cue-ad-hoc`, `cursor-session-recovery-wait`,
  `e2e/terminals/agent-terminal-cursor-launch-page`, `-cursor-trust-page`,
  `-cursor-page` and `agent-launch-ad-hoc-terminal` (its scrollable backlog
  moves from a commit-and-push chain into the description).
- Record a before and after comparison under ADR 0010 for
  `execution-start-result`'s lost start and `agent-launch-ad-hoc-terminal`'s
  scrollable backlog: construction lines, hidden steps and focused runtime,
  measured relatively under load.
- Check the original candidate roots for launch or session residue this
  plan missed; migrate it here or name it for the runtime and observation
  sibling.

Proof: those E2E specs pass with strict status; lint and the dashboard
typecheck pass.

The scrollable Board declares its backlog in the installed origin fixture.
The launch still observes an interior scroll position and holds it after
terminal attach and keyboard input. The adjacent close and reopen cases
use their original catalog fixture. The candidate audit also migrated the
initial attention-restart publication and the expired-attempt pruning
repository. Two borrowed-checkout cases keep their live reads after
`recordStarts` publishes its per-machine installation revision.

The corrected E2E gate passed 16 cases in eleven files with strict status.
The pruning gate passed both cases. Full lint and dashboard typecheck
passed after a layout-only correction. The checkout's Git evidence
directory holds `s7-return.md`, the initial failure evidence, and the
terminal records.

## Execution context

- Story Branch Mode, publisher `dashboard-territory.local-open-dough`, assigned
  agent Mihiro-chan. The Dashboard established the Take before execution.
- Owned checkout `/Users/terryyin/git/open-dough/.worktrees/declare-launch-and-session-repository-state-thro`,
  branch `codex/declare-launch-and-session-repository-state-thro`, starting
  revision `4ad5bb64c58ca2c4f425e65f663bb8fa35386c4f`. Integration checkout
  `/Users/terryyin/git/open-dough`.
- The remote execution branch on `origin` accepted the Take at
  `54aaaffdcce6afda804677435c36c20469a3e33f`. The authorized integration
  target for closure is `origin/main`.
- Checkout readiness passed with `node scripts/setup-native.mjs npm` and
  `npm run typecheck:dashboard` on Node 24.21.0, with AC power and
  `caffeinate -s -i`.
- GitHub Actions `ci.yml` (CI), Codex coordinator `mihiro-seed353-launch`,
  observer directory `/tmp/dough-ci-501/watch-kn1IjM`, process 91547,
  shell session 96805, yielded cell `g286:10`. Trunk CI for the Take is
  unobserved by this coordinator.
- Story-branch CI passed on slices 1 and 2 in runs 46650877165 and
  46652377807. The slice 3 run 46653885550 was cancelled at the same
  timestamp that its descendant slice 4 run 46655005210 entered the
  branch concurrency queue. The workflow cancels superseded push runs.
- Slice 4's run 46655005210 exposed a frontend reconciliation test race.
  The test now observes failed-read retirement before advancing the retry
  clock. The forced-ordering check and all four focused cases passed.
  Managed repair `5433a956c91b6ad28f80dbd104a5a8a22d19d40c` was accepted,
  and the saved slice 5 changes were restored through the original stash
  record. The repaired frontend job passed in run 46658443371 before
  slice 5's descendant run 46659799710 superseded that workflow.
  See [diagnosis](diagnosis-session-reconciliation.md).

## ADR 0010 comparison

The beneficiary is the maintainer reading or changing a fixture. Keep the
declaration when it makes the initial repository state easier to read while
preserving the real action, distinguishing assertions, and fixture isolation.
Count case-local setup and expectation-building lines, including any helper
that only builds that scenario. Describe the Git steps the reader previously
had to infer and those the shared materializer still performs.

Measure the same two lost-start argument cases before and after slice 4 and
the scrollable Board terminal case before and after slice 7, one focused run
per side. Capture each case's duration, the runner's terminal duration, and
local load at launch, on the same Mac with the same worker limits. These
samples can expose a large cost or change in selection. Different concurrent
work and cache state limit a timing conclusion. Readability is the intended
gain under [ADR 0010, Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md).

The lost-start fixture moved from 16 to 18 nonblank setup and lifecycle
lines. Both expected revision inputs now name their declaration, displacing
two Git reads. Five other local Git calls became a description of the
`base` and the unpublished `claim` on `claude/x`. The shared materializer
handles Git setup, copy, and cleanup. Both cases passed before and after.
Their durations were 62 and 45 ms before, and 146 and 127 ms after.
Terminal runner time moved from 4.350 s to 1.400 s at respective loads of
8.55 / 8.48 / 8.07 and 5.24 / 6.67 / 7.36. The one-run samples show the
case-local materialization cost and give mixed timing evidence. The
maintainer can read the Git relationship directly from the test.

The scrollable backlog moved from 25 to 16 nonblank construction lines.
The origin fixture now writes the Ready-story backlog, seeds and plans
from the same queued entries that supply the expected titles. Its
materializer owns commit and origin setup. The test no longer contains
the mutable-workspace construction or push. The focused terminal case
passed in 7.485 s before and 3.768 s after. Total runner times were
17.216 s and 5.820 s at respective loads of 8.82 / 8.90 / 8.53 and
9.46 / 9.43 / 8.86. This one pair is exploratory. The shorter declaration
and unchanged scroll, launch, and terminal assertions establish the
maintainability gain.

## Concern review

Refinement was not needed: each slice owns one family and one proof loop,
slice 2 is the only Structure and precedes the backend start family that
reads the support it touches, and no interim behavior spans slices. No
slice-specific concern remains.

## Local verification

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Keep default test timeouts; never use `test.slow()`.

- **Backend specs:** `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- <paths>`.
- **E2E specs:** `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=<tmp> npm run --silent test:e2e -- <paths relative to e2e/>`.
- **Lint and typecheck:** `npm run lint` and `npm run typecheck:dashboard`.

Slice 1 changes `Distribution/tests/support`, which distributed and native
consumers load. Run `PATH=/opt/homebrew/bin:$PATH bash scripts/test.sh Distribution/tests/support/repository-*.test.mjs`
and the native import-closure check
(`Distribution/evaluation/tests/native-harness/native-evidence-identity.sh`)
in that slice.

Run long local gates from a fully awake macOS machine on AC power under
`caffeinate -s -i`.

## Execution review

The completed slice range runs from `5a835ff16` through `3b3cba1a0` and
includes the owned CI repair `5433a956c`. It changes test construction,
test support, the repaired frontend assertion's timing, and the planning
records. The focused backend cases observe returned starts, refusals,
and durable reports. The E2E cases retain real installed launches,
fresh publication reads, and terminal and session interactions. The two
ADR 0010 comparisons support making fixture relationships explicit.
The samples do not establish a timing target. No correction is warranted
by the observed product results. The selected process review continues
in wrap-up with the intent coverage result.

## Execution complete

Product advice: no change
