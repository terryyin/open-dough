# Settle the frontend spec that hung in CI

**Identity:** SEED-010#settle-the-frontend-spec-that-hung-in-ci

**Source:** [Settle the frontend spec that hung in CI](../../seeds/SEED-010-learn-from-execution-retrospectives.md#settle-the-frontend-spec-that-hung-in-ci).
Provenance: an owned CI failure of SEED-010#show-a-taken-story-no-session-holds
(plan 993), first implementation commit `20016a318`.

## Goal and scope

A developer gets a verdict from the [three-list spec](../../../dashboard/frontend-tests/sessions/recently-done-sessions-sidebar-three-lists-mount.spec.ts)
before the frontend deadline. Prove the cause of run 49513321089 before
repairing it. Keep the existing timeouts and assertions, without retries.

**Key examples**

- With all three lists crowded, drag Recently done to its floor and key it
  back up three steps. The other lists keep their floors and total room is
  conserved. Wheel Recently done from 20 to all 30 rows and reach the new
  end. Open and Running stay at 40 and 24 pixels. At 320 × 256 every header
  and control remains reachable without horizontal overflow.
- If scrolling stops revealing older sessions, case 2 must name the failed
  expectation within its own timeout, case 3 must run and the command must
  exit nonzero. Leaving both cases pending until cancellation loses that
  feedback even though CI is red.

On 2026-12-17 the developer authorized landing plan 993 with the cause
unproven, provided this correction is queued and the probe is committed. That
exception covered only that landing. This correction still owns the repair.

## Findings

- Failure: [run 49513321089](https://github.com/terryyin/open-dough/actions/runs/49513321089/job/152433450077)
  attempt 1, job `dashboard-frontend`, revision `20016a318`. Case 1 passed in
  4405 ms. Cases 2 (wheels the lists) and 3 (short window) stayed `pending`
  with no message. The other 377 files passed, the last about four minutes
  before the group deadline ended the run. The summary came 551 ms after that
  deadline.
- Rate: one hang seen. The spec passed in seven main runs checked between
  2026-12-15 and 2026-12-16 and in the next run of the same branch,
  49932447917. No other frontend hang was found among the failed frontend jobs
  of the 60 most recent CI failures.
- Forced faults in case 2, on macOS with only this spec running:

  | Fault | Runs | Cases 2 and 3 | Deadline to summary |
  | --- | --- | --- | --- |
  | Page frozen by an endless loop | 3 | pending, pending, no message | 641 to 697 ms |
  | Test socket open but mute | 3 | pending, pending, no message | 51 to 82 ms |
  | Test socket closed | 1 | pending, skipped | 38 ms |
  | CDP wheel call never answers | 1 | ordinary failure with a message, then passed | none |

- Leading hypothesis: the page's main thread froze in case 2. The record and
  the delay both match, but the delay is only suggestive, because CI ran on
  Linux with many more pages. What would freeze it is unknown.
- Not cleared: plan 993's own change. The spec mounts a Taken story, so
  `StoryCardLaunches` and the "No session here" line render in it. Reading
  that code found no loop. No base and candidate comparison was run, because
  nothing reproduced naturally.
- From Vitest 5.1.2 source: test and hook timeouts are timers inside the page,
  so a frozen page never fires them. A failed case's screenshot request has no
  page-side limit, so a lost socket message can hold a case forever.
- The frontend runner now prints "Held at the deadline" lines when a run is
  cut off (`dashboard/test-support/support/heldPages.mjs`): whether each open
  page runs script, whether its test socket answers, and each renderer's CPU
  use. It told the forced faults apart on macOS. Its response during a Linux
  hang remains unknown.
- Possibly related: [DD-671](../../../docs/maintainer/project-test-findings.md#dd-671),
  a hosted tester that did not connect within 60 seconds.

## Evidence for the next attempt

| Premise | Observation on 2026-12-17 | Limit |
| --- | --- | --- |
| A hosted recurrence can distinguish the cause (slice 1) | The original Ubuntu job reported 377/378 files and 1150/1152 cases passing, then `OPEN_DOUGH_DASHBOARD_FRONTEND_DEADLINE_MS reached`. It predates probe `538f2a513`. Since that commit the three cases passed in [49943411440](https://github.com/terryyin/open-dough/actions/runs/49943411440/job/153937117416), [49944442678](https://github.com/terryyin/open-dough/actions/runs/49944442678/job/153940470115) and [49945466959](https://github.com/terryyin/open-dough/actions/runs/49945466959/job/153943950811). [49943332050](https://github.com/terryyin/open-dough/actions/runs/49943332050/job/153936691969) was cancelled before any verdict for this file. Checked again on 2026-12-18: the two later frontend jobs, in [50199974868](https://github.com/terryyin/open-dough/actions/runs/50199974868) and [50201323584](https://github.com/terryyin/open-dough/actions/runs/50201323584), passed. The first run failed only in its e2e shards. | None supplied held-page evidence for this hang. No causal replay yet. |
| The focused command below detects a real scroll regression (slice 2) | In this preparation worktree at `6563cc78a`, macOS, Vitest 5.1.2 Chromium, all three passed. Temporarily removing the `revealIfNearEnd` call from `RecentlyDoneSessions.onScroll` left 20 rows. The length assertion at line 210 expected 30, case 3 passed and the command exited 1. Restoring the call gave 3/3 passing again. | Establishes ordinary failure reporting and the wheel assertion only. The single file never reproduced the hosted stall. |

## Current decisions

- The developer chose the next natural hang. Reassess when one occurs.
  A temporary Linux repeat workflow would need a separate developer choice
  and a stopping count. Do not start a waiting session or run a campaign.
- Reuse [groupVitest](../../../dashboard/test-support/support/groupVitest.mjs)
  and [heldPages](../../../dashboard/test-support/support/heldPages.mjs).
  They query pages and testers before cancelling on **either** deadline or
  interrupt. The renderer sample lists processes across the browser without
  mapping them to cases. A busy renderer alone cannot establish a loop in
  this spec. A missing socket reply alone cannot identify a lost message.
- Following [ADR 0002, principles 2 and 7](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md),
  repair the demonstrated cause at its owner. Follow the [North Star](../../NORTH-STAR.md)
  topics “Make production code directly testable instead of growing test support”,
  “Act as soon as the page allows” and “Plain Vitest for unit tests; Playwright only for E2E”.
  Keep the existing mounted Chromium journey with native input and assertions
  on its effects. Add no wrapper or artificial wait.

## Ordered slices

### 1. Reproduce the hosted stall at the operation that stopped

Type: Structure
Status: planned

Internal change: isolate one reproducible trigger for slice 2. Preserve
the ordinary journey and confirm it stays green with the trigger removed.
Use one matching natural failure, identified before Take. Read
its “Held at the deadline” lines alongside the actual deadline error and the
spec's case results in `dashboard-frontend-failure-output` (`vitest.json`,
[retained seven days](../../../.github/actions/keep-dashboard-reports/action.yml)).
Record the run, attempt, SHA and relevant excerpt here. Exclude interruptions,
other files and tester startup failures. Match page and socket by tester ID
and establish which test was running before attributing a stall.

Proof: use the replies to choose one discriminating trace, such as a stack
from an unresponsive page or a pending request on a responsive page. Check
that the implicated path also ran at `20016a318`. Locally replay it with
and without the trigger. Require case 1 passing, cases 2 and 3 silently
pending to the deadline, compatible probe replies **and** evidence tying the
blocked operation to the trigger. Keep the relevant hosted load and timing
conditions or show why the differences do not matter. Record the exact
command, workload and comparison. Keep deliberate failures out of delivery.
If the evidence is ambiguous or the replay differs, stop before slice 2 and
revise the diagnosis. A forced freeze can mimic the symptom.

### 2. The spec ends with a verdict where it used to hang

Type: Behavior
Status: planned

Behavior: under slice 1's trigger, a working sidebar passes all three cases.
A real defect still produces a timely case failure as in the second example.
Neither holds the group to its deadline.

Proof: replay the same failing setup before and after the smallest causal
repair. Verify the three normal cases and the reversible scroll fault above,
including the exit status and third verdict. Restore the fault-free source.
Check affected callers if the repair is shared. Confirm all three named cases
and timely group completion in the candidate's ordinary Ubuntu
[frontend job](../../../.github/workflows/ci.yml) running
`npm run test:dashboard:frontend`. A green run alone cannot establish cause.

## Verification and delivery

Both slices use this focused command for the ordinary journey. For the
diagnostic replay only, supply the matching group budget as an absolute
epoch in milliseconds via `OPEN_DOUGH_DASHBOARD_FRONTEND_DEADLINE_MS`
when launching the runner. The local default is unbounded.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/sessions/recently-done-sessions-sidebar-three-lists-mount.spec.ts
```

For long local macOS checks under [AGENTS.md](../../../AGENTS.md), verify
AC with `pmset -g batt` and run fully awake under `caffeinate -s -i`.
Apply MakeMe and page-object selection before test edits. Keep the usual
independent refactoring, staged checks, delivery and CI review. Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
throughout.

## Concern evidence

Slice-plan refinement retained two slices. The first isolates a single
trigger and control. The second uses that same comparison to verify one
repair while preserving the existing verdicts. Neither slice delivers a
deliberately failing test.

Slice 1 lacks a natural hosted capture linking this spec's stall to a
specific operation. Waiting for a recurrence cannot fit a bounded probe.
Reassess from the next matching job before Take. Until then slice 2 has
no failing replay against which to judge or size a repair.
