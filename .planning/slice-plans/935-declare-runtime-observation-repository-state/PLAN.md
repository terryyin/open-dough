# Declare runtime and observation repository state through MakeMe

**Identity:** SEED-353#declare-runtime-observation-repository-state
**Source:** [Declare runtime and observation repository state through MakeMe](../../seeds/SEED-353-declarative-git-test-state.md#declare-runtime-observation-repository-state)

## Goal and scope

A developer reads each runtime, publication, Git-file identity and
private-copy case from its declared repository: named trunk revisions, the
branches pointing at them, and the checkout and worktree production reads.
`publishCommittedFiles` goes, leaving `publishCommittedFileHistory` as the
one file publisher. The synchronous published-origin answerer
(`commitPublishedOrigin`, `publishes` without a revision) stays, as the
seed's Excluded list records. The seed's Scope, stays-visible list and Excluded
list bound the work. The Intent and review residue belongs to
[its own sibling](../../seeds/SEED-353-declarative-git-test-state.md#declare-intent-review-repository-state),
and the published-main fixture, transport gates and release installs stay
harness. No production change and no speedup promise.

## Current decisions

- **Setup or observation, per site.** A ref move, commit or `rev-parse`
  before the first read, made only to state the starting repository, becomes
  part of the description. A move after the server observed, a racing
  writer, a deletion, a corruption or a read asserting a result stays a
  visible action. The executor judges each site by that rule.
- **Branch heads belong to the description.** The repository builder states
  which branch points at which named revision, including the trunk branch at
  an earlier revision than the last declared one. The materializer writes
  those refs into the template, so every copy has them.
  `publishCommittedFileHistory` states its trunk and `branches` through the
  same facts instead of `publishBranch` after materializing.
- **Committer is a stated fact.** Published fixture commits that a case
  credits (for example the Taken card's credited human) declare
  `author`/`committer` `Fixture Committer` on their revisions. The builder's
  default identity would show `Integration Checkout`.
- **Ancestors are named revisions.** A publication's earlier trunk history
  (`trunkCiAncestry` in `intentCiStatusPage`) becomes declared revisions with
  their messages; SHAs come from the materialized `revisions`.
- **Awaiting publication.** `publishCommittedFileHistory` is asynchronous. A
  synchronous helper that published through `publishCommittedFiles` becomes
  async and its callers await it.
- **No new wrappers.** Extend only `RepositoryBuilder` and its materializer
  for a shown need. Add nothing to `dashboard/test-support`; delete the
  replaced functions with their last caller.
- **Overlap with the launch and session sibling.** That sibling is Taken
  (plan 933). Before each slice, check `git log origin/main` for the files
  the slice touches and rebase onto trunk changes first.

## North Star

[Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
the slices remove a second history builder and add no wrapper. Changed
backend specs stay on plain Vitest under
[Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
[ADR 0002's direct domain mapping](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution):
cases name the revisions and branches they mean.

## Decisive premises

| Premise | Consuming operation | Observation | Result |
| --- | --- | --- | --- |
| A Taken-card publication declared through `publishCommittedFileHistory` serves the same board as `publishCommittedFiles`. | Dashboard board read through Playwright in `e2e/stories/taken-agent-profile.spec.ts`. | Scratch replacement of its `publishCommittedFiles` with `await publishCommittedFileHistory(page, makeMe.aRepository.withRevision("published", { backlog: null, files }).please(), { repository, trunk: "published", afterGitHubStops })`. Run with `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=<tmp> npm run --silent test:e2e -- stories/taken-agent-profile.spec.ts`, 2026-12-01 at f08a8e945, then reverted. | Without a declared committer it failed (“Integration Checkout” for “Fixture Committer”). With `author` and `committer` `Fixture Committer` it passed strict, in 8.5 s. |
| The Git-file identity cases hold on a declared checkout and worktree. | `gitFilesIdentity` in `dashboard/backend-tests/observation/git-files-identity.spec.ts`. | Scratch `checkoutWithWorktree` as `materializeRepository(makeMe.aRepository.withRevision("one", { files: { "file.txt": "one\n" } }).withWorkspace("claude/a", { from: "one", checkoutIdentity }))`, with `integration`/`execution` as checkout and worktree. Run with `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- observation/git-files-identity.spec.ts`, 2026-12-01 at f08a8e945, then reverted. | Without `checkoutIdentity`, `git config --worktree` failed (no `extensions.worktreeConfig`). With it, 11 of 11 passed. |
| Moving `publishCommittedFiles` callers to the asynchronous publisher reaches a bounded set of synchronous helpers. | `npm run --silent typecheck:dashboard` over every `publishCommittedFiles(` caller. | Scratch `await` before each call, typecheck, 2026-12-01 at f08a8e945, reverted. The same scratch over `publishes(` (47 files) gave 16 errors including `fakeGitHub.serve` (96 importers) and `seededProjectPublications` (140), which is why the seed excludes that answerer. | 6 TS1308 errors: `intentCiStatusPage` (21 importers), `localTakenSessions` (3), `publishIntentProject` (2), `recentlyDoneSelectionJourney` (2, two sites) and `e2e/observation/authenticated-project-observation`. Slice 4 owns the four helpers and their importers. |
| Refs written while the template is built reach every copy. | `materializeRepository` copies, read by the dashboard's Git reads in slice 1's specs. | Read `copyTemplate` in `Distribution/tests/support/repository-fixture.mjs`: `cpSync(root, fixture, { recursive: true })` copies the whole template, then rewrites only the remote URL and worktree `gitdir` paths. | Proxy, settled: refs under `remote.git/refs` are copied as is, like the objects that `publishBranch` already points them at. The template key is the description, so declared branches separate templates. |

Unverified remainder: the trunk-at-earlier-revision shape in slice 1 is new
builder behavior, so its own Distribution tests prove it.

## Ordered slices

Budget for every slice: 15 active minutes, excluding commands.

### 1. Branch heads are declared

Type: Behavior
Status: done

Behavior: an origin declared with `main` at `trunk` and story branches at
named revisions → board branch claims, branch read boundaries, pin retention
and the read-HTTP trunk answer as today, and later moves stay visible
actions.

- Extend `RepositoryBuilder` and its materializer to state branch heads
  (trunk included), with Distribution tests that cover the new fact.
- Migrate the arrangement `publishBranch`/`publishMain`/push sites in
  `observation/verified-board-branch-claims`, `authenticated-branch-read-boundary`,
  `authenticated-branch-pin-retention`, `authenticated-read-http`, the
  `runtime/committed-origin-*` specs, and `publishCommittedFileHistory`'s own
  trunk and `branches`. `authenticated-read-verified-branches` stays: it is
  on the legacy runner, owned by SEED-413's shared GitHub reads story.

Proof: the changed backend specs and every spec importing
`committedFiles.ts` through `publishCommittedFileHistory` (`grep -rl`) pass.
`PATH=/opt/homebrew/bin:$PATH bash scripts/test.sh Distribution/tests/support/repository-*.test.mjs`
and `Distribution/evaluation/tests/native-harness/native-evidence-identity.sh`
pass.

Result: `RepositoryBuilder.withBranch(branch, at)` states heads; the
materializer pushes each from the integration checkout (`push --force`), because
an `update-ref` in the origin lacks objects for a head off the trunk's history
(pin-retention's `rewritten`). Declared branches need an origin, so
`materializeLocalCheckout` refuses them; slice 2 extends it if it needs local
heads. The `runtime/committed-origin-*` specs had no ref sites (they mock
`commitOf`). Moves after observation, rewrites, deletions and
`moveTrunk`/`moveBranch` stayed visible. Proof passed at 118e42a3b plus the
slice's changes: lint, `typecheck:dashboard`, the six backend specs, the
repository support tests, `native-evidence-identity.sh`, and the 51 E2E specs
that reach `publishCommittedFileHistory` (strict, first attempt). Other builder
users are unaffected: without `branches` the description and materialization
are unchanged.

### 2. The Git-file identity checkout is declared

Type: Behavior
Status: done

Behavior: a declared checkout with worktree `claude/a` (its own identity
declared) at `one` → author config, worktree commits, trunk advance,
`pack-refs`, switch, worktree add and removal still change the identity;
unchanged checkouts, new files and index refreshes still keep it.

- Replace `checkoutWithWorktree`'s script. State the advancing-trunk case's
  pre-`held` commit through slice 1's branch heads, or keep it visible when
  the remote-tracking ref cannot be stated. The fresh `git init` whose
  recency one case observes stays.

Proof: `observation/git-files-identity.spec.ts` passes.

Result: the checkout and worktree are `materializeRepository` of `one` with
workspace `claude/a` and its identity. The advancing-trunk case declares `two`
with `main` at `one`. The switch case's `git branch claude/b` stays a visible
step: the builder declares only origin heads, and an origin `claude/b` would
make `switch` create a local ref as well as move HEAD. 11 of 11 passed with
authored lint.

### 3. Fed-back inputs read named revisions

Type: Behavior
Status: done

Behavior: an installed catalog project and the served base CI answer the
declared revision without asking Git for a URL or ref. A pin planted in a
private review copy before a read is declared when the builder can state
it; otherwise it stays visible arrangement. Corruption stays the action.

- Migrate `installedCatalogPublication.ts` (`remote get-url`,
  `rev-parse refs/heads/<ref>`) and `support/serveOriginBaseCi.ts`, plus the
  planted fetch in `intent/authenticated-read-intent-candidates`,
  `-file-at` and `-locations-problems`.

Proof: the three Intent specs, every spec importing the two support modules,
and lint pass.

Result: `serveInstalledCatalogProject` takes the origin path and trunk from
`catalogOrigin`. The catalog keeps its materialized revisions beside the bare
origin through `startOriginPreparation`'s `keepRevisions`/`keptRevisions`, the
same store prepared start origins use. The premise for `serveOriginBaseCi` was
false: it answers origin `main` on every call while journeys publish Takes and
revisions, so it is a live read, not starting state, and stays. The Intent
specs' planted fetch writes into the dashboard's private review copy after the
server created it; the builder cannot state it, so it stays visible. Proof:
lint, `typecheck:dashboard`, the 13 E2E importers of the two catalog modules
(26 of 26, strict) after the refactor pass, and the three Intent specs (18 of
18).

### 4. Support publications are declared histories

Type: Behavior
Status: done

Behavior: the agent-roster, Intent project, Intent CI status, local Taken
session and recently-done selection publications state their files,
ancestors and committer in a repository description → their boards, Intent
CI status (with `trunkCiAncestry` as named revisions) and selections answer
as today.

- Move `agentRosterRecords`, `publishIntentProject`, `intentCiStatusPage`,
  `localTakenSessions` and `recentlyDoneSelectionJourney` from
  `publishCommittedFiles` to `publishCommittedFileHistory`; the four helpers
  that turn async are awaited by their importers (`typecheck:dashboard`
  names them).

Proof: `npm run typecheck:dashboard` passes, and every spec importing those
five modules passes.

Result: the five helpers declare their publications through
`withCheckoutIdentity(fixtureCommitter)` and `publishCommittedFileHistory`;
`trunkCiAncestry` is the named revisions `login` → `docs` → `published`.
Doughnut's roster `serveCommitted` stays (excluded answerer). The ripple was
wider than the premise's six sites: four openers (`openJudgedCiStatus`,
`openFailedRun`, `openIntent`, `publishDoughnutCasePosition`) take
`afterGitHubStops`, and 21 E2E specs await them. The migrated publications no
longer run `publishCommittedFiles`' `expectServedHomesReach` fixture
self-check; routing is unchanged. Residue for slice 6: `judged` in
`support/trunkCiAnswers.ts` still comes from `ancestorRevisions` (excluded
answerer) and matches the materialized `login` only because the commits are
byte-identical. Proof: lint, typecheck and the 70 E2E specs the consumer trace
selected (115 tests, strict); after the refactor pass, a representative spec per
helper (11 of 11).

### 5. E2E publications are declared histories

Type: Behavior
Status: done

Behavior: each remaining `publishCommittedFiles` caller states its
publication as a declared history → stories, sessions, navigation, Intent
gaps and observation pages answer as today. `publishCommittedFiles` is gone.

- Migrate `e2e/stories/{recently-done-stories,recently-done-follow-up,nerds-cartoon-portrait,taken-agent-profile}`,
  `e2e/sessions/{recently-done-returned-sessions,session-column-membership,recently-done-story-sessions-expired}`,
  `e2e/terminals/agent-terminal-touch`, `e2e/navigation/development-intent-history`,
  `e2e/intent/intent-ci-status-story-gaps`, and
  `e2e/observation/{reopened-project-reads,authenticated-project-observation}`.
  Then delete `publishCommittedFiles`.

Proof: those E2E specs pass with strict status;
`grep -rn publishCommittedFiles dashboard e2e` finds nothing.

Result: the 12 specs declare their publications and `publishCommittedFiles`
is deleted with its `publishedOrigin.ts` re-export. recently-done-stories'
record-gap steps republish after the server observed, so each stays a visible
`publishDoneFiles` action. The refactor pass split the record-gap and
follow-up-notes tests into `recently-done-record-gaps.spec.ts` and
`recently-done-follow-up-notes.spec.ts` to stay under the file-size limit.
Proof: the 12 specs (20 of 20, strict), then the five refactored specs (6 of
6, strict); the grep finds nothing. For slice 6: `recentlyDoneRecords.publishedFiles(facts)`
turns revision facts into a file map that about six specs wrap back into a
`withRevision`; declaring the facts directly would remove that round trip.

### 6. Construction is compared and the residue checked

Type: Behavior
Status: done

Behavior: a developer reading the representative cases sees the declared
repository and the visible actions. The ADR 0010 comparison shows whether
the change is an improvement.

- Record before and after for `verified-board-branch-claims`,
  `git-files-identity` and `taken-agent-profile`: construction lines, hidden
  steps, and focused runtime measured relatively under load.
- Recheck the seed's original roots for runtime, publication, Git-file or
  private-copy residue this plan missed. Migrate it here, or name it for the
  Intent and review sibling. A legacy-runner spec waits for its SEED-413
  conversion.

Proof: the comparison is recorded in this plan. Lint, the dashboard
typecheck and the specs that any residue change touches pass.

Result: each representative case now reads its repository from one
description; the Git steps left are the observed actions. Runtime is unchanged
within noise (after/before about 1.0, both worktrees alternated at load 5.5–6.4,
first round discarded as warm-up). By ADR 0010 this is an improvement: the hidden
steps are gone, construction is no longer, and runtime is neutral.

| Spec | Construction before → after | Hidden steps before → after | Runtime after/before (rounds 2, 3) |
| --- | --- | --- | --- |
| `verified-board-branch-claims` | builder + 3 `publishBranch` → 3 `withBranch` in the description | 3 → 0 | backend pair 1.03, 1.03 |
| `git-files-identity` | 14-line init/commit/`update-ref`/worktree script + 9-line empty commit → 20-line declared revision and workspace | 8 (advancing trunk: 9) → 0 | (same backend pair) |
| `taken-agent-profile` | 4-line `publishCommittedFiles` (helper-made commit, ref, committer) → 11-line declared history | 3 → 0 | 0.94, 1.06 |

Residue: `authenticated-read-verified-branches` still sets `main` and
`story/one` with `publishBranch` before its first read in the advance-race
case. It stays for SEED-413's shared GitHub reads story, which moves it off the
legacy runner; `withBranch` states those heads then. The `publishBranch` calls in
`branch-pin-retention` and `branch-read-boundary` move heads after
observation, so they stay visible actions. The `rev-parse` blob lookups in
`read-record-failures` and `retained-answers-heard` find the object to
corrupt, so they stay. `production-deployment` mocks `rev-parse` and runs no
Git. `judged` in `support/trunkCiAnswers.ts` stays: it comes from the excluded
`ancestorRevisions` answerer. `recentlyDoneRecords.publishedFiles(facts)` stays
open: removing its round trip means exporting `queuedBacklog` and editing four
E2E specs and `recentlyDoneProgressive`. That was too large for this slice's
clock. The remaining test-support and E2E `rev-parse`/`push`/`update-ref`
sites are landing, launch, review and Intent flows; they go to the Intent and
review sibling or SEED-413.

## Execution complete

Product advice: the runtime, publication, Git-file identity and private-copy
cases now read their starting repository from one description, with
`publishCommittedFileHistory` as the one file publisher; the ADR 0010
comparison is an improvement at neutral runtime. When the Intent and review
sibling is refined, fold in the `recentlyDoneRecords.publishedFiles(facts)`
round trip (export the backlog and declare the facts directly in about six
specs and `recentlyDoneProgressive`) and the landing, launch and review
`rev-parse`/`push`/`update-ref` residue. `authenticated-read-verified-branches`
gains `withBranch` heads with SEED-413's shared GitHub reads story.

## Concern review

Refinement was not needed. Each slice owns one family and one proof loop.
Slice 1's builder extension comes before slice 2, which may use it. Slice 4
moves the support helpers before slice 5 deletes `publishCommittedFiles`. A
first draft's slice for an asynchronous `publishes` was removed: the scratch
typecheck showed its ripple through `fakeGitHub.serve` and
`seededProjectPublications`, and the seed now excludes that answerer. Slice
4's ripple is bounded by the observed six synchronous sites. No
slice-specific concern remains.

## Local verification

Follow the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Keep default test timeouts; never use `test.slow()`.

- **Backend specs:** `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- <paths>`.
- **E2E specs:** `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=<tmp> npm run --silent test:e2e -- <paths relative to e2e/>`.
- **Lint and typecheck:** `npm run lint` and `npm run typecheck:dashboard`.

Slice 1 changes `Distribution/tests/support`, which distributed and native
consumers load, so that slice runs the repository support tests and the
native import-closure check it names.

Run long local gates from a fully awake macOS machine on AC power under
`caffeinate -s -i`.
