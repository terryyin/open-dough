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
{"schemaVersion":1,"identity":"SEED-386#resolve-a-backlog-reorder-conflict-in-a-session","dependencies":[{"supplier":{"identity":"SEED-386#save-a-reorder-over-compatible-backlog-changes","href":"seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#save-a-reorder-over-compatible-backlog-changes"},"implementation":"Hand an unresolved reorder to a dedicated Taken task.","rationale":"A warning alone cannot distinguish an incompatible reorder from a clean integration. Starting earlier would duplicate reconciliation or open unnecessary tasks.","condition":"Save reconciles compatible changes and leaves an actual order conflict unpublished with the base, draft and incoming version recoverable.","state":"satisfied","resolution":{"revision":"e2a05f8b65becff680b010fde25ff44f7dc7e901","path":".planning/seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#save-a-reorder-over-compatible-backlog-changes","summary":"Plan 1020 slices 1 and 2 publish one commit over a compatible backlog change, observed on a disposable bare origin in product-backlog-publish.test.mjs. The same test shows that a conflicting draft leaves the origin tip unchanged and returns a conflict with the disputed stories and the compared trunk revision. Slices 3 and 4 keep the draft with its base text and revision on the Board after a conflict, also when the conflict is found by the check after a lost answer, as backlog-incoming.spec.ts and backlog-recovery.spec.ts show. Creating the task and session remains consumer work.\nCondition satisfied: Save reconciles compatible changes and leaves an actual order conflict unpublished with the base, draft and incoming version recoverable.\nAccepted integration: 44db3d3bb12869401b23c2176c95e16f200cb422 on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1026-resolve-a-backlog-reorder-conflict-in-a-session/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"46f8799ca2059e76bbe80bd7d97c5707b14e5c1dc623480a49627eaf5e5012ed","plan":"05e91cb54fe5ae981f99163dd93add6d8efe6e1b85ecc3a53510ad9f8ad90429"}}
```

**Goal.** A developer whose Save met a real order conflict hands it over with
one tap instead of repairing the backlog by hand or redoing the moves. A
session combines both orders and publishes the result, and asks only when the
two sides cannot both be kept.

**Scope.**

- After a real order conflict, also one found by the check after a lost answer,
  the Board offers **Resolve in a session** beside Save and Cancel. A failed or
  unconfirmed Save and an incoming change that still reconciles do not offer it.
- One tap creates one dedicated task in Taken and starts a session on it with
  the choices Start session offers unedited. The task carries the draft's base
  revision, its drafted order and the incoming revision. The disputed stories
  stay queued in their own states.
- Once the task is Taken the edit ends and the Board shows the newest Backlog.
  A second tap or a repeated request starts no second task.
- If no task could be created, the Board shows the reason and keeps the draft
  with Save, Cancel and the action. It reports a task only when one is
  published.
- The session publishes on its own only an order that keeps every priority move
  of the draft and of origin, and keeps each unfinished prerequisite before its
  dependent. It rechecks against freshly fetched trunk and publishes the order;
  everything else on trunk arrives as published. It then completes its task,
  which leaves Taken, and the Board shows the accepted order with no
  confirmation step.
- When the two sides placed the same story differently, no such order exists.
  The session names the disputed stories, proposes an order and waits for the
  developer's answer in the session. The task stays Taken until that answer is
  published.
- When the session cannot start, publish or finish, the task stays Taken with
  its base, drafted order and incoming revision, so the developer can open it
  and intervene.

The rule for publishing alone has a cost reason: a wrong unattended priority
change is silent, while a question costs one answer. Excluded are starting a
session without the tap, choosing tool, model or effort for this start, offering
the action after a reload has dropped the draft, a notification when the session
asks, and using this session for conflicts in agents' own merges and rebases.

**Key examples.** The base queue is A, B, C. Each row starts from a draft whose
Save reported a conflict.

| Draft | Origin | After **Resolve in a session** |
| --- | --- | --- |
| B above A | C moved above B | Publishes C, B, A and completes the task |
| C above B | C moved first | Asks in the session; the task stays Taken |
| C above B | C moved first; the developer answers "above B only" | Publishes A, C, B and completes the task |
| B above A | C moved above B, then D is added last before the session publishes | Publishes C, B, A, D |
| C first | C was removed | Publishes nothing, says so and completes the task |
| B above A | C moved above B; origin cannot be reached to create the task | Shows the reason; the draft, Save, Cancel and the action remain |
| B above A | C moved above B; the task is Taken but the session does not start | The task stays Taken with its recovery context |

**Effort hypothesis** — L, lower confidence. The dashboard already starts ad hoc
sessions itself, for feedback maintenance, and admits their task before launch.
Unobserved are a session completing its own task unattended and the Board
following a task that the edit created.
