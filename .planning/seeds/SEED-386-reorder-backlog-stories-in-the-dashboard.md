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
