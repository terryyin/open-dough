# Keep the Board current through GitHub backoff

**Identity:** SEED-336#show-github-retry-on-the-dashboard
**Source:** [Story](../../seeds/SEED-336-live-dashboard-status.md#show-github-retry-on-the-dashboard)

## Goal and scope

During a GitHub rate limit, Board observation that local Git answers keeps
running: the revision stream (watched branches or not), HTTP revision checks,
Taken branch heads and pinned Board reads. Only reads that ask GitHub (a
profile addition's account, GitHub Actions CI status/proof/comparison) wait,
report their own wait, and are read once when it ends. The notice names only
what waits. The story's five examples define the promised journey.

Excluded: backend-owned retry scheduling, SSE retry status, changes to the
owner's passive cooldown operation, Review changes reads, a manual retry, and
the sibling review/session/CI follow-up/host streaming stories. Required
restriction (story): no GitHub request before the request owner's wait ends;
the owner stays the only admission authority.

## Architecture and PFE

Follow Accepted [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#observe-workflow-outcomes-without-owning-them)
(observation evidence, never story state),
[ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
and the [Architectural North Star](../../NORTH-STAR.md): plain Vitest for unit
tests (Node for backend, Vitest Browser Mode for UI), `@playwright/test` only in
`e2e/` for representative journeys, no new wrapper in `test-support` (any other
touch there only removes code), and production seams shaped so specs exercise
production code directly.

PFE at `30af4b096`:

| Responsibility | Existing owner and disposition |
| --- | --- |
| GitHub admission and wait | Request owner (`Distribution/src/skills/dough-execute-plan/scripts/github-request-admission.mjs`), reached through `dashboard/server/ghRead.ts`. Reuse unchanged: it already answers a held GitHub read as limited without asking GitHub. |
| Git-backed revision observation | `sharedVerifiedOriginTrunk.ts`, `performedRevisionCheck.ts`, `revisionStreamSubscriber.ts`, `performedBranchRead.ts`. Remove the `requireCoreReadsAllowed` gate from the three callers, then delete it from `ghRead.ts` when unused. |
| Page-wide limit | `dashboard/src/readingLimit.ts` and `authenticatedGet.ts`, which today withhold every non-`local` read. Withhold proactively only reads that always ask GitHub, declared by the reader through a typed option in the shared read contract (`authenticatedReadRules.ts`), not by inspecting query text. CI reads reach the boundary, where GitHub Actions reads get the owner's limited answer. |
| Observation gating | `limitRecovery.ts` (`checksMayRun`, `freshReadBlocked`) and `revisionStreamSchedule.ts` (`limitedUntil` effect dependency and close-on-limited). A standing limit or limit-withheld detail stops neither checks nor the stream; recovery at T still re-reads withheld detail through the existing memoized `readAfresh`. |
| Feedback | `ReadingLimitNotice.tsx` / `PublishedReadStatus.tsx` and the per-detail withheld labels. Change wording only; no new layout or component. |
| CI provider wait | `GitHubAcquisitionHeld` carries the owner's wait, and the authenticated boundary has a typed limited answer. GitHub CI status, proof and comparison catches currently project the wait as unavailable evidence. Keep the typed reason for the authenticated reader. |
| CI retry in the page | `intentReadRecovery.tsx` already recovers a visible reader when the typed limit ends. Reuse it while preserving the CI target, kept results and Check again. |
| Stable revision stream | `SourceRevisionStream` shares a Git observation per source. `verifiedBoardBranches.ts` derives the current Taken branch watches and their confirmed heads. Reuse that evidence for updates on a project stream. The HTTP check retains pinned watch validation. |

## Decisive premises and preparation observations

Preparation at `30af4b096` distinguished the old server gates from Git-backed
checks and streams with zero GitHub calls. The original proof is recoverable
from the published Take at `90f364b15`.

Slice 1 ran authored lint, 278 backend cases, 118 E2E observation cases,
Intent boundary recovery and 392 Browser Mode cases. The frontend proof
passed in fresh batches after two larger runs lost the Vite connection.
Refactor proof, typecheck, build and the fresh-read case passed. See
`slice-1-report.md` in the checkout's Git evidence directory.
Slice 1 was accepted on the story branch at `c874255239291fa5e1999b72481749c81c040727`.
CI attempt `46589526274/1` exposed an obsolete Distribution expectation that
the browser intercepts live CI. The test now observes the boundary's typed
wait and both local histories. The reproduced failure and four passing cases
are retained in `ci-46589526274-repair-report.md`.
The same attempt exposed a project-removal test sampling the automatic
start inbox's temporary lock. The journey now compares its retained runner
records and directories, with the exact lock witness and three passing
cases retained in `ci-46589526274-project-remove-report.md`.

## Outside-in proof

| Promise | Slice | Observable proof |
| --- | --- | --- |
| Example 1: streaming page with a watched branch shows B and the moved head during the wait, same connection, zero GitHub requests | 1, 5 | `revision-stream-lost.spec.ts` exercises updates during a held profile addition and checks the limit itself keeps the stream open. Slice 5 keeps that original connection while applying both updates. Frontend Vitest covers the open subscription and departure. |
| Example 2: HTTP fallback checks and Board reads answer from Git during the wait | 1 | `limited-reading-detail` moves trunk after the page learns the wait and observes B from scheduled checks and Board reads with zero further provider calls. `limited-reading-profile-history` observes the successful check. |
| Example 3: a withheld profile account waits until T, read once at T, later directed wait moves T | 1–2 | Retained: `limit-recovery-credit-*`, `limit-recovery-detail`, `limit-recovery-tabs` and `limited-reading-profile-history` (passed under the Command C scratch); rerun in slice 2 with the new wording. |
| Example 4: GitHub Actions CI comparison waits and reads once at T | 3–4 | The authenticated boundary returns the typed retry time on held Actions status, proof and comparison reads with zero provider requests before T. Browser Vitest observes each open result waiting until T and retrying once at T. |
| Example 5: first visit during a wait opens the Board from Git; only GitHub-backed detail reports its wait | 2 | `limited-reading-detail` (limit met during the first open) asserts the opened Board and the new wording. Vitest Browser Mode component test renders the notice from its typed inputs (`until`, `work`, `withheld`) without a stream or GitHub. |

## Ordered slices

### 1. Board observation answers from Git during a GitHub wait
Type: Behavior
Status: done
Proof: Git-backed updates and zero GitHub requests in examples 1–2, and the
affected local groups recorded above.

Behavior: Given a GitHub wait learned from a held profile addition, when the
streaming or HTTP fallback page observes trunk and watched branches, it shows B
and moved heads before T with zero GitHub requests while the addition stays
withheld. Starting the wait leaves the open stream in place.

Remove the three server gates and the then-unused `requireCoreReadsAllowed`.
Give `authenticatedGet` a typed `asksGitHub` declaration, set only by the
profile addition reader, replacing the default withholding and the `local`
option collected history used to escape it. Drop `limitedUntil` from
the stream effect and its close-on-limited branch, and remove the fallback
check timer's limit gate. A standing limit and
limit-withheld detail no longer stop checks or fresh reads. Consumers:
rewrite `revision-stream-lost.spec.ts:54`; delete
`limited-reading-check.spec.ts`, `auto-refresh-rate-limit.spec.ts` and
`limit-recovery-check.spec.ts`, whose promise (checks wait for GitHub) this
story retires, together with the `test-support` exports only they used;
flip the check steps in `limited-reading-detail`, `limited-reading-profile-history`
and `intent-read-boundary-recovery`; invert frontend `revision-stream-delivery.spec.ts:85`;
delete the backend `standing core wait` case.

Interim: slice 2 replaces the old notice wording. Changes to the shown
revision or watched head still reopen the stream until slice 5.

### 2. Only GitHub-backed detail says it waits
Type: Behavior
Status: done
Proof: Examples 3 and 5 above, the notice component test, and the
`limit-recovery-*`/`limited-reading-*` journeys green with the new wording.

Behavior: Given a standing GitHub wait, the notice names only the detail that
waits for GitHub and when it is read again. The Board opens from Git on a
first visit during an existing hold.

Change `ReadingLimitNotice.tsx` wording and keep labels
per withheld detail. Align the Board and roster wording with the owner wait.

Proof observed the two rendered notice cases and a cold Board visit after a
real 120-second owner hold. The cold visit showed the verified Git revision, the
marked account's retry time and zero additional GitHub calls. Authored lint,
19 E2E cases, 12 Browser Mode cases and four focused E2E cases after the CI
repair passed. Exact commands and observations are in `slice-2-report.md`.
Accepted on the story branch at `51014a000c0b950066f351748838a288d1baaec9`.

### 3. The CI read boundary reports GitHub's wait
Type: Behavior
Status: done
Proof: Held Actions status, proof and Done comparison report the typed
remaining wait at the authenticated boundary with zero provider requests.
Retain successful, cached and other failed results.

Behavior: When the request owner holds a GitHub Actions acquisition, the CI
reader reports its wait using the existing authenticated read contract.
Carry that evidence through status, proof and comparison projections.
Kept evidence and the adapter remain available under their existing rules.

The authenticated route returned typed waits after a real 429 and on held
status, proof and Done comparison, with zero further GitHub calls. The kept
status still answered. Authored lint, 361 backend cases and 12 E2E cases
passed. See `slice-3-report.md` for the trace, commands and results.
Accepted on the story branch at `3c3981819495dbfb38c8cb14b9267d8ded07f0e3`.

### 4. The open CI view reads its withheld detail again at T
Type: Behavior
Status: done
Proof: Browser Vitest renders a Done comparison, status and proof during a
typed wait. Each still-selected read occurs once at T. A later directed
wait moves the retry time.

Behavior: Given a limited CI answer, the same reader shows the GitHub retry
time and asks once when the shared wait ends and the page is visible. Reuse
the Intent recovery owner and preserve selection and other read triggers.

Mounted proof observed a later T, one reread of status and the same run's
proof, deferral while hidden and retry of only the held comparison endpoint.
Authored lint, 381 Browser Mode cases, 33 Node cases, 20 E2E cases and four
Distribution client cases passed. See `slice-4-report.md`.
Accepted on the story branch at `202d99c138422f5c474ace4c693bec86b69ff5c6`.

### 5. One open stream carries Board changes through the wait
Type: Behavior
Status: done
Proof: Example 1's journey shows B and a later watched-branch head during
the controlled wait with one stream open and zero provider requests.
Frontend Vitest observes a changed pin being read once on that subscription
and retains transport loss and departure proof.

Behavior: A visible streaming Board keeps the original connection when it
reads an updated snapshot or branch head during backoff. Bind delivery to
the visible project and report current confirmed heads from the shared Git
observation. Preserve visibility, slot and transport recovery behavior.

The real stream followed B and a later branch-only change on one connection
during the owner hold, with zero provider calls. Mounted delivery rejected
duplicate and stale samples. Authored lint, 17 E2E cases, 278 backend cases
and 146 Browser Mode cases passed. See `slice-5-report.md`.
Accepted on the story branch at `b46b54b84fe9df35244fae3d947d4392051145f4`.

## Execution complete

Product advice: no change. The two Board delivery paths stay current, and
the Actions wait returns through the existing retry schedule. SEED-338's
planned traffic observation remains the place to measure deployed request cost.

## Verification

Apply [AGENTS.md test automation](../../../AGENTS.md#test-automation):
installed `dough-makeme` and, for browser tests, `dough-page-objects` before
test changes; no `test.slow()` or timeout overrides; delegated focused proof
starts with `npm run --silent lint -- --authored &&`. Local gates per slice:
the focused commands above, dashboard typecheck/build for changed TS, and
staged lint. Long macOS runs: awake, AC power, `caffeinate -s -i`.

Follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
as written for every local and CI failure.

ADR 0010 comparison used the same fallback fixture, a 120-second GitHub hold,
one trunk advance and a controlled page clock. Through 119.75 seconds after
the push, `90f364b15` showed A with zero boundary or GitHub requests.
`51014a000` showed B at 15 seconds and made 20 local boundary requests,
including seven checks, with zero GitHub requests. Git-backed checks stayed
at their ordinary pace. The scratch probe and both terminal records are in
the checkout's Git evidence directory as `backoff-comparison-*`.

## Current decisions and readiness review

- One rule: the browser withholds only reads that always ask GitHub; everything
  else reaches the boundary, where the request owner alone admits GitHub reads.
  That leaves CI adapter reads to the boundary too, with no delivery or
  verification promise here (story scope limits).
- No human checkpoint or trunk-only step; Story Branch or Trunk Mode is the
  executor's ordinary choice.
- Execution found two gaps in the original breakdown. The stream closes
  on changed snapshots and watched heads, and its fixed `at` cursor yields
  no branch heads after trunk changes. CI catches turn the typed provider
  wait into unavailable evidence. The additional slices give each existing
  promise its own proof loop.

## Execution context

- Story Branch Mode in the established `keep-the-board-current-through-github-backoff`
  worktree on `codex/keep-the-board-current-through-github-backoff`, starting
  revision `aa4063299ee38e32d4a1f18568cd6a5724e1a930`. The Dashboard start
  supplied the worktree. The integration checkout is `/Users/terryyin/git/open-dough`
  and the integration target is `origin/main`.
- Published claim and starting branch candidate `90f364b1503f78bd3762ab37f25dd61b903c91cc`.
  Publisher `dashboard-territory.local-open-dough`, agent Shunka-chan.
- GitHub Actions `ci.yml` on the story branch. Coordinator `codex-seed336-e5a1fa49`,
  observer `/tmp/dough-ci-501/watch-DX90zG`, PID `59469`, stream session `63572`.
- `npm ci` and `npm run --silent lint -- --authored` succeeded in this checkout.

## Story obligations

### G1. The Board notice still says checks or published work waits
Reported: slice 1 — "The prepared interim wording remains until slice 2."
Story clause: "it no longer says that checks or the published work wait."
Disposition: proved by slice 2: `reading-limit-notice.spec.ts` and the cold visit show the GitHub wait time and a retry cue only for held detail while the published Board opens.

### G2. Revision and watched-head changes reopen the stream
Reported: slice 1 — "The stream stays open when the limit starts, then reopens through its existing snapshot-change path."
Story clause: "A visible streaming page keeps its connection through the wait."
Disposition: proved by slice 5: `revision-stream-lost.spec.ts` observes both changes before T on one open connection, with zero additional GitHub requests.

### G3. The CI provider wait is projected as unavailable evidence
Reported: slice 1 — "CI readers reduce the GitHub acquisition wait to unavailable evidence and lack a timed retry."
Story clause: "Each reports its own wait where it is shown, and the page reads it once on its own when the wait ends."
Disposition: proved by slice 4: `intent-ci-github-wait.spec.ts` renders the typed wait and observes each still-selected detail reread once when the wait ends.
