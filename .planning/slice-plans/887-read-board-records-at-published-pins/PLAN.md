# Read Board records at their published pins

**Source:** [SEED-430](../../seeds/SEED-430-read-published-project-data-from-local-git.md#read-board-records-at-published-pins)

**Identity:** SEED-430#read-board-records-at-published-pins

**Split from:** SEED-430#follow-published-progress-from-local-git
([plan 823](https://github.com/terryyin/open-dough/blob/00f50db1827d870ecd899ba2e3cde097f7c38300/.planning/slice-plans/823-follow-published-progress-from-local-git/PLAN.md)) on
2026-11-27: its former slice 6, slice 5's pin retention, and slice 8.

## Goal and scope

A developer opens the Board's published records with the execution checkout
absent or behind, and they are read from the Board's Review repository at the
revision the Board shows, with no GitHub API calls. The seed's Scope, Scope
limits and Key examples are the complete story. Its material exclusions are
path commit times, profile addition and attribution, Intent reads, avatars,
CI inputs, and feedback maintenance. Those stay on their GitHub readers until
[SEED-434](../../seeds/SEED-434-browse-published-intent-from-local-git.md#browse-published-intent-from-local-git),
[SEED-435](../../seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git)
and [SEED-436](../../seeds/SEED-436-check-feedback-maintenance-from-local-git.md#check-feedback-maintenance-from-local-git)
move them.

## Architecture

- [North Star: share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads):
  record reads use the Review repository objects that the Board's verified
  check already fetched, and they stay pinned. This story adds no remote Git
  operation and no second resolver.
- [North Star: make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [plain Vitest for backend tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  new and rewritten proofs are Node Vitest cases. They use real origins and the
  production `verifiedOriginTrunk` check, as
  [authenticated-branch-read-boundary.spec.ts](../../../dashboard/backend-tests/observation/authenticated-branch-read-boundary.spec.ts)
  and [verifiedOriginTrunkCase.ts](../../../dashboard/backend-tests/review/verifiedOriginTrunkCase.ts)
  already do. Add no test-support wrapper. Test data comes from MakeMe
  repository builders.
- Apply [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  and [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md),
  as the seed directs.

## Current decisions

- **PFE.** Reuse [`PinnedTexts`](../../../dashboard/server/pinnedTexts.ts) as
  the one seam: its `reader`, `lister`, and `blobReader` serve every Board
  record kind (backlog, reachable stories, plans, requests, documents, agent
  profiles, Done catalog and bodies, published sessions, and branch reads at
  remembered heads). Read through the existing Git tree rules in
  [`gitTreeFiles.ts`](../../../dashboard/server/gitTreeFiles.ts) (`textAtTree`
  separates absent from unavailable) in
  [`reviewRepositoryPath(source)`](../../../dashboard/server/reviewRepositoryStorage.ts).
  Keep the admission predicates in
  [reachable paths](../../../dashboard/server/reachablePaths.ts),
  [branch reachability](../../../dashboard/server/branchReachability.ts),
  [records beside the backlog](../../../dashboard/server/recordsBesideBacklog.ts),
  and [`BranchHeads`](../../../dashboard/server/branchHeads.ts) unchanged.
- An absent path at the pin keeps today's not-found outcome. An unreadable,
  corrupt or non-text object is a failure, never missing.
- Local record reads need no unchanged-record comparison. `reader`, `lister`,
  and `blobReader` drop `recalledOrUnchanged` for plain recall at the
  revision. `committer` and `adder` keep the GitHub comparison
  (`touchedBetweenViaGh`) until SEED-434 moves them.
- `PinnedTexts` keeps one GitHub text and listing reader for the reads
  other stories own. These are `namedRevisionText` for
  [feedback maintenance](../../../dashboard/server/feedbackMaintenanceReview.ts)
  (SEED-436), and the Intent operations: `intent-locations-at`,
  `intent-candidates-at`, and a `file-at` admitted only by Intent location
  selection in `performPinnedFileRead` (SEED-434, whose proof
  [plan 865](../865-prove-published-intent-evidence-on-vitest/PLAN.md)
  builds on). The local record reader serves every path the Board's records
  admit. The Intent specs therefore stay as they are.
- Follow-up admission reads the Taken membership at a fresh verified Board
  revision from the boundary's `SharedVerifiedOriginTrunk` within the
  admission bound. It no longer reads at a `resolveRevisionViaGh` revision,
  whose objects need not be local. A Done follow-up keeps reading at its
  displayed revision.
- Pin retention: each head `BranchHeads` remembers is kept reachable in the
  Review repository by an Open Dough ref named by its commit. The ref is
  dropped when `BranchHeads` evicts the head. Admission still comes only from
  `BranchHeads`. A local object for an unremembered revision stays refused.
- Containment: `git merge-base --is-ancestor <accepted> <shown>` in the
  Review repository. The shown revision must be the verified one already
  admitted. An accepted commit absent from the local repository is not
  contained, because the Review repository holds full, non-shallow history
  of the verified revision. Any other Git failure is a read failure.
  `comparisonViaGh` moves to its last caller,
  [`commitsBetween.ts`](../../../dashboard/server/commitsBetween.ts).
- The GitHub contents, listing and tree readers stay for those SEED-434 and
  SEED-436 callers. This story retires none of them.
- Expected edits stay under the 250-line check.
  [`pinnedMemo.ts`](../../../dashboard/server/pinnedMemo.ts) (247) and
  [`verifiedOriginTrunk.ts`](../../../dashboard/server/verifiedOriginTrunk.ts)
  (250) are at the edge. Put the new local reader and the pin refs in their
  own modules, not in those files.
- Apply the shared
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Premises

| Consuming operation | Observation | Result | Remainder |
| --- | --- | --- | --- |
| Local objects at the shown pin (slices 3–5) | Plan 823 resolution at `57d07d1a2`. At `f9a90b64e`: `env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u NO_COLOR -u FORCE_COLOR caffeinate -s -i npm run test:dashboard:backend -- authenticated-branch-read-boundary.spec.ts verified-origin-trunk.spec.ts` (3 files, 14 passed), and `authenticated-read-verified-branches.spec.ts` (3 passed, proof record), under load ~13. | The verified check fetches trunk into `refs/open-dough/board/<ref>` and watched heads into `refs/open-dough/board-stories/<hash>` with full history. Branch plans already read at heads that Git verified. | None. |
| Board record reads reach `PinnedTexts` (slices 1–4) | `performedRead.ts`, `performedBranchRead.ts`, `listedRecordsRead.ts`, `doneCatalogRead.ts`, `publishedSessionsRead.ts`, and `followUpStory.ts` at `f9a90b64e`. A scratch switch of the `readFile` and `listDirectory` defaults to Review-repository Git, run with the full backend group, then reverted: `env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u NO_COLOR -u FORCE_COLOR caffeinate -s -i npm run test:dashboard:backend` (Homebrew bash 5, proof record) at `f9a90b64e` under load ~20. | 1,905 Vitest and most Playwright cases passed. The failures grouped into two consumer sets. (a) `gh` failure mechanics that use a contents read as their vehicle: `authenticated-read-{diagnostics,diagnostics-bounds,incident-record*,shared-failures,shared-waiters,shared-requests,subprocess-lifecycle,turns,owned-bound,owned-close,owned-lifetime,plugin-hooks,http,server-timing}` and `shared-request-owner{,-peer}-node`. (b) Record reads: `authenticated-read-{boundary,done-catalog,done-catalog-gaps,listed-records,verified-branches,profile-addition}`, `authenticated-branch-read-boundary`, `authenticated-avatar`, and `authenticated-read-agent-settings`. The Intent specs (`authenticated-read-intent-*`) and feedback-maintenance specs also failed, but only because the scratch switched the readers this plan keeps on GitHub for SEED-434 and SEED-436. | Baseline failures at this load were not separated. Execution's first full run classifies any outside these sets under the failure policy. |
| Vitest proof route (all slices) | Same runs as row 1. | The real-origin Vitest cases run locally with no GitHub, and count upload-pack calls. Fake GitHub `calls` and the mocked `runGh` count API calls. | None. |
| Containment from local history (slice 6) | `verifiedOriginTrunk.ts` and `gitTargetFetch.ts` at `f9a90b64e` pass no `--depth` or `--filter`. | Fetches are complete, so absence from local history means the commit is not contained. | None. |

## Outside-in proof

Each key example maps to Node Vitest cases. They publish a real origin, run
the production verified check into a fixture HOME's Review repository, and
then delete or leave absent the execution checkout. Each case asserts zero
mocked `runGh` and fake-GitHub calls and zero upload-pack calls after the
check.

## Ordered slices

The scratch run sets the order. Two Structure slices first move the tests
that consume the GitHub contents read off it, while GitHub still answers.
The Behavior switch then changes only the record outcomes and adds the
zero-call assertions.

### 1. Exercise `gh` failure handling through a read that stays on GitHub

Type: Structure
Status: done
Internal change: consumer set (a) keeps every assertion about failure
wording, rate limits, waits, ownership, diagnostics, incident records, and
timing. Their vehicle changes from a contents read to the `commit-time-at`
read, which stays on GitHub (SEED-434). The HTTP, server-timing and
plugin-hook cases that only need some answered read use the same vehicle.
External behavior: unchanged.
Enables: slice 3.
Proof: set (a) passes unchanged in outcome, at the focused-spec level.

Accepted proof: 82 cases across 29 focused backend specs passed on their
first attempts. The independent refactor reran the seven affected timeout,
close and request-turn cases successfully. Real origins verify the pinned
backlog before provider holds, and an Intent-only file and its last commit
time preserve the same-path distinction between upstream operations.
The short product timeout fixtures use two seconds so verification can
complete before the held GitHub read. The complete backend gate remains in
slice 3. Worktree evidence: `slice1-final.json`, `slice1-refactor.json`,
and `slice1-return.md` under Git's `open-dough/evidence` path.

CI repair for published `44e861b6f2da29ca612cc50bd9ecf0d61ae045e1`: the Settings terminal
journey now waits for native startup using the existing page object before
checking screen text. The controlled pre-fix case failed at the five-second
prompt expectation. The repaired case passed with the same held startup and
with ordinary startup, preserving one attach and terminal context across
Settings. The repair touches one scenario and reuses its page helpers, so
no separate refactor was needed. See [diagnosis](./diagnosis-e2e-settings-attach.md).

### 2. Publish record specs through real origins

Type: Structure
Status: done
Internal change: consumer set (b) sets up the read's revision with a real
MakeMe origin and the production verified check, not hand-shaped `gh`
contents answers. GitHub still answers the read. Cases about GitHub refusals
of those reads move to their local equivalents in slice 3. The avatar and
profile-addition cases keep their GitHub enrichment and attribution answers.
External behavior: unchanged.
Enables: slice 3.
Proof: set (b) passes at the focused-spec level.

Accepted proof: 101 cases across 17 focused backend specs passed on their
first attempts, including the adjacent avatar HTTP consumer and existing
verified-origin fixtures. The independent pass reused the named-pin
fixture operation in three specs and reran their 24 cases successfully.
Done, branch, profile and settings fixtures now verify real origins.
Their existing provider failure observations remain on this increment.
In slice 3, use local unreadable objects for the settings and Done
failures, and establish the watched stream's standing provider wait
through commit time. Verify source isolation with the same Git pin in
both sources and one unavailable Review repository. Worktree evidence:
`slice2-final.json`, `slice2-refactor.json` and `slice2-return.md` under
Git's `open-dough/evidence` path.

CI repair for published `ff1d15615c144ece61839740165e3b1c5e545a9d`: run
[46209798305, attempt 1](https://github.com/terryyin/open-dough/actions/runs/46209798305/attempts/1)
found five lint errors at four redundant undefined guards in consumers of
the typed verified-origin fixture. The repair removes those guards and
preserves the setup and behavioral assertions. Repository-wide lint and
15 focused cases passed. The scoped mechanical correction needed no
separate refactor. Evidence: `ci-repair2-return.md` under Git's
`open-dough/evidence` path.

### 3. Open Board records from the Review repository at the verified pin

Type: Behavior
Status: done
Behavior: Given a verified Board revision with no execution checkout, opening
the backlog, a reachable story, request, or document, an agent profile, the
Done catalog and bodies, a published session, or a branch plan at a remembered
head returns the exact admitted text. A listed path missing at the pin answers
not found. A corrupt object answers a failure. An unlisted path stays refused
before any read. There are zero GitHub API calls and zero remote Git
operations.
Proof: add zero-call, missing and corrupt-object assertions to the set (b)
specs, led by a new case in
[authenticated-read-boundary.spec.ts](../../../dashboard/backend-tests/observation/authenticated-read-boundary.spec.ts).
The Intent specs pass unchanged with zero Board-record
contents calls. Local gate: the focused specs, then the full backend group, per
[AGENTS.md](../../../AGENTS.md) (shared read path).

Accepted proof: 319 applicable focused cases, including real-origin proofs
for exact pinned Board text, missing and unreadable records, project
isolation, and zero provider and remote Git calls. The independent pin
reader refactor reran 76 affected cases. The full backend proof below
accounts for every selected case and retains the one existing Node skip.

Hosted CI then found residual browser fixtures that held or counted the
retired provider record calls. The repair keeps real Git publication and
moves browser-owned holds, gaps and request counts to their authenticated
reads. Provider-mechanics journeys use live provider-backed history or
another applicable retained operation. The complete 61-spec inventory
has passing focused proof. See [CI diagnosis](./diagnosis-e2e-board-record-pins.md).

### 4. Admit follow-ups from local records

Type: Behavior
Status: done
Behavior: A Done follow-up is admitted from the Done record at its displayed
revision. A Taken follow-up is admitted from the backlog at a fresh verified
revision. Both read locally with zero GitHub API calls. A missing or
unreadable Done record is still refused with today's wording.
Proof: the follow-up admission specs under
[backend-tests/launches](../../../dashboard/backend-tests/launches/)
(`agent-launch-follow-up-story-input`, `-refusal`, `-published-sessions`),
with real origins and zero `gh` calls. Remove `resolveRevisionViaGh` from
`followUpStory.ts`, and retire it if it has no other caller.

Accepted proof: 108 focused backend cases and 12 browser cases. Done reads
use the displayed pin with zero provider or remote Git calls and preserve
the missing and unreadable refusals. Taken and retained-session admission
use fresh verified membership and reject an unrecorded confirmation. The
independent admission refactor reran 78 backend and 10 browser cases.
Dashboard typecheck passed. The provider resolver still serves feedback.
The focused reports are `slice4-return.md` and `slice4-refactor-return.md`
under Git's `open-dough/evidence`. The final lint correction keeps the
explicit shared members and typed test matchers. Nine local admission and
mount cases passed again after it (`slice4-lint-repair.json`).

### 5. Keep admitted branch pins through deletion or rewrite

Type: Behavior
Status: done
Behavior: After a branch plan is opened at a remembered head, the branch is
rewritten, then deleted, on origin and the Board refreshes. Reopening at the
original head returns the original text, including after
`git gc --prune=now` in the Review repository. A different revision present
only locally is refused. Evicting the head from `BranchHeads` drops its
retained ref.
Proof: Vitest cases beside the branch boundary case, using a real origin,
rewrite, deletion and gc.

Accepted proof: 29 focused backend cases and six browser cases. One case
rewrites the branch to a divergent commit, deletes it and expires reflogs
before running Git garbage collection. Only the admission ref still reaches
the first head, whose exact plan is then reopened with a fresh memo and
zero provider or remote Git calls. A locally present but unadmitted head
is refused. A second case proves eviction and close release only the
owning boundary's refs when two boundaries share the Review repository.
The independent pass reused the boundary cleanup type and renewed
Dashboard typecheck. See `slice5-return.md` under Git's
`open-dough/evidence`.

### 6. Confirm accepted publication from local history

Type: Behavior
Status: done
Behavior: For a shown verified revision, an accepted publication that is
equal to it or an ancestor of it is contained, and the local launch
reconciles. Behind, divergent, or absent accepted commits are not contained.
An unreadable repository fails the read. There are zero provider comparison
calls.
Proof: rewrite
[authenticated-read-containment.spec.ts](../../../dashboard/backend-tests/observation/authenticated-read-containment.spec.ts)
onto real origins, covering equal, descendant, behind, divergent, absent, and
unreadable cases. Move `comparisonViaGh` to `commitsBetween.ts`.

Accepted proof: 50 focused backend cases and nine browser cases. The
authenticated boundary answers equal and ancestor true. It answers a
locally present behind or divergent commit, or a missing accepted commit,
false. An unreadable repository or corrupt accepted commit fails the read,
and an unverified shown commit remains inadmissible. The real-origin tests
record zero provider and remote Git calls for containment. The browser
cases preserve launch protection and reconcile the exact or descendant
publication, including across reload and restart.

The provider comparison implementation lives in `commitsBetween.ts`.
Two older suites still import its value to type their collaborators. A
type-only export fails under `verbatimModuleSyntax`, so the original module
re-exports the value for those unchanged suites. No containment path calls
it. The independent review retained proof without edits. See
`slice6-return.md` under Git's `open-dough/evidence`.

## Plan review

Slice-plan refinement was not needed. The scratch consumer run moved the
test migration into Structure slices 1–2, ahead of the switch they enable.
Each remaining slice has one proof loop. This review found no remaining
slice-specific concern.

## Story obligations

### G1. Simultaneous requests through Board and launch
Reported: slice 4 — "Mount wiring was inspected and exercised through the browser, with no dedicated assertion for cross-boundary in-flight reuse."
Story clause: "read locally at the revision the Board shows, without GitHub API calls for those records."
Disposition: no user cost "read locally at the revision the Board shows, without GitHub API calls for those records.": The mount passes the same refresh to both the Board and the launch installer. The mounted Board reads and follow-up launch journeys retained their proof, and the real-origin admission cases verify a fresh Taken confirmation and the displayed Done pin, including their refusal paths. Simultaneous sharing with Review is the separately selected sibling story.

### G2. Private refs can remain after forced shutdown
Reported: slice 5 — "A killed process may leave its private refs on disk."
Story clause: "A detail already admitted at a revision keeps its pin for its existing lifetime through branch deletion or rewrite."
Disposition: no user cost "A detail already admitted at a revision keeps its pin for its existing lifetime through branch deletion or rewrite.": Admission is per server and ends when that server exits. The explicit head and stream paths still require the new boundary to verify and remember the head. Eviction and normal close release their refs. An unclean termination can retain objects on disk past the read lifetime.

### G3. Coverage of reference write interruption
Reported: slice 5 — "Cross-repository cleanup failure handling and interruption inside the short local reference mutation were inspected and are not separate forced-failure cases."
Story clause: "Admission follows the configured source and the existing revision, branch, and path rules; mere object presence confers no admission."
Disposition: no user cost "Admission follows the configured source and the existing revision, branch, and path rules; mere object presence confers no admission.": Both head reply paths await the local transaction. A failed retention leaves the prior admissions intact. An interrupted caller departs while the short transaction completes independently, and stale refs from unsuccessful cross-repository cleanup grant no admission. Branch refusal and lifecycle cases exercise HTTP and stream departure, plus shared-repository eviction and close.

### G4. Two branch names at one commit
Reported: slice 5 — "The proof directly covers concurrent independent boundaries, while one boundary retaining the same object under multiple branches follows the set of commits derived from remaining admitted keys."
Story clause: "A detail already admitted at a revision keeps its pin for its existing lifetime through branch deletion or rewrite."
Disposition: no user cost "A detail already admitted at a revision keeps its pin for its existing lifetime through branch deletion or rewrite.": Every explicit and watched admission uses the same mapping from remaining repository, branch and commit keys to retained commits. A ref is removed only when that repository's derived set omits it; admission remains separate for each branch. The tested eviction and close paths exercise the same map and transaction.

## Slice 3 local gate diagnosis

The first full run at `030a4b3d7` with the uncommitted Board changes used
two workers on the AC-powered macOS host. All 160 retained Chromium cases
passed. Vitest reported 1,943 passed, 32 failed, and one skipped. Its log
shows mostly test and hook timeouts, with a preparation disposition
mismatch, failed fixture spawn, and an unhandled Cursor terminal EPIPE.
Another worktree was running a multi-worker browser group while load rose
from about 21 to 73 on this 16-core host. The complete log and results are
`slice3-full.log` and `slice3-full.json` under Git's `open-dough/evidence`.

One one-worker diagnostic of the 17 reported spec paths checked whether
reducing this runner's concurrency removed the signatures. It passed 43
of 46 cases, including the preparation and Cursor errors. The sibling
browser run was still active, and load fluctuated around 37–50. One
duplicate-launch case missed the 2.5-second hold-arrival poll. Two Review
merge edit cases missed the default five-second test budget. The first
failure calls for synchronization on the held push, and the latter two
call for isolating test setup and proof cost. The exact baseline for those
repairs is `slice3-load-diagnosis.log` and its matching strict test record.

The taken [launch-outcomes story](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#start-launch-specs-without-the-start-pipeline)
already owns the slower admitted-session and Codex model launch fixtures.
This diagnosis did not modify them. After repairing the remaining two
failing spec paths, repeat one full backend gate at lower host contention.
Keep the failed full run in evidence until the replacement gate passes.

The duplicate tests now synchronize the held-publication case with the
existing push-arrival event and run the simultaneous Starts without a
separate hold. The Review test uses four stable history descriptions so
prepared template keys match each case's private copy. The seven affected
cases passed. The repaired Review cases ran in 1.115 s and 1.933 s.

The one-worker full rerun passed 1,975 enabled Vitest cases with one existing
skip and all 160 retained Chromium cases. The console reporter override
suppressed the required Chromium test record, which caused the wrapper's
nonzero exit after the passing suites. Running the complete retained
Chromium configuration with its default reporter produced a strict pass
for all 160 on the same candidate. The full Node result remains applicable.
Evidence: `slice3-full-repaired.log`, `slice3-full-repaired.json` (Node),
and `slice3-full-browser-proof.json` (Chromium). The read-only whole-tree
lint found only formatting in the current edit, handled by guarded delivery.

## Execution context

Story Branch Mode in the linked checkout on
`codex/read-board-records-at-their-published-pins`, published to that branch on
`origin`, with `origin/main` as the integration target. Starting revision
`f6344f6097beae7751b9dcb8242f0ad0fd903fc6`. Dashboard Take and initial story
branch publication accepted at `79521dd08f01eda65ae3b111af215df641e21458`.
The checkout-bound Codex observer uses GitHub Actions `ci.yml` (CI),
coordinator `codex-d061a020-eb3c-47de-8ab2-4f089c0e256a`, mailbox
`/tmp/dough-ci-501/watch-G2x6Eq` (PID 19055, host cell `g3:12`,
shell session 37884). Story-branch observation covers increments, and
the planning-only claim on trunk has no coverage from this observer.

Slice 1 accepted on the story branch at
`44e861b6f2da29ca612cc50bd9ecf0d61ae045e1`. Its Settings CI repair
was accepted at `94b68472504f51af03f8bda865bb0a15c34f413b`.
Slice 2 accepted at `ff1d15615c144ece61839740165e3b1c5e545a9d` and its
fixture-lint repair at `030a4b3d7d5f714ed8472254beebf68e963b7378`.
Slice 3 accepted at `fb3ccaf6286a64696bd0e653dd006e1fe1ae897b`.
Its browser fixture CI repair was accepted at
`ebba3982e16f1ca5304c8cb804f135f5e61a251b`.
Slice 4 accepted at `61fc808acf997f4ab65f5f62efc6656381d04389`.
Slice 5 accepted at `570df88f91659b34713d156fd6864a53d322be4d`.
Slice 6 accepted at `a478a096d70946a954a8781cb10ca977e8afe237`.

## Execution complete

Product advice: no change. Board record reads and launch reconciliation now use the locally verified publication. The existing Review refresh, Intent and attribution, CI inputs, and feedback migration stories still own their separate outcomes. Nothing in the delivered change warrants reordering them or adding a correction.
