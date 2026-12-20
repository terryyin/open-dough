# Find cloud sessions and see which finished

**Identity:** SEED-339#find-cloud-sessions-and-see-which-finished

**Source:** [Find cloud sessions and see which finished](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#find-cloud-sessions-and-see-which-finished)

## Goal and scope

Find, recognize and reopen the exact saved Codex Cloud Refinement or Execution
from Sessions across projects. Show confirmed successful and failed finishes,
including after a restart. Keep uncertain outcomes visible without attributing
them to another run. Use this machine's launch history and its existing retention.
Other hosts, other dashboards, input alerts and launch options are deferred.

## Current decisions

- `isCloudSession` already reads the saved location in the
  [host session](../../../dashboard/src/hostSession.ts). Reuse the
  [session row](../../../dashboard/src/SessionsSidebarSessionEntry.tsx), its
  saved launch subject, and [session access](../../../dashboard/src/sessionAccess.ts).
  Host, project, story and workflow are visible in the row, including for a
  retained story that no longer has an active card. Use the same opening action
  as existing Sessions and preserve the saved thread ID on both lists.
- Place a Cloud only toggle in Sessions. Apply it to open and retained finished
  entries before ordering and paging. The open sidebar figures describe the
  visible set. The closed Sessions badge continues to describe the machine.
  Omit the machine-local Running Grok Build list while filtering for cloud runs.
- The [Codex host](../../../dashboard/server/hosts/codex/cloud.ts) confirms
  a thread on `turn.started` and stops interpreting the stream there. The
  [ordinary observer](../../../dashboard/server/hosts/codex/sessions.ts) has no
  cloud endpoint. [Published session records](../../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs)
  give accepted Git ranges, and a [local report](../../../.agents/skills/dough-land/references/dashboard-completion.md)
  uses a loopback receipt. Neither presently supplies a cold hosted workflow
  outcome. Reuse the installed workflows' final outcome judgment and the
  existing Dashboard machine read and launch store. Slice 1 chooses the verified
  hosted evidence route. Skip the cloud observation when there is no safe route
  to evidence for that launch and show its outcome as unknown.
- Key the outcome to the confirmed native thread and the launch it belongs to.
  Validate project, story and workflow against the saved subject when carried by
  the evidence. Accept a terminal result once and preserve it across repeat or
  temporarily unavailable reads. A result pertains to that launched workflow,
  even if a developer later opens its thread. Explicit failure means that the
  workflow ended unsuccessfully. An unfinished handoff asking for input can
  still continue. A saved record without exact evidence remains unknown.
- Under [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md),
  confirmed launch outcomes belong to machine-local session views. Backlog,
  Preparing, Taken and Done derive from origin. If verification reads an accepted
  Git revision, reuse [the shared refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  Keep the developer's existing mark-done and report actions independent of
  evidence that the hosted workflow finished. Follow
  [ADR 0005 — Native validation and A/B testing](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
  for the distinction between isolated native acceptance and deterministic CI.
- Follow [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  and [Plain Vitest for unit tests, Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Use typed production entries, MakeMe data and the existing Dashboard page
  objects. Make the provider stand-in supply evidence at the boundary tested by
  the native probe. Leave persistence and display outcomes to the product.
- The row is 245 lines, `SessionsSidebar.tsx` 242, `launchRecord.ts` 250, and
  `hosts/codex/sessions.ts` 250 at preparation. Keep row identity rendering with
  the row's presentation and filtering with sidebar selection. If necessary,
  cohere row facts or the sidebar title controls in their own component, keeping
  the existing row action and optional-section behavior. The outcome schema
  belongs beside launch record data and can live in a small domain module. Put
  hosted observation at the Codex host boundary with an independent adapter
  for the verified native route, preserving the local observer. Slices 2–4 own
  these seams and run the affected row, sidebar and host readers.

## Decisive premises

Preparation checkout `4c9d4705f`, 2026-12-20, macOS, Node 24.21.0.

| Consumer | Observation and result | Remainder |
| --- | --- | --- |
| Legacy outcome and current list (2–5) | Read the saved Lizard refinement for `SEED-091#pr-861-rust-local-functions` with `node --experimental-transform-types --input-type=module` and passed its saved launch through `doneSessionsOf`, `openSessionsOf` and `sessionShown` with the hosted unknown observation. The current saved entry reads Done and holds no workflow completion report. Removing only `doneAt` in memory reproduces its original open “Hosted session” reading. The [actual landing](https://github.com/terryyin/lizard/commit/eef131b10a3f3650cef8349e848bd411da842b6c) adds the plan and removes the profile. `git ls-tree -r --name-only eef131b1 .planning/sessions` in Lizard contains no record at the saved native thread's ID. | This reconstruction covers list classification. The dated field report covers the original active figure. It supplies no exact legacy workflow outcome. |
| Native evidence (1, 4–7) | Codex CLI 0.179.0 accepted `codex exec --cloud --json --help` and `codex resume --cloud --no-alt-screen --help`. The [December attention trial](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#attention-research-2026-12-15) observed a workflow question as a final answer and the signed-in client reading the thread. | Help establishes invocation only. Cold read of a typed terminal workflow result, same-thread correlation, and failed/unknown discrimination require the signed-in isolated probe. |
| Saved Refinement and return (2–6) | `caffeinate -s -i npm run --silent test:e2e -- --workers=1 --reporter=line e2e/launches/agent-launch-cloud-codex.spec.ts e2e/launches/agent-launch-cloud-refinement-return.spec.ts` passed all four cases. The retained launch reopened the saved thread without another submission, and the Board read the plan after missing the publication. | These runs used the synthetic host and never supplied a confirmed workflow outcome. |
| Execution return proof (5, 7) | The one-worker E2E run selecting the two Refinement files above and `e2e/launches/agent-launch-cloud-execution-return.spec.ts` timed out after 5 seconds waiting for `completedTake`. The page had recorded Codex Cloud and showed no Taken entry at the time. Invoking the installed start directly in a fresh clone of the same synthetic fixture published the Take in 1.94 seconds. The execution-return file alone then passed using `caffeinate -s -i npm run --silent test:e2e -- --workers=1 --reporter=line e2e/launches/agent-launch-cloud-execution-return.spec.ts`. | The combined-run failure remains unexplained. The direct start and isolated pass establish a reachable route, with a reliability gap at the fixture's Take observation. |

## Proof ownership

| Story promise | Slice and discriminating observation |
| --- | --- |
| Cloud marker and identifying context in the mixed list | 2. Inspect actual rows from mixed projects and locations, including a finished row whose card is gone. |
| Find only cloud runs and open the chosen one | 3, 5. Filter both lists before paging, clear the filter and open the older chosen record rather than the newest run. The terminal resumes the chosen thread without submitting. |
| Cold outcome recovery, duplicate isolation and unknown | 1, 4. Re-read the real hosted evidence after disconnect. Through the Dashboard observation entry point, persist one matching result and leave the other launch, mismatched reports and incomplete readings alone. |
| Both kinds of finish leave the active count and remain accessible | 5. Compare the figures and sections before and after the live update and a restart, then reopen a retained session. |
| Refinement finishes queued; Execution Done requires origin closure | 6, 7. Read actual workflow output and Board placement after time away, including an explicit Execution failure without closure. |

## Ordered slices

### 1. Read a hosted workflow outcome after disconnect

Type: Behavior
Status: planned

Behavior: With no originating CLI client or Dashboard running at the moment of
finish, a fresh read on the signed-in machine identifies a known successful
result and an explicit terminal failure for their saved Codex Cloud threads.
The same read leaves an idle or question-ending thread unclassified. The read
adds no input or turn and can be repeated.

Proof: Ask Terry once for the signed-in isolated published project and authorized
usage for this probe and the final native checks in 6–7. Use the launch CLI and
flags from the production host. Obtain known ground truth for success, terminal
failure, and a question without a terminal result. Start two runs with the same
story and use the signed-in client to confirm the outcomes and saved thread IDs.
Disconnect the originating clients before observing the finishes. Try passive
retrieval of the workflow's explicit result, including a workflow-owned typed
receipt if the reachable host surface can retain it. Reconnect through a fresh
reader, read twice, and verify the conversation acquired no turn. Retain the
CLI version, exact authorized read, evidence shape, disconnect timing and observed
outcomes. Record only redacted output needed for the adapter and tests. If a cold
read cannot recover both finishes safely and distinguish the question, stop 4–7
and bring the evidence back for replanning. The list work in 2–3 can proceed.

### 2. Recognize cloud launches in the mixed Sessions list

Type: Behavior
Status: planned

Behavior: With saved local and cloud records from multiple projects, opening
Sessions identifies Codex Cloud entries at a glance and shows their project,
story and workflow. A retained row still supplies its saved subject after the
story's active card disappears.

Proof: Mount the owning sidebar with typed launch rows through the existing
frontend Sessions path. Check the visible and accessible row contents and the
existing Open action. Include two similar titles across projects, a local row
and the retained cloud row. Check narrow width and keyboard access where the
changed row contents can affect them.

### 3. Filter open and retained Sessions to cloud launches

Type: Behavior
Status: planned

Behavior: Selecting Cloud only in a mixed machine view leaves cloud records in
the open and retained lists across projects. The retained list fills from the
matching records and the sidebar figures describe the selected view. Clearing
the selection shows the mixed list again.

Proof: Drive the sidebar toggle in the Sessions frontend runner. Use open and
retained records with local entries newer than the desired cloud result, include
no matches, and cover focus, the independently scrolling retained list and the
figures. Preserve loading as a distinct reading. Exercise the chosen entry's
Open action through the existing sidebar journey (see 5 for actual resume).

### 4. Keep each confirmed outcome with its saved launch

Type: Behavior
Status: planned

Behavior: When the Dashboard reads the confirmed hosted evidence chosen in 1,
the machine observation for the matching launch carries its terminal outcome.
Another run on the same story stays open. A restarted Dashboard can still read
the settled result, including when the next provider read is unavailable.

Proof: Drive the machine session read and existing revision delivery with a real
temporary launch store and a controlled Codex boundary reproducing the probe's
typed input. Supply correct success and failure results, missing results, a
question and conflicting or mismatching identity. Observe the retained result
on the original launch across a fresh reader and a duplicate delivery. Check
that nearby records and local Codex observation still have their own readings.

### 5. Retain finished sessions and reopen the chosen thread

Type: Behavior
Status: planned

Behavior: A matching terminal outcome moves a cloud launch out of the open
Sessions count into the retained list, showing success or failure. Unknown runs
stay discoverable without a finished label. After a full Dashboard restart, the
cloud filter still finds the finished session when selected, and its Open action
resumes its own thread.

Proof: Use the production listing, figures and terminal route with the controlled
provider evidence from 4. Launch two sessions for one story and confirm a finish
for the older run. Observe one fewer active session and that the newer run is
still open. Restart the Dashboard with the same home, filter and open the older
row. Assert exact `codex resume --cloud --no-alt-screen <id>` arguments and no
second launch. Exercise the opposite outcome and absent evidence through the
same reading. Preserve local mark-done, report and retention journeys.

### 6. Confirm when hosted Refinement lands its preparation

Type: Behavior
Status: planned

Behavior: A hosted Refinement lands the plan, publishes its release of Preparing
and settles its final workflow result. The launching Dashboard recovers the
confirmed result after time away and the Board shows the queued story with its
plan. A question or a stop awaiting a decision supplies no terminal success.

Proof: Drive the installed preparation close with an isolated Git origin and
the evidence route from 1. Observe both the real workflow-produced result and
the Board after offline landing. A launch and an unrelated publication must not
generate the result. On the authorized signed-in setup from 1, repeat the native
Refinement through the candidate Dashboard, with its server stopped during
landing, and reopen the original thread after restart.

### 7. Confirm how hosted Execution ended

Type: Behavior
Status: planned

Behavior: A hosted Execution starts from a published Ready Trunk Mode story.
When wrap-up confirms success, its session reads as a successful finish and the
Board shows Done from published closure. An explicit terminal workflow failure
reads as a failed finish without manufacturing Done. A Take or progress update
alone confirms neither result.

Proof: Drive the installed Trunk Mode wrap-up path on an isolated origin for
successful and intentionally failed workflows. Observe real output on the same
outcome contract used for Refinement and verify origin independently. Use the
authorized native setup from 1 to exercise the candidate Dashboard's success
and failure cases across a disconnect. Verify both results on restart and check
that only the successfully closed story reaches Done.

## Local gates

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and the [repository test guidance](../../../AGENTS.md#test-automation). Run
long macOS checks from a fully awake Mac on AC power under `caffeinate -s -i`.
For delegated proof, compose `npm run --silent lint -- --authored &&` before
the runner, after `npm run format`. Use the `test:dashboard:frontend` Sessions
and affected navigation readers for 2–3 and 5, the `test:dashboard:backend`
launch and observation readers for 4, and `test:e2e` cloud launches and retained
Sessions consumers for 5–7. Include the installed Distribution preparation
session-close and Trunk Mode session-record cases for changed workflow output
in 6–7. Run static checks on affected dashboard/Distribution consumers after
typed changes. See [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
for native checks separate from CI.

## Preparation assessment

The plan has seven slices. Slice-plan refinement was unnecessary after placing
the hosted round-trip probe before dependent slices and giving filtering,
retention and the two installed finish paths independent proof. Both finish
paths share the same outcome contract. The early probe owns the unverified
native evidence route. The execution-return test's intermittent Take wait still
blocks readiness for slices 5 and 7 under the failure policy. Diagnose child
exit and published origin at the failing wait, then repair the failing fixture
or its environment so the full return proof is stable. Reassess against a fixed
proof path. An isolated pass by itself leaves this concern open.
