# Return to completed Codex Cloud work after the computer sleeps

**Identity:** SEED-339#finish-codex-cloud-work-while-offline

**Source:** [Return to completed Codex Cloud work after the computer sleeps](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#finish-codex-cloud-work-while-offline)

## Goal and scope

After acceptance and published assignment, the developer can put the
launching computer to sleep. On return they can inspect the result
and reopen the same conversation from the story. Cover tracked Refinement
and eligible Ready Trunk Mode Execution with no intervention due. Assume a
connected project with publication and CI access, a retained launch and
the same signed-in account on return. Exclude ambiguous starts, input detection,
alerts, other computers and additional execution modes.

## Current decisions

- Reuse the Board's [cloud launch](../../../dashboard/server/hosts/codex/cloud.ts).
  It confirms input on `turn.started` after `thread.started`, saves the
  thread and sends the verified base, story and authority to the installed
  workflow. That workflow owns the single assignment through release.
  No local checkout, loopback reporter or running terminal is available
  to the hosted workflow during sleep.
- Follow [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  and [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution).
  [Column placement](../../../dashboard/src/columnSessions.ts) uses
  published membership and [Recently done](../../../dashboard/src/recentlyDoneListing.ts)
  joins retained sessions by project and story. [Terminal access](../../../dashboard/src/sessionAccess.ts)
  uses the retained cloud session independently of the local daemon.
  Reuse these owners. Keep the native thread distinct from a published
  session record or a local Done mark. Change only a demonstrated gap.
- [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  applies on return. Use the Board's confirmed origin revision and pinned
  details. A missed event or stale view cannot release an assignment.

## Decisive premises

| Operation | Result and remaining check |
| --- | --- |
| Start and resume from the built Board | [Connected trials, 2026-12-15, slices 3–4](https://github.com/terryyin/open-dough/blob/2c07a4472dfaa422f1ff17c61205e9ee934c4542/.planning/slice-plans/1007-start-codex-cloud-work-and-open-its-terminal/PLAN.md#ordered-slices) used CLI 0.177.4, `npm run --silent build:dashboard` and `npm run --silent preview:dashboard -- --port 43539 --strictPort` with an isolated home. Refinement at `37fa4138` reopened the reply and released at `8f7b7e1`. Execution at `204247da` reopened on Taken and closed at `824aff8`. The disposable project's CI adapter checked fetched changes. No GitHub Actions run was established there. At `43db39363`, `codex --version` matched and `git diff 991d096af HEAD -- dashboard Distribution .agents/skills e2e package.json` was empty. These connected runs included replies. Slices 1–2 own fresh project access, unattended delivery and return. |
| Exercise the local boundary | At `43db39363` on macOS, Node 24.21.0, after `npm ci --prefer-offline --no-audit --no-fund`, the first local command below passed all seven Chromium cases. In [the provider fixture](../../../e2e/launches/cloudCodex.ts) refinement stays connected until client exit. Execution publishes a real Take from a separate clone then emits turn completion. Reload showed Taken and both opens resumed the same thread. Neither fixture publishes the final outcome. Slices 3–4 supply those Git inputs and check what the Board actually reads. |
| Locate the sleep interval | On this Mac `pmset -g log` showed sleep at 13:57:57 and wake at 14:01:03 on 2026-12-14 (+0800). This establishes a local clock source only. Correlate each new interval with independent remote observations below. |

## Native proof for slices 1 and 2

Under [ADR 0005, Native validation and A/B testing](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
keep paid runs out of CI. At execution arrange both rounds together with
the developer. Obtain authorization for the paid runs and disposable
project writes, confirm the account and choose a machine safe to sleep.
Confirm a source of remote timing evidence before launching. Reuse the
connected setup above. Pin the candidate build and installed skills.
Verify the project, fetched base, tools and configured CI before Start.
Use a fresh story per round. Keep all experimental writes in the disposable project.

1. Start once through the Board. Record the command, versions, base,
   story, confirmed thread and assignment SHA. Check delivery is pending.
   Have the developer put the machine to sleep now and wake it after the
   observation window. Keep local checks outside that window. Verify sleep
   with `pmset -g log` or the host equivalent. Do not cancel, reply or attach
   a second client.
2. Compare timestamped push events or independent observations of the
   remote ref against the sleep and wake times in UTC. For polling,
   bracket the change with an unchanged and an advanced ref inside the
   sleep interval. Check the delivery and release SHAs and, for execution,
   the test and CI times. Require delivery during sleep, before any return
   action. Commit dates alone cannot establish push time. A run that
   finished before sleep, needed wake to finish or lacks timing evidence
   cannot pass.
3. On wake, refresh or open the same Board. Inspect the story before
   opening the terminal. Match the saved thread, original instruction
   and work from the run, with no new submission or assignment. Record
   the steps, observation locations and verdict in the owning slice.
   Reuse this round for native return acceptance while the path matches.
   If a premise fails, stop dependent work and reassess the failed step
   before changes. Repeat affected native proof after a path change.

## Ordered slices

### 1. Land refinement while the computer sleeps

Type: Behavior
Status: planned

Behavior: start tracked cloud refinement on a fully specified queued
story. Sleep after Preparing and return to the prepared Backlog card.

Proof: run the first native round. Independently fetch one announcement,
the refined seed and associated plan with assessment, and release in
the preparation landing. Check continuous queue membership and no Take.
Inspect the matching preparation facts and reopen the thread on return.

### 2. Finish execution while the computer sleeps

Type: Behavior
Status: planned

Behavior: start cloud execution on a small eligible Ready story with an explicit
Trunk Mode plan. Sleep after Take and return to the delivered story.

Proof: run the second native round. Match one Take, focused test command
and passing result, integrated change, passing CI for the required
revision, wrap-up, Done record and released assignment. Check fetched
history against the hosted run and CI evidence. Reopen the thread from
Recently done. A turn ending or an absent CI run cannot prove delivery.

### 3. Reopen a refined story after missing the landing

Type: Behavior
Status: planned

Behavior: launch from an unrefined Backlog story. Observe Preparing,
leave the page, then return after origin publishes the preparation and
releases the assignment without sending the dashboard a completion report.

Proof: in Playwright use the Codex cloud fixture with an initially
unplanned story. Publish distinct before and after revisions on the test
origin. Reload the Board and inspect Refined, Slice planned with the
expected path, the assessment and absence of Preparing on the same
Backlog card. Open its terminal and apply the shared checks below.
Withhold the landing to verify the new facts cannot appear early.

### 4. Reopen a delivered execution from Recently done

Type: Behavior
Status: planned

Behavior: start from the existing Trunk Mode example. After the turn
ends with only the Take published, return to Taken. Miss the subsequent
publication and reopen the execution on the Done story.

Proof: preserve the existing Taken and terminal assertions. In the return
case publish a consistent closure on top of the fixture's actual Take
from an up-to-date writer. Remove the assignment and Taken entry and
publish the matching Done record and catalog. Reload and check removal
from Taken, the Recently done story identity and its retained terminal.
Withhold closure to check that the turn alone cannot move the story.

## Local proof and delivery

For slices 3–4 use new focused cases beside the two launch specs. Keep
the real launch store, Git reader, Board and terminal. Control Codex and
the remote project at their existing boundaries. Published fixture facts
test reading only. In each case check one submission, exact
`codex resume --cloud --no-alt-screen <saved ID>` and visible history
with local observation unavailable. Demonstrate loss of the resume ID
fails the assertion. Keep passing behavior and add regression coverage
when the native path already works.

Follow [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
[Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
and [Plain Vitest for unit tests, Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
Use MakeMe and existing page objects in E2E, act on available controls
and retry observations. Add no support wrappers. No expected edit starts
above 250 lines.

Per [AGENTS.md](../../../AGENTS.md), run long checks separately from the
sleep trials on a fully awake Mac under `caffeinate -s -i`. Check AC with
`pmset -g batt`, load, memory and competing runs first. The executing
agent owns the verdict. Run the baseline, then include the new return
cases using the directory gate. Check types and extend to affected
readers under [proof selection](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect).

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-codex.spec.ts e2e/launches/agent-launch-cloud-execution-codex.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent typecheck:dashboard
```

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and [execution gates](../../../.agents/skills/dough-execute-plan/SKILL.md#execute-the-next-slice)
for proof review, refactoring, guarded commits, delivery and CI.

## Review

No slice-plan refinement needed. Each early probe uses one hosted run
through return. Each local slice covers one published transition through
the same session model. Budget 15 active minutes per slice. Use the slice
clock for command time and pause for developer action. No remaining
slice-specific concern.
