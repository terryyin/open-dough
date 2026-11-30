# Check the feedback maintenance watch list from local Git

**Source:** [SEED-436](../../seeds/SEED-436-check-feedback-maintenance-from-local-git.md#check-feedback-maintenance-from-local-git)

**Identity:** SEED-436#check-feedback-maintenance-from-local-git

## Execution context

- Story Branch Mode, publisher `dashboard-territory.local-open-dough`, agent
  `Maria-chan`, trunk `origin/main`.
- Owned worktree `.worktrees/check-the-feedback-maintenance-watch-list-from-l`
  on `codex/check-the-feedback-maintenance-watch-list-from-l`.
- Starting revision `ad611206de44bfe64daabe13fc1fdbbe0e2d23a6`. The accepted
  Take and initial candidate `557a2f51ca684346da2dd71c1578a401be8b83a1`
  are on both origin targets at the start of execution.
- GitHub Actions workflow `ci.yml` (`CI`) observes the execution branch.
- The execution branch accepted the implementation and slice proof at
  `5372d15005896645da7aa924492f570e2ac14f15`.

## Goal and scope

A maintainer who has enabled scheduled feedback maintenance gets automatic
launch decisions from the watch list at a freshly confirmed trunk revision on
the server's shared Git refresh, without separate GitHub `ref` or `content`
requests.

In scope:

- Demand a fresh trunk confirmation (`fresh: true`) in `publishedReview`
  (`dashboard/server/feedbackMaintenanceReview.ts`) through the server's shared
  `ProjectRefresh` (`SharedVerifiedOriginTrunk`) passed from
  `installAgentLaunchMiddleware` (`dashboard/server/launchBoundary.ts`), and
  read `docs/maintainer/near-term-watch-list.md` from that confirmed revision's
  local Git tree (`PinnedTexts.reader`, `GIT_NO_LAZY_FETCH`), remembering its
  text per revision.
- Share an eligible check of origin with concurrent Board or Review demand when
  that check begins after the fresh demand; skip settled reuse and wait out any
  earlier in-flight check within the read wait bound (`readWaitLimitMs`); end
  only the maintenance check's own wait on `close()`.
- Classify a failed, timed-out, credential-refused, missing-trunk,
  unreadable-backlog, rejected, or `unrecorded` fresh check, or an unreadable
  or non-textual local watch-list blob, as `unread` so it supplies no launch
  authority even when the Dashboard holds a warm confirmation or remembered
  watch-list text from earlier. Classify a missing watch-list file at the
  confirmed revision as `absent`.
- Preserve the existing check interval (`DOUGH_MAINTENANCE_CHECK_MS`),
  production-only check, enabled setting, open-session gate, `dueDecision` and
  `launchRetentionDays` stale-due rules, single-launch admission, and
  `FeedbackMaintenanceState` row and settings reporting.
- Retire `resolveRevisionViaGh` (`dashboard/server/ghRevision.ts`) and
  `PinnedTexts.namedRevisionText` (`dashboard/server/pinnedTexts.ts`), which
  have no remaining production callers.

Excluded: Intent reads (`SEED-434`, plan 902), CI Git inputs (`SEED-435`, plan
905), and remaining Review opens
(`SEED-430#move-remaining-review-opens-onto-shared-refresh`, plan 900).

## Current decisions

- [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  keeps origin authoritative for published records and requires local reads to
  answer only at durably confirmed revisions.
  [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  keeps one cohesive representation per domain responsibility with outside-in
  proof.
- Follow the North Star on
  [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads):
  pass the server's single `ProjectRefresh` from `installAgentLaunchMiddleware`
  into `publishedReview(refresh)`. Keep the North Star topic in place because
  plans 900, 902, and 905 remain active.
- Follow the North Star on
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e),
  and [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  add no wrapper to `dashboard/test-support/`; remove `refReads`,
  `afterFurtherChecks`, and `watchListReads` from
  `dashboard/test-support/support/feedbackMaintenanceServer.ts` and observe the
  server's confirmed trunk revisions and `confirmedAt` timestamps in the E2E
  journeys through production `boardConfirmation`
  (`dashboard/server/boardConfirmation.ts`). Prove `publishedReview(refresh)`
  directly in Node Vitest (`feedback-maintenance-review.spec.ts`) over real
  locally routed Git origins (`opened`, `heldUploadPack` in
  `verifiedOriginTrunkCase.ts`).
- **PFE.** Reuse `demandVerifiedTrunk` and `verifiedTrunk` from
  `dashboard/server/performedRefRead.ts` with `{ fresh: true }` and reject
  `verified.unrecorded` as `unread`, matching the launch-authority check in
  `dashboard/server/followUpStory.ts` (`currentMembership`). Reuse
  `refresh.pinned.reader(source, revision, signal)(feedbackWatchListPath)` from
  `dashboard/server/pinnedTexts.ts` and `isMissingPinnedRecord` from
  `dashboard/server/localPinnedRecords.ts` so local reads enforce
  `GIT_NO_LAZY_FETCH=1`, memoize per revision, and distinguish `absent` from
  `unread`.
- The local reader's `requireReadable` option reads the watch-list blob even
  when its revision already has remembered text. The launching reader uses
  the bytes Git read and retains them only when the memo needs updating.
- **Retirement and sibling coordination.** Remove `refEndpoint` and
  `resolveRevisionViaGh` from `dashboard/server/ghRevision.ts` and update the
  header comment in `dashboard/server/ghRead.ts` (keep `resolveBranchHeadViaGh`
  unless plan 905 slice 6 has already removed its last caller before this slice
  runs, in which case delete `ghRevision.ts`). Remove `namedRevisionText` from
  `dashboard/server/pinnedTexts.ts` (250 lines → ~235 lines, leaving `readFile`
  for `providerReader` until plan 902 slice 6 retires it) and update
  `dashboard/backend-tests/observation/retained-answers-heard.spec.ts` to seed
  entries with `heardNamed` + `reader` as its later assertions already do.
- **File-size check.** None of the expected touched files exceed 250 lines
  (`pinnedTexts.ts` shrinks from 250; `feedbackMaintenanceCheck.ts` is 250 and
  requires no edit; `feedback-maintenance-due-row.spec.ts` is 226 and stays
  under 250).

## Premises

Observed in this owned preparation workspace at
`1170e1e18461ef598465c0c37497eef6f3afab08`, Node `v24.21.0`, on AC power (load
~3.7). All scratch edits and temporary `node_modules` links were removed and
verified clean (`git status --short --ignored` empty).

| Premise (consuming operation) | Observation | Result |
| --- | --- | --- |
| Shared trunk refresh shares one probe/fetch across concurrent demands, starts a new check on `fresh: true` inside the reuse window, lets one aborted waiter depart without cancelling another, marks failed confirmation writes `unrecorded: true`, advances `confirmedAt` on warm checks without fetching, and fails corrupted local blobs | `caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run test:dashboard:backend -- shared-verified-origin-trunk.spec.ts story-review-shared-board-trunk.spec.ts board-confirmation.spec.ts authenticated-read-record-failures.spec.ts --workers=1 --reporter=line` | 4 Vitest files, 13 passed in 8.51s |
| Existing backend Vitest specs for feedback maintenance and retained answers pass in Node Vitest | `caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run test:dashboard:backend -- feedback-maintenance-review.spec.ts feedback-maintenance-due-admission.spec.ts retained-answers-heard.spec.ts --workers=1 --reporter=line` | 3 Vitest files, 10 passed in 3.82s |
| Existing E2E feedback-maintenance journeys pass in the Playwright E2E profile once checkout `node_modules` is present | Linked `/Users/terryyin/git/open-dough/node_modules` in this workspace and ran `caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run test:e2e -- e2e/launches/feedback-maintenance-launch.spec.ts e2e/launches/feedback-maintenance-launch-held.spec.ts e2e/launches/feedback-maintenance-due-row.spec.ts --workers=1 --reporter=line`; removed link and build output | 5 passed in 30.0s (checkout-bound execution setup installs `node_modules` in the execution worktree) |
| Scratch substitution of `publishedReview(refresh)`, `launchBoundary.ts`, `ghRevision.ts`, `pinnedTexts.ts`, and `retained-answers-heard.spec.ts` identifies every reached consumer and admits a due Codex launch from local Git | Applied scratch edit; ran `consumer-trace.mjs --base HEAD --term watchListReads --term afterFurtherChecks --term publishedReview --term namedRevisionText --term resolveRevisionViaGh`, `retained-answers-heard.spec.ts`, `feedback-maintenance-due-admission.spec.ts`, `feedback-maintenance-admission.spec.ts`, and `npm run --silent typecheck:dashboard`; reverted all edits | `retained-answers-heard` (4/4), `feedback-maintenance-due-admission` (4/4), and `feedback-maintenance-admission` (1/1 in 7.8s) passed; `typecheck:dashboard` flagged only `feedback-maintenance-review.spec.ts`; consumer trace located only `feedbackMaintenanceServer.ts` and the three `e2e/launches/feedback-maintenance-*.spec.ts` files as remaining reached consumers |

## Proof and delivery

Follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Run long macOS checks from a fully awake machine on AC power under
`caffeinate -s -i` per [AGENTS.md](../../../AGENTS.md). Apply
[dough-makeme](../../../.agents/skills/dough-makeme/SKILL.md) and, for E2E
edits, [dough-page-objects](../../../.agents/skills/dough-page-objects/SKILL.md).
Never use `test.slow()` and keep default test timeouts. Prefix every delegated
focused proof command with `npm run --silent lint -- --authored &&` and unset
`NO_COLOR`, `FORCE_COLOR`, and `GIT_ALTERNATE_OBJECT_DIRECTORIES`. Run
`consumer-trace.mjs` with `--term watchListReads --term afterFurtherChecks --term publishedReview --term namedRevisionText --term resolveRevisionViaGh --term ghRevision`,
`npm run --silent typecheck:dashboard`, post-change refactor, and ordinary
slice delivery.

| Final promise | Owner and observable proof |
| --- | --- |
| Freshly confirmed trunk watch list read locally (`scheduled`, `absent`, `invalid`), remembered per revision, advancing across commits even inside the reuse window (`fresh: true`), with zero `gh` calls | Slice 1: `dashboard/backend-tests/launches/feedback-maintenance-review.spec.ts` (Node Vitest over real locally routed Git origins) asserts `scheduled`, `absent`, and `invalid` outcomes, repeat-at-same-revision memo reuse, fresh advance past a settled reuse window, and zero `gh` calls |
| Concurrent Board/Review demand and maintenance share one eligible Git check, an earlier running check does not satisfy `fresh: true`, and `close()` aborts only the maintenance wait | Slice 1: `dashboard/backend-tests/launches/feedback-maintenance-review.spec.ts` holds `upload-pack` (`heldUploadPack`), proves concurrent sharing (one probe + fetch), waiting out an already-running check, and waiter abort leaving another waiter's check intact |
| Failed, timed-out, refused, unverified, or `unrecorded` fresh trunk check, or corrupted/unreadable local watch-list blob, yields `unread` and leaves a warm Dashboard's launch unadmitted while preserving prior `boardConfirmation` | Slice 1: `dashboard/backend-tests/launches/feedback-maintenance-review.spec.ts` covers warm unavailable/refused/timed-out/`unrecorded` checks and a corrupted local watch-list blob returning `unread` with prior `boardConfirmation` intact; `dashboard/backend-tests/launches/feedback-maintenance-admission.spec.ts` proves a warm server whose origin is disconnected before maintenance runs admits zero launches and makes zero `ref`/`content` requests |
| End-to-end due launch, held launch, due row, settings status, manual run, and advanced due date work over the shared Git refresh with zero `ref` or `content` requests, and retired REST helpers are gone | Slice 1: `e2e/launches/feedback-maintenance-launch.spec.ts`, `e2e/launches/feedback-maintenance-launch-held.spec.ts`, and `e2e/launches/feedback-maintenance-due-row.spec.ts` pass observing `boardConfirmation` and asserting zero `ref`/watch-list `content` requests on `moving.requests`; `retained-answers-heard.spec.ts` and `feedback-maintenance-due-admission.spec.ts` stay green; `resolveRevisionViaGh` and `namedRevisionText` have no remaining callers |

## Ordered slices

### 1. Check the feedback maintenance watch list from freshly confirmed local Git
Type: Behavior
Status: done
Proof: `npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run test:dashboard:backend -- feedback-maintenance-review.spec.ts feedback-maintenance-due-admission.spec.ts feedback-maintenance-admission.spec.ts retained-answers-heard.spec.ts --workers=1 --reporter=line && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run test:e2e -- e2e/launches/feedback-maintenance-launch.spec.ts e2e/launches/feedback-maintenance-launch-held.spec.ts e2e/launches/feedback-maintenance-due-row.spec.ts --workers=1 --reporter=line`

Behavior: When feedback maintenance is authorized in production with no open
maintenance session, `publishedReview(refresh)` demands a fresh trunk
confirmation (`fresh: true`) from the server's shared `ProjectRefresh` and
reads `docs/maintainer/near-term-watch-list.md` from that confirmed revision's
local Git tree (`refresh.pinned.reader`), sharing an eligible check with
concurrent Board or Review demand, making zero GitHub `ref` or `content`
requests, classifying a missing watch list as `absent`, and returning `unread`
(admitting no launch while preserving prior `boardConfirmation`) whenever a
fresh check fails, times out, is refused, is unverified, is `unrecorded`, or
finds an unreadable local blob — even on a warm Dashboard. Retire
`resolveRevisionViaGh` (`ghRevision.ts`), `PinnedTexts.namedRevisionText`
(`pinnedTexts.ts` + `retained-answers-heard.spec.ts`), and the REST
watch-list/ref helpers in `feedbackMaintenanceServer.ts`.

#### Accepted proof

All proof ran from the owned checkout on AC power. The backend runner
selected 37 passing cases across six Vitest specs. The planned Chromium
selection passed five cases. The feedback maintenance settings selection
passed four more cases. Authored lint and dashboard typecheck passed.

- `feedback-maintenance-review.spec.ts` uses routed local Git origins to
  observe the published date, same-pin readability and memo reuse, fresh advancement,
  absence, invalidity, zero `gh` calls, concurrent sharing, the earlier
  check boundary, and cancellation of only the maintenance wait. Its warm
  refusal and corruption cases observe `unread` and check the recorded Board
  revision, including corruption after the same watch-list pin was memoized.
  `verified-origin-trunk.spec.ts` and its shared-observer selection
  observe missing trunk, unreadable backlog, and rejected fetches.
- `feedback-maintenance-admission.spec.ts` observes the native Codex turn and
  stored due date and Taken identity. Its warm disconnect case first observes
  a held due read, then removes the origin and checkout hold, and observes
  zero turns and launch records. Due-admission and retained-heard cases
  observe the existing gates and memo behavior.
- The launch, held-launch, and due-row Chromium specs observe the recorded
  Git pins, launch and held state, manual start, completion, and advanced
  settings date with zero REST ref or watch-list content requests. The two
  settings specs observe private settings persistence and unchanged status.

```sh
caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES zsh -c 'npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && npm run test:dashboard:backend -- feedback-maintenance-review.spec.ts feedback-maintenance-due-admission.spec.ts feedback-maintenance-admission.spec.ts retained-answers-heard.spec.ts verified-origin-trunk.spec.ts --workers=1 --reporter=line && npm run test:e2e -- e2e/launches/feedback-maintenance-launch.spec.ts e2e/launches/feedback-maintenance-launch-held.spec.ts e2e/launches/feedback-maintenance-due-row.spec.ts e2e/configuration/system-settings-feedback-maintenance.spec.ts e2e/configuration/system-settings-feedback-maintenance-unchanged.spec.ts --workers=1 --reporter=line'
caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES zsh -c 'npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && npm run test:e2e -- e2e/launches/feedback-maintenance-due-row.spec.ts --grep "the row says running while the automatic session is open" --workers=1 --reporter=line'
```

The first command passed lint, typecheck, the backend selection, and eight
Chromium cases. Its remaining case reached the overall test timeout after
the server accepted the manual launch request. That journey performs two
native launches and uses their existing wait bound inside its individual test.
The second command passed the same independent two-launch assertion.

## Execution complete

Product advice: No change. Scheduled maintenance now uses the shared local
Git observation under the published launch rules. Keep the shared-refresh
direction while the named Review, Intent, and CI readers still depend on it.
The reader and verifier cases cover the detailed Git behavior. Retain the
runner, Board, and Settings journeys for product integration and status.

## Preparation assessment

Slice-plan refinement: not needed; the story is a single reader cutover onto
the shared `ProjectRefresh` with one cohesive Behavior slice, settled premises,
and mapped outside-in proof.

No remaining slice-specific concern was identified in this review.

## Story obligations

### G1. A corrupt blob at a memoized pin can supply the remembered schedule

Reported: slice 1 — "The corrupt-blob case warmed the Board but did not warm the watch-list memo before corrupting the same pin."
Story clause: "an unreadable or non-textual local watch-list blob, returns `unread` and supplies no launch authority"
Disposition: proved by slice 1: [warm same-pin corruption case](../../../dashboard/backend-tests/launches/feedback-maintenance-review.spec.ts) obtains a scheduled answer, corrupts the same local blob, then observes `unread` and the preserved Board revision.
