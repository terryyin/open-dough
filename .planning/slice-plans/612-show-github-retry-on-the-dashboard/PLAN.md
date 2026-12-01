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
the owner stays the only admission authority. This plan authorizes no
implementation by itself.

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

Every edited file is under 250 lines (`revisionStreamSchedule.ts` 238,
`publishedObservation.ts` 245); this change removes code from both. Recheck
each edit under the installed refactor skill's file-size rule.

## Decisive premises and preparation observations

Observed 2026-12-01 in this owned workspace at `30af4b096`, after `npm ci`
(exit 0), on AC power with load average about 4–5. Every scratch edit was
reverted; `git status` showed only planning files afterwards.

| Premise and consuming operation | Result-bearing observation | Unverified remainder |
| --- | --- | --- |
| Git-backed stream answers during a held wait with zero GitHub calls once the gate goes (slice 1). | Command A, with the scratch gate removed from `revisionStreamSubscriber.ts` and the watched expectation changed to `{revision: published, changed: true}`: exit 0, and its existing `server.github.calls.slice(before)` equals `[]` assertion passed for the watched and plain streams. | Unchanged revision with a moved watched branch reads heads from the same Git advertisement (`performRevisionCheck`); slice 1's journey proves it. |
| Backend consumers of the three gates (slice 1). | Command B with all three gates removed: one failure, `a watched stream reports a standing core wait without a REST branch listing`; 37 Vitest files (216 tests) and the remaining Playwright backend cases passed. | None. |
| Browser and journey consumers (slice 1). | Command C (26 limit, auto-refresh, stream and Intent journeys) with the gates removed plus a scratch browser change (withhold only `committed=added` and `intent=ci-` queries, ignore the limit in the stream effect and `checksMayRun`/`freshReadBlocked`): 7 failures. Command D (frontend `observation` and `intent`): 1 failure of 390, `a standing rate limit pauses opening the subscription until it ends`. Command C with only the server gates removed: the same 7 fail. | All four `limit-recovery-*` journeys and `limited-reading-*` recovery behavior passed under the scratch, so recovery at T is unchanged. |
| Discriminating proof (slices 1–2). | Under the server scratch, six journeys failed on `Expected: 502, Received: 200` for a check or stream answered during the wait, and `revision-stream-lost` lost its resume notice. The journeys therefore discriminate gate presence. A plain Node unit test of `performRevisionCheck` cannot: the gate sits in its callers' `observe` closures, and the module-level `GitHubRequests` client would contact a real owner. | None; proof stays at the real boundary for the gate and in Vitest for browser gating and wording. |

The seven journey consumers: `e2e/intent/intent-read-boundary-recovery.spec.ts:132`,
`e2e/observation/auto-refresh-rate-limit.spec.ts:84`,
`limit-recovery-check.spec.ts:39`, `limited-reading-check.spec.ts:40`,
`limited-reading-detail.spec.ts:42`, `limited-reading-profile-history.spec.ts:41`,
`revision-stream-lost.spec.ts:54`.

```sh
# A: watched stream during a held wait (real boundary, fake gh)
npm run --silent test:dashboard:backend -- dashboard/backend-tests/observation/authenticated-read-verified-branches.spec.ts --grep 'standing core wait'
# B: backend observation consumers
caffeinate -s -i npm run --silent test:dashboard:backend -- dashboard/backend-tests/observation
# C: limit, auto-refresh, stream and Intent journeys
caffeinate -s -i npm run --silent test:e2e -- e2e/observation/limit*.spec.ts e2e/observation/limited*.spec.ts e2e/observation/auto-refresh*.spec.ts e2e/observation/revision-stream*.spec.ts e2e/intent/intent-read-boundary-recovery.spec.ts
# D: frontend observation and Intent
caffeinate -s -i npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/observation dashboard/frontend-tests/intent
```

All runs used `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES`.
No paid, credentialed or developer-operated probe is needed.

## Outside-in proof

| Promise | Slice | Observable proof |
| --- | --- | --- |
| Example 1: streaming page with a watched branch shows B and the moved head during the wait, same connection, zero GitHub requests | 1 | Rewrite `revision-stream-lost.spec.ts:54` as the representative streaming journey: limit learned from a held profile addition; trunk and the watched branch move; the page shows B and the head before T with no new stream open and no GitHub call. Frontend Vitest: invert `revision-stream-delivery.spec.ts:85` so a standing limit leaves the subscription open. |
| Example 2: HTTP fallback checks and Board reads answer from Git during the wait | 1 | Flip the check assertions in `limited-reading-detail` and `limited-reading-profile-history` from 502 to answered. Frontend Vitest for `useLimitRecovery`: a standing limit and limit-withheld detail leave `checksMayRun` true and `freshReadBlocked` false. |
| Example 3: a withheld profile account waits until T, read once at T, later directed wait moves T | 1–2 | Retained: `limit-recovery-credit-*`, `limit-recovery-detail`, `limit-recovery-tabs` and `limited-reading-profile-history` (passed under the Command C scratch); rerun in slice 2 with the new wording. |
| Example 4: GitHub Actions CI comparison waits and reads once at T | 2 | Frontend Vitest in `dashboard/frontend-tests/intent/`: a limited CI comparison answer shows its wait until T and is read once at T. Owner holding a GitHub read without asking is retained in `authenticated-read-admission.spec.ts` (Node Vitest). |
| Example 5: first visit during a wait opens the Board from Git; only GitHub-backed detail reports its wait | 2 | `limited-reading-detail` (limit met during the first open) asserts the opened Board and the new wording. Vitest Browser Mode component test renders the notice from its typed inputs (`until`, `work`, `withheld`) without a stream or GitHub. |

Before each slice, apply the installed
`dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect`,
searching for `requireCoreReadsAllowed`, `standingLimit`, `useStandingLimit`,
`limitedUntil`, `checksMayRun`, `freshReadBlocked`, `Automatic checks resume
then.`, `reads the published work then` and `asks GitHub nothing`.

## Ordered slices

### 1. Board observation answers from Git during a GitHub wait
Type: Behavior
Status: planned
Proof: Examples 1–2 above, then Commands B–D (C limited to the seven
consumers plus `revision-stream*.spec.ts`) green.

Behavior: Given a GitHub wait learned from a held profile addition, when the
streaming or HTTP fallback page observes trunk and watched branches, it shows B
and moved heads before T on the same connection, with zero GitHub requests,
while the addition stays withheld.

Remove the three server gates and the then-unused `requireCoreReadsAllowed`.
Give `authenticatedGet` a typed `asksGitHub` declaration, set only by the
profile addition reader, replacing the default withholding and the `local`
option collected history used to escape it. Drop `limitedUntil` from
the stream effect and its close-on-limited branch. A standing limit and
limit-withheld detail no longer stop checks or fresh reads. Consumers:
rewrite `revision-stream-lost.spec.ts:54`; delete
`limited-reading-check.spec.ts`, `auto-refresh-rate-limit.spec.ts` and
`limit-recovery-check.spec.ts`, whose promise (checks wait for GitHub) this
story retires, together with the `test-support` exports only they used;
flip the check steps in `limited-reading-detail`, `limited-reading-profile-history`
and `intent-read-boundary-recovery`; invert frontend `revision-stream-delivery.spec.ts:85`;
delete the backend `standing core wait` case.

Interim: the notice may still say "Automatic checks resume then." or "reads the
published work then"; slice 2 replaces that wording.

### 2. Only GitHub-backed detail says it waits
Type: Behavior
Status: planned
Proof: Examples 3–5 above, the notice component test, and the
`limit-recovery-*`/`limited-reading-*` journeys green with the new wording.

Behavior: Given a standing GitHub wait, the notice names only the detail that
waits for GitHub and when it is read again, never checks or the published work;
a first visit opens the Board from Git; GitHub Actions CI reads show their own
wait and read once at T.

Change `ReadingLimitNotice.tsx` wording for its three cases; keep labels per
withheld detail. The CI readers send their reads to the boundary and show its
limited answer with T; CI adapter projects are outside this story's promise. Align wording across the Board, roster and
Intent views.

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

ADR 0010 comparison: with the same fixture (one held profile addition, 120 s
wait, trunk advancing once), before/after record boundary requests, GitHub
requests and time from push to the Board showing B. Worth keeping: B shown
before T with zero GitHub requests before T. Bounded cost: Git-backed checks
continue at their ordinary pace during the wait.

## Current decisions and readiness review

- One rule: the browser withholds only reads that always ask GitHub; everything
  else reaches the boundary, where the request owner alone admits GitHub reads.
  That leaves CI adapter reads to the boundary too, with no delivery or
  verification promise here (story scope limits).
- No human checkpoint or trunk-only step; Story Branch or Trunk Mode is the
  executor's ordinary choice.
- Slice-plan refinement was not needed: the server and browser gates share
  the same seven journey consumers (observed), so splitting them would rewrite
  those journeys twice. Wording is a separate proof loop with an interim named
  above.
- No remaining slice-specific concern was identified within these boundaries.
  Slice 1 is mostly deletions; if it overruns, split the three journey
  deletions into their own Behavior-preserving step under the sizing rules.
