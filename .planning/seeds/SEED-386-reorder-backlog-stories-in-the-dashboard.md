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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

A developer drags queued Story cards by a thick, touch-friendly left edge.
A changed order stays in the browser. Tint the Backlog column and show
**Edited**, **Save** and **Cancel** above the stories. Save publishes the
order to origin. Cancel discards it. A no-op stays clean.

If another backlog change arrives, signal it and allow only Cancel to return
to the latest published Board. This gives the developer a complete, safe
workflow on an unchanged backlog. Use proven touch sorting and omit slow
automation, including drag simulation.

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
