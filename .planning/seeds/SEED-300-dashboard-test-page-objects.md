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

<a id="express-launch-test-intent-through-page-objects"></a>

### Express launch dialog and startup test intent through page objects

**Identity:** SEED-300#express-launch-test-intent-through-page-objects
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/586-launch-test-intent/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"77c0f7996cbda884b63c7bd95acdbfe2f12de4367ffeeed41a94b88311413ad2","plan":"b18bcfdaa9bcb100319cfa3acb626da0ce9e161dc63f1cea60d24fd2632179c9"}}
```

#### Goal

A developer reading a representative `e2e/launches/` case can follow the
workflow, chosen host and inputs, and the startup answer from the case itself.
A change to a shared dialog control has one page-object edit site.

#### Scope

Frontend runner retirement is complete. The [slice plan](../slice-plans/586-launch-test-intent/PLAN.md)
covers representative story and ad hoc launch cases in `e2e/launches/` and
the existing page objects those cases share. Keep workflow and host choices,
disclosures, refusals, held answers, exact inputs and independent expectations
visible. Consolidate repeated browser mechanics where the shared owner saves
edit sites and reduces the combined spec and support cost.

Product behavior, unit test tiers, terminal interactions and settings journeys
are outside this increment. Preserve any other callers of the page objects.
Focused E2E proof uses the repository's Chromium runner and synthetic native
hosts. Run long macOS checks fully awake on AC power under `caffeinate -s -i`.

#### Key examples

- A queued story offers refinement. The reader selects a host and sees the
  host's tracking offer, chooses the scenario's model or grouped options where
  applicable, and can trace the chosen values to the launch or kept-start
  evidence. Exact names and disabled choices stay explicit.
- A base CI answer is failed or unreadable, or an ad hoc checkout already has
  changes. The reader sees the applicable warning and can follow Back or
  Cancel to the retained draft or no-start evidence, and Continue to the
  recorded request where the case exercises it.
- A draft contains an attachment or a recorded instruction, or is edited on a
  narrow touch viewport. The reader can follow what is supplied, changed or
  cancelled and what reaches the host, with the existing payload, provider,
  reachability and focus evidence intact.
- Codex refuses a preparation and later retries it, or a responsive startup
  needs a Recheck. The reader can follow the held answer and chosen recovery
  action to the same assignment, the lost-workspace refusal, or verification
  from the start's own workspace, with native, Git and record evidence intact.

<a id="restore-launch-dialog-names-and-control-owners"></a>

### Restore launch dialog names and finish their control owners

**Identity:** SEED-300#restore-launch-dialog-names-and-control-owners
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/957-restore-launch-dialog-names/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"3d20d154408a6feaafbf96753cdefc3cf3980b8bcfc4f43fb3a38c28a70692f9","plan":"45f421b74fc2a139861c7a8f320bc1def9425fa62f292d0327c315a117cd360a"}}
```

#### Goal

A developer reading a launch case sees the dialog name it expects. Changing
the launch dialog's Start button or Host selection takes one page-object edit
in the owners and cases that the launch story changed.

#### Scope

This corrects the [launch story](#express-launch-test-intent-through-page-objects)
as its [correction plan](../slice-plans/957-restore-launch-dialog-names/PLAN.md)
records. It covers the cases, launch dialog owners and launch support modules
that story changed. Cursor support, file follow-up and the ad hoc support
modules are excluded, along with other specs that open Start session or settle
a start by hand.

<a id="express-settings-test-intent-through-page-objects"></a>

### Express settings test intent through page objects

**Identity:** SEED-300#express-settings-test-intent-through-page-objects
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/587-settings-test-intent/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"ae94a29e2489e722b270b23a82b73348f9adcc9dc787e00745085b3e089badbe","plan":"e966bb7304f04f331b97f9c65f525390c43ee90659e6637790b68c33bba01bbf"}}
```

#### Goal

A developer reading a surviving `e2e/configuration/` workflow follows project
management, credential, terminal-theme and feedback-maintenance actions through
the named Settings and project controls that Dashboard Test Support already
owns, so that a renamed shared control changes in one owner rather than in
every workflow that spells its locator.

#### Scope

`SEED-413` has renovated the `configuration/` unit tests
(`dashboard/frontend-tests/configuration/` mounts its narrow components), and
most `e2e/configuration/` workflows already use the existing owners. This story
removes the remaining raw spellings of **shared** controls from
`e2e/configuration/` specs by routing them through those owners:

- the banner's project choice, through `projectChoice.ts`
  (`projectTab`, `expectProjectChoice`);
- the System settings frame, its **Add project** button and the Add project
  dialog, through `systemSettingsPage.ts` and `projectAddPage.ts`;
- the OpenAI **API key** field, through `openAISettingsPage.ts`;
- the **Feedback maintenance** section, through
  `feedbackMaintenanceDuePage.ts`, replacing the spec-local copy of the same
  region locator.

An owner gains a locator only when at least one other workflow or owner
already spells the same control; a control only one spec names stays inline.

Required restrictions, each because the value is what the case proves:

- Opening URLs (`/?view=settings`, `&project=…`) stay literal in each
  workflow; no navigation helper hides them.
- Chosen projects, entered inputs, exact refusal and status wording, focus
  destinations, filesystem and HTTP evidence stay in the case.
- Product behavior and each case's assertions are unchanged; only how a
  control is reached changes.

Scope limits: no `dashboard/frontend-tests/` or integrated-tier changes, no
new page-object files, no Usage specs (they already go through
`systemSettingsUsagePage.ts`), and no change to the spec-local
`project-hide-page.ts`, which only its own workflows use.

#### Key examples

- **Project choice:** `project-remove-selection.spec.ts` removes Doughnut and
  asserts Pygardon stays chosen by spelling
  `page.getByRole("radio", { name: "Pygardon", exact: true })` →
  after the change it asserts through `expectProjectChoice(page, "Pygardon")`,
  and a removed project's absence through `projectTab(page, label)`; the
  project names stay in the case.
- **Add project refusal:** the invalid-URL case in `project-add.spec.ts`
  clicks a raw **Add project** button and locates the dialog itself → it opens
  the dialog through the Settings owner, while `"not a repository"`, the
  refusal wording and the unchanged configuration file stay in the case.
- **Unusable credential:** `system-settings-openai-unusable-credential.spec.ts`
  spells `getByLabel("API key")` twice → it uses `apiKey(page)`; the
  "replace it, or remove it" alert and the credential-file evidence stay.
- **Literal opening:** `system-settings-feedback-maintenance.spec.ts` keeps
  `page.goto(`${server.baseURL}/?view=settings`)` as written, while its
  section locator comes from the feedback-maintenance owner.
- **Single-use stays inline:** the "All projects are hidden" heading, named
  only in `project-hide-page.ts`, is not moved into a shared owner.
- **Edit site:** a later rename of the **Add project** button label changes
  one Settings owner, which `projectAddPage.ts` also uses, and no
  `e2e/configuration/` spec spells it.
