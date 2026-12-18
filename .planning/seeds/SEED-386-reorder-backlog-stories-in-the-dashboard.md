---
id: SEED-386
status: active
planted: 2026-11-16
planted_during: Request to reorder dashboard backlog stories by drag and drop and publish them explicitly
trigger_when: selected from the product backlog
scope: epic
---

# SEED-386 — Reorder backlog stories in the dashboard

## Why this matters

A developer deciding what to work on next can see priorities on the Board
but has to leave it to change them. On a phone, a developer should be able
to try several moves, see what is unsaved and publish one deliberate change
without losing someone else's work.

## Alternatives and order

Leaving priority changes to the existing backlog command is safe but breaks
the mobile workflow. Saving every drop would publish intermediate choices.
Start with an explicit Save and learn whether the handle and draft are usable
even when a fresh edit is needed after a collision. Then keep compatible
changes, then automate disputed ones. Drop automation first, then reconciliation
if necessary. Each earlier stopping point protects published work.

Effort is relative. S covers a local interaction, M extends an existing
workflow, L crosses the Board and project workflows.

## Stories

<a id="reorder-backlog-stories-in-the-dashboard"></a>

### Reorder backlog stories in the dashboard

**Identity:** SEED-386#reorder-backlog-stories-in-the-dashboard

```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1012-reorder-backlog-stories-in-the-dashboard/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"cc851747db23586ea129e847fd335fd747c96d9e31930dd2752c6b53887499c6","plan":"1c918bb20a7c058fe58809ec62e13df9684324629538677d7cfb5059e34e5af2"}}
```

#### Goal

A developer can try priorities on a phone or desktop and publish the chosen
order directly from the Board. Until Save succeeds, the developer can tell
which order is private and avoid overwriting someone else's backlog change.

#### Scope

- Give each queued Story card a thick left border that doubles as a generous
  touch handle. Start sorting there only. Keep scrolling, column paging,
  selection, inspection and card actions available away from the handle.
  Only priority changes. Taken and Recently done are outside the sort.
- Keep a draft in this browser tab for the selected project. No edit request
  before Save. Derive displayed priorities from draft order. Returning to
  the original order clears the edit. Reload recovery is outside scope.
- While edited, tint the entire Backlog column independently of selection.
  Above all stories, on the right by Near-future direction, show a status
  line and **Save** and **Cancel** controls with accessible names. Keep them
  reachable on narrow screens. Hide the bar and tint when clean.
- Save publishes one reorder commit to the configured origin branch. Preserve
  all other content. Cancel discards the draft without writing. A changed
  product backlog file since editing began makes the draft stale, including
  a change first detected during Save. Only Cancel remains available for
  that edit. Reconciliation and AI recovery belong to the next two stories.
- Use a proven touch sorter. Never simulate dragging in E2E or unit tests.
  Keep only very fast checks. Omit a slow case. Long local macOS gates, if
  needed, require an awake machine on AC under the project rules.

#### Key examples

1. With A, B, C queued, drop B back in place. Nothing changes. Move B
   above A, then C above A. The Board reads B, C, A with priorities 1–3,
   a tinted Backlog and **Edited · Save · Cancel**. Others still see A, B, C.
   Cancel restores A, B, C. Moving everything back by hand also clears Edited.
2. Save B, C, A while someone changes only a source file. The next reader
   sees B, C, A on origin with that file intact. Clear the bar and tint only
   after acceptance. A second click during Save cannot publish twice.
3. While B is above A locally, someone adds D, takes C or changes the order.
   Show **Edited · Incoming changes**, keep the unsaved indication and
   disable Save and further moves. Cancel shows the latest Board, including
   the other person's change. The same rule protects a last-moment race.
4. Publication fails without a competing edit. Show why, keep the draft and
   allow retry or Cancel. If the result is uncertain, check origin before
   retrying. A late refresh must not undo a confirmed save or label it a
   conflict.

**Effort hypothesis** — L, medium confidence. Assumes existing Git workflows
can publish a guarded reorder. No prerequisite.

<a id="save-a-reorder-over-compatible-backlog-changes"></a>

### Save a reorder over compatible backlog changes

**Identity:** SEED-386#save-a-reorder-over-compatible-backlog-changes
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-386#save-a-reorder-over-compatible-backlog-changes","dependencies":[{"supplier":{"identity":"SEED-386#reorder-backlog-stories-in-the-dashboard","href":"seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#reorder-backlog-stories-in-the-dashboard"},"implementation":"Replace the incoming-change Save restriction on the Board.","rationale":"Without a guarded draft and Save there is no user edit to reconcile. A separate editor would duplicate that workflow.","condition":"A developer can draft an order on the Board, save against unchanged origin and see an incoming change with Cancel available.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

Let the developer keep an edit when another change arrives. Retain the
incoming-change warning and offer Save as well as Cancel. On Save, commit
the draft against its original base in an owned workspace and rebase it onto
fresh trunk through the backlog-aware Git adapter. Publish only a verified
reconciliation. A local commit alone never clears the edit.

If I move B above A while someone adds D and takes C, saving should retain
B above A, D in the queue and C in Taken. Preserve independent priority
changes too. If the orders cannot be reconciled safely, stop before pushing,
explain the conflict and preserve the draft and both inputs. I can still
cancel and start over. Compatible edits already save me repeating the work.

**Effort hypothesis** — M, medium confidence assuming reuse of the existing
reconciliation rules. Depends on the editable Board and explicit Save.

<a id="resolve-a-backlog-reorder-conflict-in-a-session"></a>

### Resolve a backlog reorder conflict in a session

**Identity:** SEED-386#resolve-a-backlog-reorder-conflict-in-a-session
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-386#resolve-a-backlog-reorder-conflict-in-a-session","dependencies":[{"supplier":{"identity":"SEED-386#save-a-reorder-over-compatible-backlog-changes","href":"seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#save-a-reorder-over-compatible-backlog-changes"},"implementation":"Hand an unresolved reorder to a dedicated Taken task.","rationale":"A warning alone cannot distinguish an incompatible reorder from a clean integration. Starting earlier would duplicate reconciliation or open unnecessary tasks.","condition":"Save reconciles compatible changes and leaves an actual order conflict unpublished with the base, draft and incoming version recoverable.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

When Save encounters a real order conflict, spare the developer a manual
Git repair. Create one dedicated Taken task and start an AI session with
the project's default tool and settings. Give it the base, the intended
moves and the incoming order. Keep the original stories in their own states.
Do not launch for an ordinary network failure or a clean reconciliation.

When the session resolves the order, validate against current trunk, publish
and complete the task automatically. The Board reflects the accepted order
and the task disappears from Taken without a confirmation step. If the
session cannot safely choose, launch, publish or finish, retain the task
and recovery context so the developer can open it and intervene. If admission
itself fails, show the failure and keep the draft. Never claim a missing task
or a successful save.

**Effort hypothesis** — L, lower confidence. Depends on a recoverable
reconciliation conflict and assumes the existing ad hoc task and session
lifecycle can carry the recovery.
