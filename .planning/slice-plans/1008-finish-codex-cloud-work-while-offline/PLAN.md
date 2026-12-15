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

## Execution context

Nao-chan (`dashboard-territory.local-open-dough`) continues in Story Branch
Mode in `/Users/terryyin/git/open-dough/.worktrees/return-to-completed-codex-cloud-work-after-the-c`.
The integration checkout is `/Users/terryyin/git/open-dough`. From
`ed4a53c5d4f2904dff8ed8adc61307bdd2f54e58`, the Take on `origin/main` and
initial publication on `origin/codex/return-to-completed-codex-cloud-work-after-the-c`
are `bab17ca83987c1fcbca20fed12dcf39a75efbd4b`. The trunk claim's CI is
unobserved. GitHub Actions `ci.yml` (CI) observes story branch pushes.

Codex observer for `terryyin/open-dough` on the execution branch in this
checkout uses coordinator `Nao-chan-1008-3ad24044`, cell `6`, session
`20181`, directory `/tmp/dough-ci-501/watch-vHjLQK`, PID `13387`.
Recovered observation after restart for accepted slice 1 revision
`11f77215c0708f19dba2883e2e4036c5449ee2c3` with no further push.

## Decisive premises

| Operation | Result and remaining check |
| --- | --- |
| Start and resume from the built Board | [Connected trials, 2026-12-15, slices 3–4](https://github.com/terryyin/open-dough/blob/2c07a4472dfaa422f1ff17c61205e9ee934c4542/.planning/slice-plans/1007-start-codex-cloud-work-and-open-its-terminal/PLAN.md#ordered-slices) used CLI 0.177.4, `npm run --silent build:dashboard` and `npm run --silent preview:dashboard -- --port 43539 --strictPort` with an isolated home. Refinement at `37fa4138` reopened the reply and released at `8f7b7e1`. Execution at `204247da` reopened on Taken and closed at `824aff8`. The disposable project's CI adapter checked fetched changes. No GitHub Actions run was established there. At `43db39363`, `codex --version` matched and `git diff 991d096af HEAD -- dashboard Distribution .agents/skills e2e package.json` was empty. Both runs included replies. |
| Exercise the local boundary | At `43db39363` on macOS, Node 24.21.0, after `npm ci --prefer-offline --no-audit --no-fund`, the first local command below passed all seven Chromium cases. In [the provider fixture](../../../e2e/launches/cloudCodex.ts) refinement stays connected until client exit. Execution publishes a real Take from a separate clone then emits turn completion. Reload showed Taken and both opens resumed the same thread. Neither fixture publishes the final outcome. Slices 1–2 supply those Git inputs and check what the Board actually reads. |

## Evidence for cloud operation

On 2026-12-16 the developer requested official documentation in place
of the two timed sleep trials. [Using Codex Cloud](https://help.openai.com/en/articles/20001545-using-codex-cloud)
explains that work runs on OpenAI-managed machines and can continue
through local sleep. Reopen the original task to continue it. Successful
Git delivery and CI still depend on the environment, access and task.
The connected trials above cover real publication and thread reuse.
No fresh unattended delivery, CI during sleep or wall-clock interval is
claimed. Neither paid run started. Reverting the private probe's queued example
(`a2c60ae`) at `724fae0` restored the exact tree at `f5486ef`.

Under [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
reuse those native observations and check each missed transition through
the Board. The product path is unchanged since the trials. The fixtures
supply published outcomes and cannot establish hosted execution.

An independent fetch of `terryyin/open-dough-cloud-probe` confirmed
`fc7f2e3` added only a Preparing profile. At `8f7b7e1` its deletion,
refined seed, Ready assessment and plan landed together, keeping the
story queued. The Trunk Mode Take at `f189bd6` led to `4cc6e28`.
At `c1fe77f` the plan recorded passing exact-line checks. Closure at
`824aff8` removed the assignment and Taken entry and added the matching
Done record and catalog blob `eb4996c`. The project's
`library-directions` adapter returned success for all three post-Take
revisions (`s1-ci-before.json`). These checks covered connected runs.

**Preflight, 2026-12-15.** At `bab17ca83` on this Mac (Node 24.21.0,
Codex CLI 0.177.4, signed in via ChatGPT), the first local gate below
passed all seven cases. On AC with 55% memory free, load 2.84 and no
competing test runner observed, I ran that gate with one worker followed
by `npm run --silent lint -- --authored && caffeinate -s -i npm run --silent build:dashboard`.
Both passed. See `s1-baseline.log.run.json` and `s1-build.log.run.json`
under `git rev-parse --git-path open-dough/evidence` in this checkout.

## Ordered slices

### 1. Reopen a refined story after missing the landing

Type: Behavior
Status: done

Behavior: launch from an unrefined Backlog story. Observe Preparing,
leave the page, then return after origin publishes the preparation and
releases the assignment without sending the dashboard a completion report.

Proof: in Playwright use the Codex cloud fixture with an initially
unplanned story. Publish distinct before and after revisions on the test
origin. Reload the Board and inspect Refined, Slice planned with the
expected path, the assessment and absence of Preparing on the same
Backlog card. Open its terminal and apply the shared checks below.
Withhold the landing to verify the new facts cannot appear early.

**Accepted proof.** On the Take with the new spec, the following passed
one Chromium case. The typecheck below passed. With the provider daemon
unable to load the thread, the browser saw Preparing and no early plan,
then Refined and Ready on the same Backlog card with Preparing gone and
a plan link pinned to the landing. The terminal showed retained history,
one submission and one resume of the saved ID. Omitting that ID from
the PTY command failed the argument assertion even with history visible.
Restored the original production file before the pass. See `s1r-report.md`
and `s1r-{type1,no-id1,focused1}.run.json` in the checkout evidence.
Only the subject spec and plan changed. Existing builders, Git, page
objects and terminal readers cover the case. No refactor candidate.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-refinement-return.spec.ts
```

### 2. Reopen a delivered execution from Recently done

Type: Behavior
Status: done

Behavior: start from the existing Trunk Mode example. After the turn
ends with only the Take published, return to Taken. Miss the subsequent
publication and reopen the execution on the Done story.

Proof: preserve the existing Taken and terminal assertions. In the return
case publish a consistent closure on top of the fixture's actual Take
from an up-to-date writer. Remove the assignment and Taken entry and
publish the matching Done record and catalog. Reload and check removal
from Taken, the Recently done story identity and its retained terminal.
Withhold closure to check that the turn alone cannot move the story.

**Accepted proof.** From story revision `11f77215c` with only the new
execution return spec, this command passed one case and passed again
after the coordinator restart. The directory gate below passed all 146
cases. Dashboard typecheck passed. See `s2-recovered.run.json`,
`s2-launches.run.json` and `s2r-type1.run.json`.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-execution-return.spec.ts
```

After the real Take and turn end the session stayed on Taken, absent
from Recently done. Off-page, the writer advanced to the Take and
published a matching Done record, catalog and release. The Board read
the closure revision, removed the Taken card and showed the same
identity and hosted thread on Recently done. The first test draft
expected the Taken label there. The observed “Hosted session” matches
`nativeSessionShown`, so the corrected check uses that label and the
exact thread. With local observation unavailable the original history
opened with one resume, one submission and unchanged origin. Removing
the resume ID failed the argument check (`s2r-no-id2`). The terminal
source was restored byte for byte. Only the subject spec and plan
changed. Existing completion, session and terminal readers suffice.
No refactor candidate.

## Local proof and delivery

For slices 1–2 use new focused cases beside the two launch specs. Keep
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

Per [AGENTS.md](../../../AGENTS.md), run long checks on a fully awake Mac
under `caffeinate -s -i`. Check AC with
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

The four original slices consolidate into two independent return journeys.
Each keeps one proof loop and the 15 active minute limit, with command
time recorded through the slice clock. Both can proceed in order.

## Execution complete

Product advice: Keep the current order. Both return paths preserve the
conversation through published state changes. Indicating that a cloud
task needs input is still a separate problem requiring a reliable signal.
