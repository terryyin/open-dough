---
id: SEED-300
status: active
planted: 2026-11-11
planted_during: Terry requested a suite-wide audit after the dashboard page-object campaign
trigger_when: Surviving E2E launch workflows repeat browser mechanics
scope: one story for the shared E2E launch dialog
---

# SEED-300 — Dashboard E2E test intent through page objects

A developer reading a surviving Dashboard E2E workflow can follow what the
user does, what changes, and what the workflow proves. Each shared control has
one maintained page-object owner.

<a id="own-e2e-launch-controls-in-context"></a>

### Own E2E launch controls in the active dialog

**Identity:** SEED-300#own-e2e-launch-controls-in-context
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/961-own-e2e-launch-controls-in-the-active-dialog/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"cacb86832f6f92eb59ea479ce812ffb07de49c688807b6d17f3e5249ad9de223","plan":"dd245ad8e59266aabc337e1515a2f427919e1b8aa535e4f32a3ea27c84a69858"}}
```

#### Goal

Dashboard E2E maintainers can read a launch as a sequence of actions on the
dialog opened by the current page. When a shared control changes, they update
one page object.

#### Scope

Use one launch dialog page object for story workflows and project-level
session launches. The dashboard page object or the action that opens the
dialog supplies the current page context, including the story workflow or
project and the selected Host. The launch dialog object owns how it locates
the dialog as that context changes. Expose pressing Start as a method on that
object, alongside the other shared controls that belong to the dialog, such as
Host, model and effort, the draft, and attachments.

Consolidate the existing launch support in `dashboard/test-support/`, including
the standalone Start helper, and migrate surviving `e2e/` workflows that press
Start or observe its state. Preserve each journey's meaningful assertions,
including exact accessible names where the name is itself the contract.
`dashboard/frontend-tests/` belongs to the SEED-413 renovation.

At `bd647d626`, after the shared-Host Codex correction landed, E2E specs still
had 60 exact-name Start lookups and 11 non-exact Start lookups. Existing support
to inspect includes `storyColumnsBoard.ts`, `startSessionPage.ts`, and
`support/launchDialog.ts` under `dashboard/test-support/`.

#### Key examples

- A story test opens refinement, chooses Codex, and fills the draft through the
  launch dialog object. It presses Start through the same object after the Host
  change and still checks the exact Codex dialog name and first-input outcome.
- A project test opens Start session on the selected project, uses the same
  dialog object to set Cursor options and press Start, and observes the session
  outcome in the existing responsive or terminal journey.
- A test that observes when Start is enabled gets that state through the dialog
  object. Changing how tests find the shared Start control requires one edit
  to the owner across these workflows.
