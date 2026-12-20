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

<a id="save-a-reorder-over-compatible-backlog-changes"></a>

### Save a reorder over compatible backlog changes

**Identity:** SEED-386#save-a-reorder-over-compatible-backlog-changes
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-386#save-a-reorder-over-compatible-backlog-changes","dependencies":[{"supplier":{"identity":"SEED-386#reorder-backlog-stories-in-the-dashboard","href":"seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#reorder-backlog-stories-in-the-dashboard"},"implementation":"Replace the incoming-change Save restriction on the Board.","rationale":"Without a guarded draft and Save there is no user edit to reconcile. A separate editor would duplicate that workflow.","condition":"A developer can draft an order on the Board, save against unchanged origin and see an incoming change with Cancel available.","state":"satisfied","resolution":{"revision":"f11b9d1e0fbf8d328ae2ad54f1a27a1f09cb79ee","path":".planning/seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#reorder-backlog-stories-in-the-dashboard","summary":"Plan 1012 slices 1–2 and 6–7 verified private Board priority changes, the incoming-change warning and Cancel in mounted Chromium. Slices 4–5 verified a single backlog commit on unchanged origin and refusal of stale saves against a disposable Git remote. Compatible reconciliation remains consumer work.\nCondition satisfied: A developer can draft an order on the Board, save against unchanged origin and see an incoming change with Cancel available.\nAccepted integration: 2b227046d157764f4958f2d7cac2a9fd03350ffc on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1020-save-a-reorder-over-compatible-backlog-changes/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"fae64f39bb817ec58663a38df9f8c536536c9fd07fc787e92253460d10d5034c","plan":"fe738b36af1fc29c600629ee19d0b1faf22a0825ccee99dac33ebbd063f1920f"}}
```

**Goal.** A developer who is arranging the Backlog keeps that work when someone
else changes the backlog first. Save combines both changes and publishes them
together, so a compatible change never costs a fresh edit.

**Scope.**

- When the backlog changes during an edit, keep the **Incoming changes** warning
  and offer Save as well as Cancel.
- Save reconciles the draft, its original base and freshly fetched trunk under
  the same rules that backlog merges and rebases use, then publishes one reorder
  commit on trunk. It works the same when the Board has not yet shown the change.
- Incoming additions, removals, claims, retitles, links, direction and other text
  arrive as published. The draft contributes only its priority moves.
- Priority changes to different stories are independent and both survive. This
  extends the shared rules, so agents' backlog merges and rebases gain it too.
- When the versions leave a priority undecided, publish nothing. Name the
  disputed stories and keep the draft, its base and the incoming revision.
  Save and Cancel stay available.
- The edit ends only after origin accepts the reconciled order. A lost
  answer is checked against origin under the same rules before another Save.

Moving cards stays locked while a change is incoming, because a draft orders the
stories of its own base. Excluded are further editing on top of the incoming
order, a preview of the combined order before Save, automatic retry after a lost
push race, recovery of the draft after a reload, and resolving a conflict in a
session, which is the next story.

**Key examples.** The base queue is A, B, C unless stated.

| Draft | Change on origin | Save |
| --- | --- | --- |
| B above A | D is added last and C is taken | Publishes B, A, D with C in Taken |
| B above A, base A–E | E moves above D | Publishes B, A, C, E, D |
| B above A | D is added after A | Publishes B, A, D, C |
| B above A | B is taken | Publishes A, C with B in Taken |
| B above A | The same move is already published | Accepts without another commit |
| B above A | C moves above B | Publishes nothing and reports the conflict |
| C first | C is removed | Publishes nothing and reports the conflict |

After a conflict, Cancel shows the newest Backlog. If origin changes again so that
the versions agree, the kept draft can be saved.

**Effort hypothesis** — M, medium confidence. The existing rules cover additions,
claims and removals. Independent priority changes need the one extension above.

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
