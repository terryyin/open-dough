---
id: SEED-300
status: active
planted: 2026-11-11
planted_during: Terry requested a suite-wide audit after the dashboard page-object campaign
trigger_when: Surviving E2E launch or settings workflows repeat browser mechanics after dashboard frontend unit-test renovation
scope: two stories (E2E launch and settings workflows; six earlier/dropped stories closed)
---

# SEED-300 — Dashboard E2E test intent through page objects

## Parent goal and narrowed scope

A developer reading surviving representative workflows in `e2e/` can follow
what the user does, what changes, and what the workflow proves, with one
maintained page-object owner for shared E2E controls when a control changes.

Following the [Architectural North Star](../NORTH-STAR.md), the installed
[test boundary rule](../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary),
and the [unit-test renovation campaign](SEED-413-renovate-dashboard-unit-tests.md),
this seed is **deferred until after Frontend Renovation** and narrowed strictly
to surviving **`e2e/`** workflows:

- Single-service `dashboard/frontend-tests/` specs move to narrow owning
  component mounts in the
  [frontend renovation stories](https://github.com/terryyin/open-dough/blob/2294ce3f9f4fa243024941f689e862ee01b7d0bf/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#renovate-later-dashboard-frontend-unit-test-families).
  The page-object hand-offs in this seed serve the surviving E2E workflows.
- `SEED-300#express-browser-measurement-test-intent` was dropped on 2026-11-19
  (auditing and retiring `frontend-tests/test-harness/` belongs to
  [frontend runner retirement](https://github.com/terryyin/open-dough/blob/2294ce3f9f4fa243024941f689e862ee01b7d0bf/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#retire-legacy-dashboard-frontend-runner)).
- Keep page objects thin; weigh every helper against the
  [Architectural North Star](../NORTH-STAR.md) and
  [ADR 0010](../../docs/adrs/0010-definition-of-improvement-accepted.md) so test
  support shrinks rather than grows. Historical 2026-11-11 audit detail remains
  recoverable at
  `986aad0f1:.planning/seeds/SEED-300-dashboard-test-page-objects.md`.

Preserve distinct behavioral assertions, MakeMe domain setup, held-read and
focus causality, and independent exact-name accessibility assertions where the
label itself is the contract.

<a id="route-codex-launch-start-through-owner"></a>

### Route the Codex launch case's Start through its owner

**Identity:** SEED-300#route-codex-launch-start-through-owner
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/958-route-codex-launch-start/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"228b8cdd2f4ac0030a228e1335b012f3e0ac09466d0b503a3dd12952b6976ffa","plan":"1b661c9f7eeb26a3be72dd174b3aa85c2bd9dab0652de4dcfe989de26274499d"}}
```

#### Goal

A developer changing the launch dialog's Start button edits only its owner,
including in the shared-Host Codex launch case that the launch story changed.

#### Scope

This corrects [SEED-300#restore-launch-dialog-names-and-control-owners](https://github.com/terryyin/open-dough/blob/645cf1b05dd0d8cb40febeccdc415f50f54bbc65/.planning/seeds/SEED-300-dashboard-test-page-objects.md#restore-launch-dialog-names-and-control-owners)
as its [correction plan](../slice-plans/958-route-codex-launch-start/PLAN.md)
records. It covers the Start click in the shared-Host case in
`e2e/launches/agent-launch-codex.spec.ts`. Reuse the launch dialog's existing
`startButton` and exercise it with the scenario's current fixtures and
assertions. Run the focused E2E proof on a fully awake Mac on AC power under
`caffeinate -s -i`.

#### Key examples

- After switching Host to Codex, the case independently asserts the exact
  accessible name “Start refinement in Codex”, fills the draft, and presses
  Start through the launch dialog's owner. A maintainer changing how tests
  find Start can edit that owner alone for this case.
- After that click, the existing case observes first-input acceptance and the
  saved preparation workspace and revision. The same journey checks the
  native turn payload, keeps equal Claude and Codex IDs distinct, and reads
  the saved continuation after the page reload and server restart.
