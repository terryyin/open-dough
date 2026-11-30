# Read published Git inputs to CI from local Git

**Source:** [SEED-435](../../seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git)

**Identity:** SEED-435#read-published-ci-inputs-from-local-git

## Goal and scope

A developer inspecting CI or starting work gets a judgment rooted in verified
publication even when the execution checkout is absent or behind. Scope covers
Intent status, pre-acceptance Git evidence, comparison endpoints and retained
landing order. CI providers still supply runs, workflows, jobs, artifacts,
adapter discovery and proof. Local settings, adapter execution, launch actions,
CI collection and capture remain outside the migration.

## Current decisions

- [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  keeps published progress authoritative on origin and observations tied to the
  revision measured. [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  guides delivered increments with external proof.
- Follow [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  Reuse the `ProjectRefresh` already created by `localBoundaries()` and its
  `SharedVerifiedOriginTrunk.demand`. Authenticated reads already receive its
  trunks and pinned texts. Launch already owns the instance for follow-up
  admission. Carry it through acceptance and continuation. Use the
  `fresh` demand for a new execution start, inside the existing CI wait and
  cancellation budget. Ordinary CI reads may share an eligible check.
  A former confirmation returned with `unrecorded`, an unanswered wait, and
  a failed check cannot supply fresh evidence. Keep the prior kept CI answer
  on an unread refresh and keep existing launch override semantics.
- A named branch needs exact verified coverage, including when outside the
  Board's watch set. Consume the required-ref demand from
  [SEED-430](../../seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh).
  Insufficient coverage is unread evidence. A confirmed null head is
  unpublished. In comparisons, a second shared demand for a required ref is
  needed only when the first snapshot did not cover it. Re-resolve the claim
  against the returned trunk before using its tip. Spend the original wait
  budget across both. A raced claim or uncovered tip cannot supply a result.
- Reuse `localRecordGitCall` for local-only Git, `baseCiRevisionGit` for
  first-parent and subject responsibilities, and `judgeNearest` for selected
  provider attempt selection. Keep the existing 30-revision judgment window,
  the limit of one history page that previously bounded this decision. Walk the
  pin's first-parent history in Git, including actual parent IDs for ancestor
  evidence. Exact SHA membership governs which run can count. GitHub's run
  listing may still report a shared ancestor's run from trunk.
- Reuse `publishedStoryEndpoints`, `takenStoryClaim`, `publishedStoryHistory`
  and `comparisonBuildSource`. Both normal and selected comparisons first look
  for Done evidence. Resolve that lookup, any Taken fallback and all subsequent
  Git operations in the same repository and at the admitted pins. That removes
  the first execution-checkout fetch as well as the later Taken fetch. Preserve
  Done precedence and its exact-run, skip, cancellation and finality rules.
  Give the existing lookup separate Git and settings inputs so adapter
  discovery still runs from the execution checkout. Preserve the checkout
  root check when adapter execution depends on it. Keep a literal confirmed
  trunk SHA as the ceiling for later trunk builds. A selected range uses its
  exact ends and the existing first-parent boundary.
- Retained history starts from recorded landing and build SHAs. Offer the
  Review repository to `readLandingOrder`, which reads without a fetch, and
  keep the best supported order and current retained fallbacks for old records
  and objects no longer present in Review. Browsing does not start collection.
- Follow [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows).
  Use routed origins and Vitest for new backend proof, and existing
  Playwright journeys and page objects for selection and start.
- Slice 7 changes dispatch so `intentCiHistoryRead.ts` (250 lines) keeps its
  order and projection responsibilities. If slice 4 needs space in
  `launchStart.ts` (247) or `agentLaunches.ts` (245), move the pre-start base
  CI decision beside its judgment and preserve accept/continue proof.
  Keep fixture history projection in `committedOriginCommits.ts` beside
  `committedOrigin.ts` (243). In `intentSummaryCiProofFixtures.ts` (249),
  replace synthetic inputs with the shared fixture's Git facts. Keep the
  North Star refresh topic for its other consumers.

## Premises

Observed in the preparation worktree at `4f783d96a`, under Node 24.21.0 on
AC power. Both production substitutions below were reverted.

| Consuming operation | Observed result |
| --- | --- |
| Authenticated status refusal and fresh/kept handling, Board and Review sharing, Taken selection and stored ordering | `npm run test:dashboard:backend -- intent-ci-status-read-boundary.spec.ts story-review-shared-board-trunk.spec.ts ci-comparison-taken.spec.ts ci-comparison-taken-range.spec.ts ci-prior-build-revision-order.spec.ts landed-ci-history-read-window.spec.ts --workers=1 --reporter=line` passed 1 retained Playwright and 11 Vitest cases. The fresh status trace included Actions workflow/runs and the pathless commit list. The injected Taken range cases exercised selected build rules. The local order crossed an unrecorded measured revision and excluded a future build with the same timestamp. |
| Real status fixtures and launch can match Actions runs to a first-parent walk from Review | Temporarily sourced `readBranchHistory` from `confirmOriginTrunk` and `git log --first-parent -n 30 --format=%H%x00%P%x00%s <pin>`. `npm run test:e2e -- e2e/launches/agent-launch-base-ci-recheck.spec.ts e2e/launches/agent-launch-base-ci-completed-history.spec.ts e2e/intent/intent-ci-status-story.spec.ts e2e/intent/intent-ci-comparison-taken.spec.ts e2e/intent/intent-ci-status.spec.ts --workers=1 --reporter=line`. All five launch cases and the Taken journey passed. Both judged-branch cases reached their Actions trace with the visible verdict already asserted and failed on the retired commit-list expectation. Both synthetic trunk status cases were unread because the provider run named the fixture-only `a1b2c3d…`. Slices 1–3 own those fixture and trace changes. |
| The settled reusable confirmation and offline fresh demand differ while the former pin remains readable | Ran a scratch Node script with `--experimental-transform-types`, a private HOME and a real locally routed origin. The production `ProjectRefresh` confirmed a two-commit trunk. The Review Git log returned the exact SHAs and subjects. After the origin was renamed, an ordinary demand reused the confirmed head, `demand(…, { fresh: true })` returned `unavailable`, and the durable confirmation still named the former head. At the launch boundary the E2E run above reached both recheck decisions. Slice 4 owns joining these observations through acceptance. |
| Watched-branch race and deletion handling; fresh reuse, timeout, and exact landing rules | `npm run test:dashboard:backend -- shared-verified-origin-trunk.spec.ts authenticated-read-verified-branches.spec.ts ci-comparison-exact-landing.spec.ts ci-adapter-retry-judgment.spec.ts --workers=1 --reporter=line` passed 3 retained Playwright and 9 Vitest cases. A stale branch advertisement retained the former pin, deletion required a successful check, a short waiter could leave, and fresh demand saw the newer trunk inside normal reuse. Timed-out and code-changing landings kept the exact-run distinction. Required refs outside the watch set belong to the recorded supplier. |
| Taken comparison can walk the Review repository while provider acquisition keeps its original configuration root | Temporarily used one `confirmOriginTrunk` result for published and Taken endpoints and a local Review Git call for the ancestry and subject readers. `npm run test:e2e -- e2e/intent/intent-ci-comparison-taken.spec.ts e2e/intent/intent-ci-comparison-adapter-taken.spec.ts --workers=1 --reporter=line` passed all 3. Actions rendered both head transitions and exact job attempts. Both adapters kept provisional completed-ancestor results. The smoke observation covered current watched branches. Slice 6 owns mounted sharing, absent-checkout and selected-range evidence, with required coverage supplied separately. |
| Review objects can recover measured order when the execution checkout has gone | A scratch `node --input-type=module` script called production `readLandingOrder` on an isolated bare clone and the removed checkout path. Git ordered four requested commits including the measured and future revisions. The absent checkout alone returned undefined. The Vitest history case above reached cohort selection. Slice 7 owns the authenticated dispatch and fallback proof. |

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Use `caffeinate -s -i` on a fully awake Mac on AC power for long local
checks under [AGENTS.md](../../../AGENTS.md). Run focused backend specs with
`npm run test:dashboard:backend -- <specs> --workers=1 --reporter=line` and
browser cases with `npm run test:e2e -- <paths> --workers=1 --reporter=line`.
Unset `NO_COLOR`, `FORCE_COLOR` and `GIT_ALTERNATE_OBJECT_DIRECTORIES` for
those runs. Apply MakeMe and Page Objects as selected and use default timeouts.
Run the consumer trace with the changed outputs, request names and synthetic
fixture keys, including `commit-list`, `judgmentCalls`,
`branchJudgmentCalls`, `trunkCi`, `localRepository` and
`checkoutStoryEndpoints` as relevant. Run the full affected backend and E2E
groups before delivering any slice that changes shared CI fixture defaults,
since indirect consumers depend on their passing-base evidence. Apply
post-change refactor and normal per-slice delivery.

| Final promise | Owner and outside-in observation |
| --- | --- |
| Trunk status names the exact matched run, subject and skipped commits with no history API; kept and refused forms make no requests | Slices 1–2. Committed fixture history, then authenticated HTTP and project Intent browser journeys, with an earlier run and a newer real commit, shared refresh counters, empty-list versus unavailable evidence, and Actions identity/trace. |
| Story status uses the demanded ref, including when uncovered by the Board, and distinguishes absent from failed verification | Slice 3. A mounted HTTP case and the story status journeys with the same verified head and trunk ancestor runs. Assert coverage, disappearance, unread and zero GitHub ref/history requests. |
| A warm passing answer cannot authorize a new start when fresh Git cannot verify | Slice 4. Launch after a passing judgment with origin now unavailable, GitHub still serving success, and reuse enabled. Observe unread plus zero starts, then origin recovery and the existing confirmation recheck. |
| Taken endpoints and first-parent/selected ancestry come from one admitted snapshot while exact provider attempts and Done rules survive | Slices 5–6. Provider-input seam first, then real Actions and adapter comparisons in both modes, a stale or absent checkout on the applicable provider path, a moved or deleted branch and matching job/attempt IDs. Replay Done and selection cases. |
| Retained history excludes future evidence and survives an absent checkout without fetching | Slice 7. Authenticated retained history at named landing, earlier non-landing measured commit, future build with tied timestamps, and the retained-order fallback when Review lacks an object. |

## Ordered slices

Pair admitted Git revisions and ancestry with provider attempt identity.
Each slice targets one proof loop within 15 active minutes.

### 1. Publish the commit history that trunk CI fixtures judge

Type: Structure
Status: planned

Structure. Convert the `trunkCi`-based fixtures that name invented ancestor
SHAs to a real routed three-commit trunk using the existing committed-origin
builder. Supply provider runs using the resulting SHAs and preserve the
subjects, run identities and spacing that the assertions observe. Keep
Actions answers and the temporary pathless history answer consistent with
the same fixture commits so every production reader keeps working. Slice 2
uses that real history as its Git evidence.

Proof. Run the trunk status, wall-time, proof and summary consumers found
through `trunkCi`, `judged` and the shared attempt fixture, confirming the
same verdict, skipped count and exact run/attempt. Require the fixture's
actual origin to hold the run's ancestor. Use the existing committed-origin
Actions fixture and its real Git history proof. This slice owns the shared
fixture proof gate.

### 2. Judge configured trunk status at its verified Git head

Type: Behavior
Status: planned

Behavior. Given real published history with a run at an earlier first parent,
a status request at the locally verified head reports that run's identity,
subject and later-without-result count. A cold status joins the same mounted
refresh as the Board. A repeat uses an eligible pin and still asks CI.
Kept status and malformed status perform no acquisition. Unread Git does
not replace a kept verdict.

Proof. Exercise authenticated status in `intent-ci-status-read-boundary.spec.ts`
and status in `e2e/intent/intent-ci-status.spec.ts` and
`intent-ci-status-reads.spec.ts`. Use observed local origin operations and
Actions workflow/run calls on slice 1's real history.
Keep the legacy branch and launch paths covered until their cutovers.

### 3. Judge a published story branch at the shared verified head

Type: Behavior
Status: planned

Behavior. A safe named branch uses that branch's covered head and reads its
first parents in Review. With a run on a shared trunk ancestor it can report
that exact trunk run. A branch update changes the judgment. A confirmed
absence gives the branch's unpublished result. Failed transfer or uncovered
ref gives unread evidence.

Proof. Drive `intent-ci-status-story.spec.ts`,
`intent-ci-status-story-gaps.spec.ts` and `intent-project-visit-ci.spec.ts`
with published refs. In the mounted authenticated boundary exercise a
demand outside the Board watch set, count the shared Git operations, then
delete or make the origin unavailable. Assert runs by branch and the absence
of pathless GitHub commit lists and ref reads for CI.

### 4. Require fresh published Git for a new launch's base judgment

Type: Behavior
Status: planned

Behavior. New execution acceptance, including a recheck after confirmation,
uses a successful fresh shared check within the existing bound. A cached
pass, a failed fetch or an unrecorded confirmation cannot pass the gate. A
non-pass keeps the existing developer confirmation, exact result and reason.
The checks that identify a kept start or existing changes still take precedence.

Proof. Extend the launch base CI recheck journey with the offline case in the
proof map and preserve `agent-launch-base-ci-{completed-history,adapter,unread}`
coverage. Assert no native call or admission on the first unread observation
and fresh judgment on recovery. Remove `readBranchHistory` and its legacy
pathless fixture answers once callers are gone. Preserve path-limited fixture
history still used by other stories and Actions error translation.

### 5. Separate comparison Git history from provider settings

Type: Structure
Status: planned

Structure. Make the existing comparison and exact-revision lookup take its
Git call for ancestry/subjects separately from the directory supplying CI
configuration and adapter commands. Keep current callers' directories and
observations in this slice. Slice 6 immediately uses the explicit Review Git
call. Keep the published claim reader usable at an exact supplied trunk SHA
and preserve Review callers' admission.

Proof. At the mounted comparison boundary preserve GitHub and adapter attempt
identity, exact workflow/run lookup and the same adapter working directory
using the existing Taken and exact-landing cases. Reuse direct typed
`GitCall` and CI provider seams already used by the comparison backend tests.

### 6. Compare story CI from one verified publication

Type: Behavior
Status: planned

Behavior. Resolve completion or Taken facts, the claim parent, the provisional
head and comparison history through the shared verified publication. Confirmed
trunk supplies Trunk Mode and the exact verified branch supplies Story Branch
Mode. The default and selected reads agree on endpoint evidence when the
checkout is behind or absent. A disappeared branch or unreadable pin has
unavailable evidence. A readable pin with no matching run has a missing run.
Done comparison keeps completion priority and exact-run behavior.

Proof. Replay both Taken E2E journeys from the premises, the backend
`ci-comparison-taken-range.spec.ts` and exact-landing cases, and a Done E2E
comparison. Add mounted read proof where only Review holds the branch
objects and the Actions checkout is absent, then move or delete the ref.
Verify answer SHA, claim parent, provisional slot, jobs and adapter root.
Adapt `ci-comparison-git-root.spec.ts` to verify that parent Git metadata
never supplies published evidence. Count remote operations and verify no execution-checkout
fetch or CI-provider ref lookup. Retire the CI checkout fetch and
`liveTipOf` and `fetchTip` paths that have lost their callers.

### 7. Order retained CI evidence in Review Git

Type: Behavior
Status: planned

Behavior. A project, scoped or named landing history can recover measured
revision order from Review with the execution checkout absent and origin
offline. It excludes builds after the selected endpoint and retains the
existing best supported order, window and unavailable outcomes for records
whose objects are only retained elsewhere.

Proof. Extend `ci-prior-build-revision-order.spec.ts` at the authenticated
dispatch with a bare Review repository and exact landing/build revisions
whose timestamps tie. Add a missing-Review-object case with existing
retained evidence. Preserve `landed-ci-history-read-window.spec.ts` and
verify there are no remote Git or CI calls for browsing.
