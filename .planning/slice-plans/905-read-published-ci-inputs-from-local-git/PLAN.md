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
  An unanswered wait, a failed check, and a former confirmation returned
  with `unrecorded` give an unread judgment. Keep the prior CI answer on an
  unread refresh and preserve the explicit override after a fresh recheck.
- A named branch needs exact verified coverage, including when outside the
  Board's watch set. Consume the required-ref demand from
  [SEED-430](https://github.com/terryyin/open-dough/blob/fd4cb4398f0d2d6b0bd8567fbb15a244088abc1d/.planning/seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh)
  with the remaining proof in [plan 911 slice 3](https://github.com/terryyin/open-dough/blob/2d2d5612b15c56cc2a177e9c41741921e705adbc/.planning/slice-plans/911-resume-cold-review-from-shared-check/PLAN.md#3-keep-the-boards-confirmation-when-a-required-branch-fails-and-name-a-moved-branch).
  Use `coveredHead` for the verified SHA, confirmed `null` or uncovered result.
  Only confirmed absence gives unpublished status. In comparisons, ask the
  same coordinator for the exact branch when the first snapshot has no
  coverage. Spend one wait budget across both checks. Resolve Done evidence
  and the Taken claim in the answering snapshot before consuming its tip, so
  a changed claim cannot pair an old claim parent with a new branch head.
- Reuse `localRecordGitCall` for local-only Git, `baseCiRevisionGit` for
  first-parent and subject responsibilities, and `judgeNearest` for selected
  provider attempt selection. Keep the existing 30-revision judgment window,
  the limit of one history page that previously bounded this decision. Walk the
  pin's first-parent history in Git, including actual parent IDs for ancestor
  evidence. This follows the sequence of changes published to the judged ref.
  A run on a merge's side parent alone cannot establish the target's verdict.
  Exact SHA membership governs which run can count, including shared trunk runs
  on the story branch's first-parent history.
- Reuse `publishedStoryEndpoints`, `takenStoryClaim`, `publishedStoryHistory`
  and `comparisonBuildSource`. Both normal and selected comparisons first look
  for Done evidence. Resolve that lookup, any Taken fallback and all subsequent
  Git operations in the same repository and at the admitted pins. That removes
  the first execution-checkout fetch as well as the later Taken fetch. Preserve
  Done precedence, kept comparisons, and exact-run, skip, cancellation and
  finality rules. Give `lookupContext` separate Git and settings inputs so
  adapter discovery can keep its execution checkout and root validation.
  The Actions path can use the existing settings fallback with no checkout.
  Keep a literal confirmed trunk SHA as the ceiling for later trunk builds.
  A selected range uses its exact ends and the existing first-parent boundary.
  `completedCiFollowUps` still needs `checkoutStoryEndpoints`, and
  `landedCiPassRead` still needs lookup with its present checkout. Preserve
  those callers while replacing Intent comparison acquisition.
- Retained history starts from recorded landing and build SHAs. Offer the
  Review repository to `readLandingOrder`, which reads without a fetch, and
  keep the best supported order and current retained fallbacks for old records
  and objects no longer present in Review. Browsing does not start collection.
- Follow [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows).
  Use routed origins and Vitest for new backend proof, and existing
  Playwright journeys and page objects for selection and start.
- Slice 8 changes dispatch so `intentCiHistoryRead.ts` (250 lines) keeps its
  order and projection responsibilities. If slice 4 needs space in
  `launchPreAcceptance.ts` (236) or `agentLaunches.ts` (250), move the pre-start base
  CI decision beside its judgment and preserve accept/continue proof.
  Keep fixture history projection in `committedOriginCommits.ts` beside
  `committedOrigin.ts` (243). In `intentSummaryCiProofFixtures.ts` (249),
  replace synthetic inputs with the shared fixture's Git facts. Keep the
  North Star refresh topic for its other consumers.

Plan refinement ran. Trunk-based comparisons and the Taken branch cutover
have separate proof loops in slices 6 and 7. The existing branch acquisition
serves Taken Story Branch comparisons until slice 7 replaces it. All eight
slices exercise the same rule: pin published Git first, then match provider
evidence by exact revision. The freshness demand at launch protects automatic
acceptance, and retained history starts from recorded SHAs. The slice review
found no additional open sizing or proof ownership concerns.

## Premises

Replayed on 2026-11-30 in this preparation worktree at `755461d2b`, under
Node 24.21.0 on AC power. The history substitution was reverted. Earlier
comparison substitution evidence is retained at `a982d1123` in this plan.

| Consuming operation | Observed result |
| --- | --- |
| Authenticated status and comparison boundaries, sharing and stored ordering | `npm run --silent test:dashboard:backend -- intent-ci-status-read-boundary.spec.ts story-review-shared-board-trunk.spec.ts shared-origin-trunk-required-branch.spec.ts ci-comparison-taken.spec.ts ci-comparison-taken-range.spec.ts ci-comparison-exact-landing.spec.ts ci-comparison-git-root.spec.ts ci-prior-build-revision-order.spec.ts landed-ci-history-read-window.spec.ts --workers=1 --reporter=line` passed 1 retained Playwright case and 16 Vitest cases. Refused and kept status made no provider requests. A held Board check shared with Done Review. An uncovered required ref waited for the next check and never widened Board's watches. Taken selection used the claimed branch. Exact landing and wrong-root behavior held. Stored order excluded a tied-timestamp future measured build. |
| Provider identity and launch decisions at their browser boundaries | `npm run --silent test:e2e -- e2e/launches/agent-launch-base-ci-recheck.spec.ts e2e/launches/agent-launch-base-ci-completed-history.spec.ts e2e/intent/intent-ci-status-story.spec.ts e2e/intent/intent-ci-comparison-taken.spec.ts e2e/intent/intent-ci-comparison-adapter-taken.spec.ts e2e/intent/intent-ci-status.spec.ts --workers=1 --reporter=line` passed 12 cases. Both Continue outcomes held. Actions supplied the expected story run and both adapter modes rendered their completed ancestors. |
| Status and launch can match existing Actions answers against an actual Git history | Substituted `confirmOriginTrunk`, `coveredHead` and `git log --first-parent -n 30 --format=%H%x00%P%x00%s <pin>` for the commit-list reader in the same worktree. Replayed the previous E2E command without the two comparison specs. All five launch cases passed. The two story status cases showed the expected verdict then failed only where the trace expected a commit-list request. The two trunk status cases were unread because `a1b2c3d…` existed only in the provider fixture. Slices 1–3 own the fixture and trace changes. |
| Shared Git acquisition distinguishes uncovered, absent, reusable and newly verified evidence | In a private fixture HOME, `node --experimental-transform-types --input-type=module` ran `ProjectRefresh.trunks.demand` on a routed origin. `coveredHead` returned `undefined` on the first snapshot and `null` after demanding an absent unwatched branch. It did not add a watch. With 60-second reuse and the origin moved away, ordinary demand returned the exact former SHA and `fresh: true` returned `unavailable`. Plan 911 still owns isolation of a failed required ref from Board progress. Slice 4 owns proof that launch consumes the fresh failure. |
| Review supplies comparison endpoints, ancestry and retained order with a missing checkout | In the same routed probe, `publishedStoryEndpoints` at the verified trunk returned Done facts after the execution checkout was renamed. `localRecordGitCall` supplied six exact first parents and the expected completion subject. Existing `ciConfiguration` returned default Actions workflow `ci.yml` for the absent checkout path. After origin was also renamed, `readLandingOrder([review, missingCheckout], …)` returned all three requested SHAs in Git order, including the one after the named endpoint. The focused history case above reaches final cohort filtering. Slices 6–8 own mounted dispatch and coverage of the fallbacks. |
| Taken providers can acquire alongside Review-based Git evidence | At `4f783d96a`, the reverted substitution in `a982d1123` used a single confirmation for published and Taken endpoints and local Review Git for subjects and ancestry. Both Taken E2E specs in the command above passed their three cases, including exact Actions attempts and both adapter modes. The current baseline confirms provider behavior. Slices 6–7 own the repeat against the mounted shared check, exact selected range and off-watch branch. |

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Use `caffeinate -s -i` on a fully awake Mac on AC power for long local
checks under [AGENTS.md](../../../AGENTS.md). Run focused backend specs with
`npm run test:dashboard:backend -- <specs> --workers=1 --reporter=line` and
browser cases with `npm run test:e2e -- <paths> --workers=1 --reporter=line`.
Unset `NO_COLOR`, `FORCE_COLOR` and `GIT_ALTERNATE_OBJECT_DIRECTORIES` for
those runs. Apply [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) and
[Page Objects](../../../.agents/skills/dough-page-objects/SKILL.md) as selected
and use default timeouts.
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
| A warm passing answer cannot authorize a new start when fresh Git cannot verify | Slice 4. Launch after a passing judgment with origin now unavailable, GitHub still serving success, and reuse enabled. Observe unread plus zero starts, then origin recovery and the existing confirmation recheck. Replay unrecorded confirmation and merged-history cases. |
| Done and Taken Trunk endpoints use the admitted trunk while exact provider attempts and Done rules survive | Slices 5–6. Provider-input seam, real Actions comparison with absent checkout, exact selected endpoints, Done and Taken Trunk journeys, and adapter discovery from its checkout. |
| Taken Story Branch endpoints use one admitted snapshot even when the branch needs explicit coverage | Slice 7. Mounted demand outside the Board watch with branch movement, loss of coverage or confirmed deletion. Observe claim parent, branch SHA, selected ancestry, and exact jobs and attempts in Actions and adapter journeys. |
| Retained history excludes future evidence and survives an absent checkout without fetching | Slice 8. Authenticated retained history at named landing, earlier non-landing measured commit, future build with tied timestamps, and the retained-order fallback when Review lacks an object. |

## Story obligations

### G1. Later-build ceiling not observed at the mounted read
Reported: slice 6 — "The later-build ceiling at the verified trunk SHA is not observed in the mounted case, because this fixture has no later trunk build."
Story clause: "Keep exact-run rules"
Disposition: proved by slice 6: `e2e/intent/intent-ci-comparison-trunk-finality.spec.ts` ("a completed Trunk comparison shows No build without selecting the available later trunk build") passed in `s6-e2e-groups` with the ceiling now the literal verified SHA (`trunkHead` in `storyCiComparisonSource.ts`); the cancelled and skipped landing journeys passed in the same run.

### G2. Taken Story Branch comparison still acquires through the execution checkout
Reported: slice 6 — "Until slice 7, a Taken Story Branch comparison reads the claim twice: once in Review to learn the mode, then through the old checkout path."
Story clause: "For a Taken story, use the published claim parent as the baseline and the confirmed tip for its mode as the provisional endpoint."
Disposition: proved by slice 7: `dashboard/backend-tests/intent/ci-comparison-mounted-taken-branch.spec.ts` (`s7-mounted15`) — with the execution checkout renamed away, the story start is the claim parent and the branch build is exact at the snapshot's covered tip, through 4 origin upload-packs and no checkout fetch; a claim changed during the required-branch check is read from the answering snapshot. `takenStoryEndpoints()`, `liveTipOf` and `ghRevision.ts` are deleted.

### G3. A failed required-branch check is not driven separately
Reported: slice 7 — "The \"unreadable branch\" wording is observed in the case where the second check did not cover the branch. A failed second check gives the same wording by construction, but no test drives that path."
Story clause: "A failed check cannot establish that the branch is gone."
Disposition: proved by slice 7: `storyComparisonEndpoints.ts` reads a failed and an uncovered required check through the same `undefined` head from `verifiedSnapshot`, giving the could-not-be-verified explanation, never the deleted one; `ci-comparison-mounted-taken-branch.spec.ts` case 2 observes that explanation, and `intent-ci-status-story-branch.spec.ts` observes an unreachable origin giving unread rather than unpublished.

## Ordered slices

Pair admitted Git revisions and ancestry with provider attempt identity.
Each slice targets one proof loop within 15 active minutes.

### 1. Publish the commit history that trunk CI fixtures judge

Type: Structure
Status: done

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

Delivered. The `trunkCi` consumers publish through `commitPublishedOrigin`,
which now takes `trunkCiAncestry` (`support/trunkCiAnswers.ts`); `judged`
is that history's real first commit, and `publishProject` always publishes
it. Both builders share `fixtureCommitter`, so the same messages give the
same SHAs. `committedOrigin.ts` and `intentSummaryCiProofFixtures.ts` were
unchanged. Proof: the focused status, proof and summary journeys plus the
full backend (2139) and E2E groups passed before refactoring; the focused
command passed again after it.

### 2. Judge configured trunk status at its verified Git head

Type: Behavior
Status: done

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

Delivered. `verifiedTrunkHistory.ts` (now `verifiedBranchHistory.ts`) demands the shared check and reads
`firstParentHistory` (`baseCiRevisionGit.ts`) through `localRecordGitCall`;
`judgeBranchCi` takes it as an optional `BranchHistory`, defaulting to
`readBranchHistory` for story-branch status and launch. The 30-revision
window is `judgedRevisions` in `baseCiNearest.ts`. Proof:
`intent-ci-status-read-boundary.spec.ts`, the new
`intent-ci-status-shared-refresh.spec.ts` (one held check for status and
Board; kept and malformed forms add no origin or GitHub calls) and every
trace-selected suite passed. CI repair: the trace missed
`intent-file-purpose-proof.spec.ts`, which expected the retired GitHub
listing's subject; it now expects each head's own subject (`headSubject`),
and the whole `e2e/intent` group passed. Trace subject consumers by the
rendered status text, not only by request names.

### 3. Judge a published story branch at the shared verified head

Type: Behavior
Status: done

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

Delivered. `verifiedBranchHistory.ts` demands `required: [branch]` for a
named branch and judges its `coveredHead`; confirmed absence gives the
existing `unpublished` unread form, and an uncovered, failed or unrecorded
check gives unread. `intentCiStatusRead.ts` passes it for every judged
branch; launch keeps `readBranchHistory` until slice 4. Test support's
`branchJudgmentCalls` now lives in `support/baseCiActions.ts`. Proof: the
new `intent-ci-status-story-branch.spec.ts` (off-watch branch, 2 origin
upload-packs, push, deletion, unreachable origin, runs-only GitHub calls),
backend `intent/` and the whole `e2e/intent` and `e2e/launches` groups.

### 4. Require fresh published Git for a new launch's base judgment

Type: Behavior
Status: done

Behavior. New execution acceptance, including a recheck after confirmation,
uses a successful fresh shared check within the existing bound. A cached
pass, a failed fetch or an unrecorded confirmation cannot pass the gate. A
non-pass keeps the existing developer confirmation, exact result and reason.
The checks that identify a kept start or existing changes still take precedence.

Proof. Extend the launch base CI recheck journey with the offline case in the
proof map and preserve `agent-launch-base-ci-{completed-history,adapter,unread}`
coverage. Give the merged-side-only run case no first-parent pass and assert
it cannot authorize an automatic start. Assert no native call or admission on
the first unread observation and fresh judgment on recovery. Preserve the
confirmation-write failure case in `board-confirmation.spec.ts` and assert
that its unrecorded result cannot supply a base pass. Remove `readBranchHistory` and its legacy
pathless fixture answers once callers are gone. Preserve path-limited fixture
history still used by other stories and Actions error translation.

Delivered. `judgeLaunchBase` (`baseCiStartGate.ts`) reads
`verifiedBranchHistory` with fresh demand for acceptance, continuation and
the automatic start after a report; the server's `ProjectRefresh` reaches it
through `acceptLaunchRequest`. A merged-side-only pass, a reused pass when
origin is offline and an unrecorded confirmation all give unread, which keeps
the existing developer confirmation rather than starting. `readBranchHistory`
and the pathless commit-list answers are gone; `trunkCi(runs)` takes runs
only. Journeys that hold later Git transfers install the hold after
acceptance, since the launch's own fresh check is one. Proof: the recheck,
merged-side, completed-history and board-confirmation cases, and the full
backend and E2E (794) groups. CI repair: the fresh check could delay a
kept hold past the automatic-start inbox's first 5-second observation, so
the alert waited a whole repeat; `submitCompletion` now nudges the inbox
once the start's answer settles (`automatic-start-notification.spec.ts`).
The next CI run hit an unrelated race in
`fake-gh-real-owner.sh`; it now waits for each held request to close
before reusing its arrivals log.

### 5. Separate comparison Git history from provider settings

Type: Structure
Status: done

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

Delivered. `lookupContext` (`intentCiComparisonSlots.ts`) takes `settings`
(CI configuration and adapter directory, default the execution checkout)
and `git` (history reads, default a call in `settings`) and returns the
`workflow`; `workflowOf` is gone. Callers keep their directories. Proof: the
backend `intent/` group and the whole `e2e/intent` group passed.

### 6. Compare Done and Taken Trunk CI at verified trunk

Type: Behavior
Status: done

Behavior. A non-kept default or selected comparison resolves Done evidence
first at the confirmed trunk and uses that same pin as its later-build ceiling.
The Taken Trunk fallback uses the claim parent and confirmed trunk as its
endpoints. Source the endpoint ancestry, workflow-at-revision and revision
subjects from Review. Keep existing Story Branch acquisition for the Taken
fallback through slice 7.

Proof. Replay a Done Actions comparison, the exact, skipped and cancelled
landing cases and the Taken Trunk adapter journey. At the mounted read,
exercise an Actions comparison whose objects are held only in Review and
whose execution checkout is absent or behind. Assert endpoint SHAs,
selected-range boundaries, exact attempt and shared origin operations. Adapt
`ci-comparison-git-root.spec.ts` to exercise the applicable checkout root
guard and prove a parent checkout cannot supply published evidence.

Delivered. `storyCiComparisonSource.ts` asks `verifiedBranchHead`
(`verifiedBranchHistory.ts`) once per read. Done endpoints come from
`publishedStoryEndpoints` in Review at that SHA, which is also the
later-build ceiling. Taken Trunk Mode uses `takenStoryClaim` at the pin, and
`buildsFor` reads history from Review while settings and adapters stay with
the checkout. An adapter checkout keeps the root guard
(`checkoutRootProblem`). Taken Story Branch stays on its old acquisition
(G2). Proof: the new `ci-comparison-mounted-review.spec.ts` (checkout
absent, exact endpoints and attempts, two origin upload-packs shared with
the Board, exact selected range), the adapted git-root and retry cases, the
Done journey with the checkout renamed away, and backend `intent/`,
`review/`, `launches/` and E2E `intent`, `review` and `launches` groups.

### 7. Compare Taken Story Branch CI at its covered tip

Type: Behavior
Status: done

Behavior. Resolve Done precedence, the Taken claim, its parent and the
provisional tip against the answering snapshot. Ask for the recorded branch
through the same refresh when it was outside the first snapshot's coverage.
Keep the original budget and use the claim from the answering trunk, with
unavailable evidence if its current branch has no usable head. A confirmed
deleted branch and an unreadable branch have distinct explanations. A readable
pin with no matching run keeps its missing-run result.

Proof. Exercise a mounted comparison of a branch outside the Board watch set,
its default and selected ranges and its move or deletion. In the second check,
vary the published claim and verify the result never combines two snapshots.
Replay `ci-comparison-taken-range.spec.ts` and the Actions and adapter story
branch journeys for exact endpoint, job and attempt identity. Verify no
execution-checkout fetch or provider ref lookup for this comparison and retire
the Taken CI fetch and `liveTipOf` paths once their callers are gone.

### 8. Order retained CI evidence in Review Git

Type: Behavior
Status: done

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

Delivered. The `intent-ci-history` dispatch (`performedRead.ts`) offers
`readLandingOrder` the Review repository before the execution checkout, and
`intentCiHistoryRead.ts` takes that `repositories` list. Proof: the mounted
`ci-history-mounted-review.spec.ts` (checkout renamed away, origin offline,
earlier build included, tied future build excluded, exact landing, no origin
or GitHub calls; it fails without Review in the dispatch),
`ci-prior-build-revision-order.spec.ts` including a Review lacking the future
object, `landed-ci-history-read-window.spec.ts`, backend `intent/`, E2E
`intent` and the Distribution history tests.

## Execution complete

Product advice:

- Correction [SEED-435#tighten-published-ci-input-proof-and-seams](../924-tighten-published-ci-input-proof-and-seams/PLAN.md)
  proves the launch recheck's fresh judgment, gives Review and comparison one
  Taken snapshot rule, reads comparison endpoints once by phase, requires the
  shared refresh below the launch owner, and drops two redundant cases.
- Fold the five new Playwright backend specs from this story into
  SEED-413#retire-legacy-dashboard-backend-runner, and name the Vitest mounted
  pattern (`shared-origin-trunk-required-branch.spec.ts`) for future Dashboard
  Git-read plans. `followUpAdmission.ts`'s private `ProjectRefresh` default
  carries the same silent-sharing risk.
- Before retiring the North Star topic "Share one refresh for published
  Dashboard Git reads", decide on the checkout-bound readers this story kept:
  `completedCiFollowUps` and the Landed collection's `origin/<ref>` ceiling
  (`landedCiResolution.ts`). Recommendation: one small story to resolve both
  at the verified trunk.
- Decision for the developer: an automatic start still proceeds on an unread
  base judgment, including when origin cannot be verified. Recommendation:
  hold the automatic start on Git-verification unread; record a no-change if
  the current rule is intended.
