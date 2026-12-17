# Settle the frontend spec that hung in CI

**Identity:** SEED-010#settle-the-frontend-spec-that-hung-in-ci

**Source:** [Settle the frontend spec that hung in CI](../../seeds/SEED-010-learn-from-execution-retrospectives.md#settle-the-frontend-spec-that-hung-in-ci).
Provenance: an owned CI failure of SEED-010#show-a-taken-story-no-session-holds
(plan 993), first implementation commit `20016a318`.

## Goal and scope

The spec ends with a verdict on every run. The cause is proven before it is
repaired. The spec keeps its three cases: the lists share the room above their
floors, wheeling one list leaves the others where they were, and a short
window keeps every control reachable.

On 2026-12-17 the developer authorized landing plan 993 with the cause
unproven, provided this correction is queued and the probe is committed. That
exception covers that landing only; the repair stays owed here.

## Findings

- Failure: [run 49513321089](https://github.com/terryyin/open-dough/actions/runs/49513321089)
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
  use. It told the forced faults apart on macOS. It has not met a hang on
  Linux.
- Possibly related: [DD-671](../../../docs/maintainer/project-test-findings.md#dd-671),
  a hosted tester that did not connect within 60 seconds.

## Ordered slices

### 1. The held page's state names the cause

Type: Structure
Status: planned

Internal change: take the "Held at the deadline" lines from a hang of this
spec, and from them build a local reproduction that fails the same way. No
script answer with high CPU means the page is looping: capture its stack. No
script answer with no CPU means it is blocked. Script answering while the
socket does not means a lost message. This enables slice 2, which needs a
reproduction that fails before the repair.

Proof: the reproduction leaves cases 2 and 3 `pending` with no message and
prints the same lines as the hosted hang.

### 2. The spec ends with a verdict where it used to hang

Type: Behavior
Status: planned

Behavior: the proven cause arises while the spec runs → the spec passes, or
fails with a message within its own timeout, and the run ends before its
deadline.

Proof: slice 1's reproduction fails before the repair and passes after it,
with the spec's three cases intact:

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/sessions/recently-done-sessions-sidebar-three-lists-mount.spec.ts
```

Failures follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Current decisions

- Wait for the next natural hang. The developer chose this over a hosted
  repeat hunt, which at one hang seen may well find nothing. The alternative
  stays available: a temporary branch with its own workflow file that repeats
  the spec on Linux, with a stated stopping count.
- No retry, longer timeout or weaker assertion stands in for the repair.
