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

- This plan uses Story Branch Mode. For hosted Execution, follow the
  [cloud branch policy](https://github.com/terryyin/open-dough/blob/1d2f96367d34dc2658925ff75d7c22602d0eee40/.planning/seeds/SEED-339-dashboard-cloud-agent-launches.md#run-tasks-with-claude-code-in-the-cloud).
  The candidate Board now starts hosted Execution in Story Branch Mode
  through the published hosted-start guard. Verify the actual guard and
  published Ready stories before the native Execution check in 8.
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
  existing Dashboard machine read and launch store. Slice 1 verified that an
  exact Git ref can carry a workflow-owned receipt through a disconnect. Terry
  approved one dedicated ref per project with one immutable receipt per launch.
  Publish workflow judgments on `refs/heads/open-dough/hosted-outcomes` on the
  configured origin. An absent or unreadable receipt keeps a run unknown. The
  Board still reads actual closure from origin.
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

## Execution context

The Dashboard's established Take assigned Rio-chan to this Story Branch
execution as `dashboard-territory.local-open-dough`. The worktree is
`.worktrees/find-cloud-sessions-and-see-which-finished` under the local
Open Dough integration checkout, on
`codex/find-cloud-sessions-and-see-which-finished`. The starting revision is
`e7584756a69a9bb507092fd22bd69090fb81184f`. Origin accepted the Take
`6d9c606893fe5345dbf8ae706596fe0a5bc1e0c0` on `main` and that story branch.
Origin accepted the row increment `8b83754efb466e6283f3a7a164ff95eefd779af2`
on the story branch with CI observation attached.
The filter increment `e8a5f7c21362c75a01bd414734ad24a62422ca5a` passed
[story branch CI](https://github.com/terryyin/open-dough/actions/runs/50603218113).

GitHub Actions `ci.yml` observes Story Branch delivery. Codex coordinator
`rio-5cd8d56f` armed `/tmp/dough-ci-501/watch-2gSSBR` for the origin story
branch in this checkout (cell `g108:10`, command session `96864`, PID `88137`).
That observer stopped at the first handoff. The observer of the probe
increment at `/tmp/dough-ci-501/watch-UefvL4` also stopped. The resumed
coordinator uses `/tmp/dough-ci-501/watch-8BMmRU` (cell `g122:6`, command
session `90221`, PID `75074`).

Terry authorized the signed-in outcome probe on the isolated repository
`terryyin/open-dough-cloud-probe`. At the Take revision the
[Board eligibility](../../../dashboard/src/cloudStory.ts) and
[server admission](../../../dashboard/server/cloudLaunchAdmission.ts) both
require a Trunk Mode plan for hosted Execution. Recheck before the native
Execution part of slice 8.

## Decisive premises

Preparation checkout `4c9d4705f`, 2026-12-20, macOS, Node 24.21.0.

| Consumer | Observation and result | Remainder |
| --- | --- | --- |
| Legacy outcome and current list (2–5) | Read the saved Lizard refinement for `SEED-091#pr-861-rust-local-functions` with `node --experimental-transform-types --input-type=module` and passed its saved launch through `doneSessionsOf`, `openSessionsOf` and `sessionShown` with the hosted unknown observation. The current saved entry reads Done and holds no workflow completion report. Removing only `doneAt` in memory reproduces its original open “Hosted session” reading. The [actual landing](https://github.com/terryyin/lizard/commit/eef131b10a3f3650cef8349e848bd411da842b6c) adds the plan and removes the profile. `git ls-tree -r --name-only eef131b1 .planning/sessions` in Lizard contains no record at the saved native thread's ID. | This reconstruction covers list classification. The dated field report covers the original active figure. It supplies no exact legacy workflow outcome. |
| Native evidence (1, 4–8) | The authorized signed-in probe in slice 1 read the exact Git receipts for success and explicit failure after disconnect. The completed question had no receipt and remained unknown. | The probe publisher is controlled. Slices 7–8 own installed workflow proof. Slice 4 verifies concurrent appends on the approved shared ref. |
| Saved Refinement and return (2–7) | `caffeinate -s -i npm run --silent test:e2e -- --workers=1 --reporter=line e2e/launches/agent-launch-cloud-codex.spec.ts e2e/launches/agent-launch-cloud-refinement-return.spec.ts` passed all four cases. The retained launch reopened the saved thread without another submission, and the Board read the plan after missing the publication. | These runs used the synthetic host and never supplied a confirmed workflow outcome. |
| Execution return timing (6, 8) | At `adec0ff9d` on macOS, holding the simulated receipt for six seconds reproduced the five-second timeout. The installed start exited 0 and the published SHA matched the isolated origin. With the repaired fixture, the same delay passed the full return journey in 14.0 seconds. | The original timeout had no child telemetry. This reproduces a false timeout without assuming the cause of that earlier run. |
| Execution return after [repair](https://github.com/terryyin/open-dough/commit/a87843e7414570f823999e71a3e2f360e2ba30fa) (6, 8) | On the same Mac, `npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 --reporter=line e2e/launches/agent-launch-cloud-*.spec.ts` passed all nine cases. At `a87843e74` the original three-file selection (both Refinement files above and `agent-launch-cloud-execution-return.spec.ts`) passed all five. The receipt matched origin, the Board read closure after time away and the retained terminal reopened the original thread without resubmission. An injected clone failure reported Git exit 129. | The controlled host exercises the existing launch path. It establishes neither native outcome recovery nor cloud branch admission. |
| Story Branch integration (8) | At `51fc49fd4`, `caffeinate -s -i node --test --test-concurrency=1 Distribution/tests/skills/dough-story-wrap-up/{story-branch-session-record,closure-story-branch-cleanup}.test.mjs` passed both cases. After integration the record survived branch removal and retained only the session’s published changes. | These cases establish installed integration and cleanup. Slice 8 still owns hosted workflow outcomes and Board observations before and after merge. |

## Proof ownership

| Story promise | Slice and discriminating observation |
| --- | --- |
| Cloud marker and identifying context in the mixed list | 2. Inspect actual rows from mixed projects and locations, including a finished row whose card is gone. |
| Find only cloud runs and open the chosen one | 3, 6. Filter both lists before paging, clear the filter and open the older chosen record rather than the newest run. The terminal resumes the chosen thread without submitting. |
| Cold outcome recovery, duplicate isolation and unknown | 1, 4, 5. Re-read the real hosted evidence after disconnect. Through the Dashboard observation entry point, persist one matching result and leave the other launch, mismatched reports and incomplete readings alone. |
| Both kinds of finish leave the active count and remain accessible | 6. Compare the figures and sections before and after the live update and a restart, then reopen a retained session. |
| Refinement finishes queued; Execution Done requires origin closure | 7, 8. Read actual workflow output and Board placement after time away, including an explicit Execution failure without closure. |

## Ordered slices

### 1. Read a hosted workflow outcome after disconnect

Type: Behavior
Status: done

Behavior: With no originating CLI client or Dashboard running at the moment of
finish, a fresh read on the signed-in machine identifies a known successful
result and an explicit terminal failure for their saved Codex Cloud threads.
The same read leaves an idle or question-ending thread unclassified. The read
adds no input or turn and can be repeated.

Proof: Ask Terry once for the signed-in isolated published project and authorized
usage for this probe and the final native checks in 7–8. Use the launch CLI and
flags from the production host. Obtain known ground truth for success, terminal
failure, and a question without a terminal result. Start two runs with the same
story and use the signed-in client to confirm the outcomes and saved thread IDs.
Disconnect the originating clients before observing the finishes. Try passive
retrieval of the workflow's explicit result, including a workflow-owned typed
receipt if the reachable host surface can retain it. Reconnect through a fresh
reader, read twice, and verify the conversation acquired no turn. Retain the
CLI version, exact authorized read, evidence shape, disconnect timing and observed
outcomes. Record only redacted output needed for the adapter and tests. If a cold
read cannot recover both finishes safely and distinguish the question, stop 4–8
and bring the evidence back for replanning. The list work in 2–3 can proceed.

On 2026-12-20 Codex CLI 0.179.0 ran the controlled workflow in the authorized
published project at `666fb35d2`. Three confirmed launches for the same saved
story and workflow used `codex exec --cloud --json` with distinct launch
references. Each originating process exited immediately after `turn.started`.
The success and failure outcome timestamps followed disconnection by 84 and
107 seconds respectively. The launch receipt joined each reference to its
confirmed native thread. A fresh `codex resume --cloud --no-alt-screen <id>`
showed the matching success, terminal failure and unanswered question without
submitting input. A second question read replayed the same original exchange.

Two independent `git ls-remote --refs`, exact-ref fetch and pinned file reads
recovered versioned JSON receipts for
[success](https://github.com/terryyin/open-dough-cloud-probe/commit/203924172c2d117e773943a9e1ab802a14d53926)
and [failure](https://github.com/terryyin/open-dough-cloud-probe/commit/fdf24a85777e29a674b7bcea6222f982b4d3cd3b).
Each commit added only the receipt and descended directly from the pinned base.
The receipt contains the project, story, workflow, launch reference, explicit
outcome, exit code and timestamp. The question's exact ref was absent and its
outcome stayed unknown. The two reads agreed, and the project's `main` tip
remained at the base. These reads never contact the thread. The local App
Server's `thread/read` returned `-32600` for the exact failure and question
threads. Git receipts are the verified machine-readable route. The native
terminal replay supplies independent ground truth. The Dashboard's
`syncedReviewRepository` and `recordTextAt` also fetched both exact refs and
read the same two receipts at their pinned commits.

The successful probes and the two Git reads are retained under the checkout's
`open-dough/evidence` Git path. An initial launcher exited before capturing
confirmation because its Python version lacked the timeout operation. Its
reference remained unclassified. The successful case used a fresh reference
and a supported interpreter. The probe did not run actual preparation or
execution on the fixture story.

The approved project ref retains minimal published workflow evidence. Sessions
continues to discover only this machine’s retained launches. The Dashboard's
read does not mutate or prune published receipts. Keep the proof independent
of Board state and reuse the shared Review repository and pinned reads.

### 2. Recognize cloud launches in the mixed Sessions list

Type: Behavior
Status: done

Behavior: With saved local and cloud records from multiple projects, opening
Sessions identifies Codex Cloud entries at a glance and shows their project,
story and workflow. A retained row still supplies its saved subject after the
story's active card disappears.

Proof: Mount the owning sidebar with typed launch rows through the existing
frontend Sessions path. Check the visible and accessible row contents and the
existing Open action. Include two similar titles across projects, a local row
and the retained cloud row. Check narrow width and keyboard access where the
changed row contents can affect them.

Accepted proof comes from the mounted Sessions cases in
[`sessions-sidebar-cloud.spec.ts`](../../../dashboard/frontend-tests/sessions/sessions-sidebar-cloud.spec.ts).
The same-titled cloud rows show distinct projects and workflows beside a local
row. The retained row supplies its saved context without a Board card at
350 px. Keyboard activation passes each chosen thread to the terminal panel.
The affected frontend selection passed 153 cases across 55 files. The existing
[cloud launch journey](../../../e2e/launches/agent-launch-cloud-codex.spec.ts)
passed all three cases, including the Board card label and exact hosted resume
through the controlled client. Authored lint and both typechecks passed.

The Board and sidebar reuse one cloud host label. The row retains the existing
access controls and keeps its cloud context in the saved launch presentation.
The coordinator found no further refactor candidate in these affected paths.

### 3. Filter open and retained Sessions to cloud launches

Type: Behavior
Status: done

Behavior: Selecting Cloud only in a mixed machine view leaves cloud records in
the open and retained lists across projects. The retained list fills from the
matching records and the sidebar figures describe the selected view. Clearing
the selection shows the mixed list again.

Proof: Drive the sidebar toggle in the Sessions frontend runner. Use open and
retained records with local entries newer than the desired cloud result, include
no matches, and cover focus, the independently scrolling retained list and the
figures. Preserve loading as a distinct reading. Exercise the chosen entry's
Open action through the existing sidebar journey (see 6 for actual resume).

Accepted proof in
[`sessions-sidebar-cloud-filter.spec.ts`](../../../dashboard/frontend-tests/sessions/sessions-sidebar-cloud-filter.spec.ts)
exercises both lists across projects, the visible title figures, and the closed
machine badge. The retained page fills with cloud matches before revealing older
results, scrolls independently, and opens the chosen saved thread. The loading
case distinguishes a pending read from empty results and clears by keyboard.
The Grok section releases its room while filtered and restores its expansion
when cleared. The corrected candidate passed 160 frontend cases across 58 files,
16 focused E2E cases, authored lint and both typechecks. The E2E readers include
the short zoomed sidebar, list resizing, retained paging and reopening, and
the host figures. Slice 6 owns the actual Codex resume arguments.

The filter selects the records once in the sidebar and uses the existing list
and sizing owners. The header keeps the title figures together with the filter.
The coordinator found no further refactor candidate in the affected paths.

### 4. Publish immutable receipts on one project ref

Type: Behavior
Status: done

Behavior: A workflow with an authorized launch reference and a settled result
can append a small receipt on origin's dedicated outcome ref. Simultaneous
finishes each keep their receipt even when the ref was absent or both started
from the same tip. Replaying a matching outcome preserves the accepted receipt.
Conflicting evidence for the same launch is refused. Trunk and story refs are
independent.

Proof: Exercise the installed writer on an isolated origin with simultaneous
independent publishers. Read the resulting commits and receipt files through a
fresh Git client. Prove concurrent creation and append, exact launch ownership,
idempotency, refusal of a competing result for one launch, and unchanged trunk
and story refs. Keep the publisher's typed receipt schema and ref together for
the Dashboard reader. Reuse the existing bounded Git transport and exact-candidate
publication logic where it fits. Publish only after the workflow has made its
terminal judgment. The launch wiring and actual workflow close remain in 7–8.

The [installed writer](../../../Distribution/src/skills/dough-execute-plan/scripts/hosted-outcome-publication.mjs)
and [receipt contract](../../../Distribution/src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs)
own the shared ref, its project marker and the immutable launch files.
The [six focused cases](../../../Distribution/tests/skills/dough-execute-plan/hosted-outcome-publication.test.mjs)
passed with authored lint and both typechecks. A real pre-receive barrier
held distinct candidates at an identical old tip for both an absent ref and
an existing ref. The losing contender appended from the winning commit. A
fresh clone recovered both outcomes and confirmed unchanged trunk and story
refs. Replays preserved the original receipt, conflicts preserved origin,
and a rejected push supplied no receipt. The writer's stricter verification
of both origin URLs serves its publication boundary. The coordinator found
no further refactor candidate in the affected paths.

### 5. Keep each confirmed outcome with its saved launch

Type: Behavior
Status: done

Behavior: When the Dashboard reads the project outcome ref established in 4,
the machine observation for the matching launch carries its terminal outcome.
Another run on the same story stays open. A restarted Dashboard can still read
the settled result, including when the next provider read is unavailable.

Proof: Drive the machine session read and existing revision delivery with a real
temporary launch store and the shared pinned Git read over a controlled origin
that publishes the typed receipts from 4. Supply correct success and failure results, missing results, a
question and conflicting or mismatching identity. Observe the retained result
on the original launch across a fresh reader and a duplicate delivery. Check
that nearby records and local Codex observation still have their own readings.

The [machine observation proof](../../../dashboard/backend-tests/sessions/hosted-outcome-observation.spec.ts)
passes against an isolated Git origin and the real machine launch document.
It observes a new Sessions revision with the two exact outcomes, leaves the
question and invalid bindings unsettled, and preserves the local Codex read.
The first accepted receipts survive a conflicting publication, a lifecycle
rewrite and a fresh Dashboard reader while origin is unavailable. Both the
31-case backend selection and the focused check after consolidating host
reference extraction passed with authored lint and typechecks.

The signed-in proof in 7 found that older Dashboard versions rewrite the
shared launch document without the newer hosted fields. Persist the exact
binding and accepted result next to that document and restore them only onto
the same launch. The [mixed-version regression](../../../dashboard/backend-tests/sessions/hosted-outcome-compatibility.spec.ts)
exercises both rewrites, an unavailable origin in a fresh reader, a later
launch reusing a thread, and recovery from a damaged hosted-evidence file.
Ordinary backups also capture the restored fields after an older rewrite.
Authored lint, typechecks and 27 backend cases in nine files passed.
The independent review found no further refactor candidate.

### 6. Retain finished sessions and reopen the chosen thread

Type: Behavior
Status: done

Behavior: A matching terminal outcome moves a cloud launch out of the open
Sessions count into the retained list, showing success or failure. Unknown runs
stay discoverable without a finished label. After a full Dashboard restart, the
cloud filter still finds the finished session when selected, and its Open action
resumes its own thread.

Proof: Use the production listing, figures and terminal route with the controlled
provider evidence from 5. Launch two sessions for one story and confirm a finish
for the older run. Observe one fewer active session and that the newer run is
still open. Restart the Dashboard with the same home, filter and open the older
row. Assert exact `codex resume --cloud --no-alt-screen <id>` arguments and no
second launch. Exercise the opposite outcome and absent evidence through the
same reading. Preserve local mark-done, report and retention journeys.

The [restart journey](../../../e2e/launches/agent-launch-cloud-outcome-retention.spec.ts)
starts with three saved launches for one queued story. Two real Git receipts
move the active count from three to two to one through the revision stream.
Each retained row exposes the confirmed outcome. The third stays open. Removing
the isolated outcome ref and restarting the server preserves the two results.
Opening the older row resumes its exact Cloud thread and submits no turn.
The Board still reads the story as queued.

The [retention check](../../../dashboard/backend-tests/launches/hosted-outcome-retention.spec.ts)
covers both sides of the existing 30-day boundary and the independent manual
Done mark. The focused frontend selection passed 138 cases, the backend
selection passed four, and four existing Board and reopen E2E cases passed.
The final age-label check covered the restart journey and five age or touch
cases. The same finish-time rule drives sidebar selection, row age and
retention. The coordinator found no further refactor candidate.

### 7. Confirm when hosted Refinement lands its preparation

Type: Behavior
Status: done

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

The story branch includes trunk `189c175bb` to preserve the published Cloud
opening settings and GraphBuild labels. The reconciled candidate passed the
12 focused frontend cases and four Cloud E2E cases before slice 7.

The controlled [installed close proof](../../../Distribution/tests/skills/dough-story-refinement/hosted-refinement-outcome.test.mjs)
observed Preparing, an accepted plan and release, and worktree retirement.
Only the final hosted outcome operation created the receipt. The
[Dashboard return journey](../../../e2e/launches/agent-launch-cloud-refinement-return.spec.ts)
checked the admitted handoff and its saved UUID, a question with an unrelated
publication, a disconnected close, and a same-thread reopen after restart.
The published opening model and effort still reach the Cloud launch. The
silent Distribution gate passed both named cases, four Cloud E2E cases
passed, and authored lint and typechecks passed. The installed writer remains
optional at the admitted revision for predecessor installations.

The authorized signed-in launch on `terryyin/open-dough-cloud-probe` opened
`SEED-006#find-atlases` in thread `6b27becd-c138-83ec-9b9a-e37f539a509c`.
With the candidate Dashboard stopped, the workflow published a matching
failure receipt at `07dc03b5d9f199a8b2b857a0a715ec2473ad8884`. Reopening
the original native conversation confirmed `hosted-start-refused`. The probe's
installed preparation assignment required `--hosted-start`, which this
Dashboard did not supply. The probe stayed queued on
`d2dbe1522db7f570845ab15d1f3195d6dc8cf0cb` with no Preparing or plan.
The older Dashboard's shared launch-record schema also reproduced stripping
the candidate's hosted binding and result in a full rewrite.

After restoring this probe's missing binding from its confirmed first input,
the restarted Dashboard showed `Codex Cloud · Failed` in Recently done,
retained the Git receipt's original outcome time, and reopened the exact
saved thread from that row without starting another turn. This verifies the
native failure return. It used the original failure receipt and one local
restoration of the binding that the pre-repair Dashboard lost.

The [supplier completion](https://github.com/terryyin/open-dough/commit/692352cefef8a514dfab324a8e5a451e35cdcaf7)
published the guarded hosted-start contract before the candidate reconciled
with `08c68ede8`. Terry approved one successful Refinement and two Story Branch
Execution probes on the disposable project. The scheduled watch located the
published dependency and paused before any launch because it lacked the
connected machine. The resumed session has the machine and signed-in CLI.
The reconciled candidate passed 62 focused frontend cases, 36 backend cases,
five installed workflow cases and four Cloud browser cases. The latter cover
the guarded pin and exact launch receipt authority in the same opening call.
The disposable project passed its configured check at `e33eb9a8`, and the
candidate Board offered the queued Refinement and both Ready Story Branch
Execution stories before any native submission.
Native `SEED-007#hang-coats` confirmed thread
`6b29a94f-64d4-83ec-9861-49822000c0a8` with binding
`26ab0f46-1922-43d1-ae03-ea97c14a8c58`. While the candidate Dashboard was
stopped, the probe published Preparing at `138445b`, the accepted plan and
release at `60d0180`, the session record at `28343cb`, and its exact success
receipt at `77b400d`. On restart the Board showed the story in Backlog with
the plan, Recently done displayed `Succeeded`, and opening that row attached
the original thread without sending another turn or restoring the binding.

### 8. Confirm how hosted Execution ended

Type: Behavior
Status: done

Behavior: A hosted Execution starts from a published Ready story in Story
Branch Mode. The Board remains Taken while closure exists only on the story
branch. After wrap-up merges closure into origin's main branch and confirms
success, Sessions shows a successful finish and the Board shows Done.
An explicit terminal workflow failure shows a failed finish without moving
the story to Done. A Take or progress update alone confirms neither result.

Proof: Drive the installed Story Branch wrap-up path on an isolated origin for
successful and intentionally failed workflows. Check the published main
branch before and after integration, including a failure before merge.
Observe real output on the same outcome contract used for Refinement. Use the
authorized native setup from 1 to exercise the candidate Dashboard's success
and failure cases across a disconnect. Verify both results on restart and check
that only the successfully closed story reaches Done.

The [isolated Git proof](../../../Distribution/tests/skills/dough-story-wrap-up/hosted-execution-outcome.test.mjs)
ran the installed Story Branch Take, increment publisher, branch closure,
integration, session record and retirement. The Take and branch-only closure
kept trunk Taken and supplied no receipt. Once integration and retirement
settled, the writer published the exact success and trunk showed Done. The
separate explicit failure supplied its exact receipt while trunk stayed Taken.

The [controlled Dashboard journey](../../../e2e/launches/agent-launch-cloud-execution-return.spec.ts)
observed the authorized receipt context and its UUID on the confirmed native
thread. The existing cloud settings, retained access and Board return paths
still passed. Four Distribution test files, six E2E cases, authored lint and
typechecks passed. The launch handoff now reuses the same capability check and
receipt shape for Refinement and Execution.

The [published supplier change](https://github.com/terryyin/open-dough/commit/692352cefef8a514dfab324a8e5a451e35cdcaf7)
admits Codex Cloud Execution in Story Branch Mode. The new candidate pairs
that start's published pin and guarded launch instruction with the exact
outcome binding. Use separate Ready stories for the authorized native success
and terminal failure so their published Done and Taken states can be observed
independently after the Dashboard disconnects.

Native `SEED-008#find-map-guides` confirmed thread
`6b29aca6-5cd0-83ec-b128-b107ee2d4097` with binding
`bd9e2fda-bf8e-4e6e-832b-542203143802`. First `main` held only Take
`363d049` while work `889680c` and final closure `bddd719` advanced the
story branch. The Dashboard stayed stopped while `main` accepted the closure,
the session record `d072ce8` landed, the story branch was removed, and the
exact success receipt was published at `233f07e`. On restart the Board
showed Done, Sessions showed `Succeeded`, and the row opened the original
thread without sending another turn.

Native `SEED-009#find-information-desk` confirmed thread
`6b29afab-ec3c-83ec-a0b7-01959273f0b5` with binding
`ed8ba6e5-387f-484c-8af8-d99df5244056`. The probe published Take `1e4e68d`
and the authorized terminal failure receipt at `9858e2d` while the Dashboard
was stopped. The probe main remained at the Take and its README stayed intact.
On restart the Board still showed Taken, the retained session showed
`Failed`, and its row reopened that exact thread without sending a turn.

## Execution complete

Product advice: Keep the current direction. The saved session and exact hosted
receipt give Sessions enough evidence to distinguish confirmed finishes from
unknown outcomes. Published story state governs the Board. The native checks
proved the successful Refinement, the integrated Execution and the terminal
failure across restarts. The production reader uses the shared published Git
refresh, and the writer, exact binding and browser journeys protect separate
parts of the workflow. No product correction is proposed.

## Local gates

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and the [repository test guidance](../../../AGENTS.md#test-automation). Run
long macOS checks from a fully awake Mac on AC power under `caffeinate -s -i`.
For delegated proof, compose `npm run --silent lint -- --authored &&` before
the runner, after `npm run format`. Use the `test:dashboard:frontend` Sessions
and affected navigation readers for 2–3 and 6, the `test:dashboard:backend`
launch and observation readers for 5, and `test:e2e` cloud launches and retained
Sessions consumers for 6–8. Run the focused installed writer proof for 4. Include the installed Distribution preparation
session-close and Story Branch session-record cases for changed workflow output
in 7–8. Run static checks on affected dashboard/Distribution consumers after
typed changes. See [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
for native checks separate from CI.

## Preparation assessment

Retain eight slices. The first probe tested whether a disconnected Dashboard
can recover a hosted result. Slices 2–3 delivered the row and filter.
Slice 4 settles concurrent publication on the shared ref. Slices 5–6 cover
matching, persistence and return. Slices 7–8 exercise the two distinct
workflow completion paths.
The repaired return test verifies the published Take, offline closure and
same-thread return. The signed-in probe now confirms cold Git receipt recovery.

## Story obligations

### G1. Confirm a production source for exact hosted outcome receipts

Reported: slice 1 — "The local App Server refused reads of both hosted threads. Exact Git receipts worked in the probe, and real launches need authority to publish them."
Story clause: "Match finish evidence to the exact launch so two runs on one story can have different outcomes."
Disposition: proved by slice 5: dashboard/backend-tests/sessions/hosted-outcome-observation.spec.ts and the shared-ref writer proof in slice 4
