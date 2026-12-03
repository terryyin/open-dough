# Express Settings test intent through shared controls

**Identity:** SEED-300#express-settings-test-intent-through-page-objects
**Source:** [Story](../../seeds/SEED-300-dashboard-test-page-objects.md#express-settings-test-intent-through-page-objects)

## Goal and scope

A developer reading a surviving `e2e/configuration/` workflow reaches shared
Settings and project controls through the owners Dashboard Test Support already
has, so that a renamed shared control is edited in one owner. The story's key
examples are the acceptance cases.

Included: the raw spellings of the banner project choice, the System settings
heading, the **Add project** button and dialog, the OpenAI **API key** field and
the **Feedback maintenance** region in `e2e/configuration/` specs.

Excluded: `dashboard/frontend-tests/` and integrated tiers, Usage specs, new
page-object files, the spec-local `project-hide-page.ts`, navigation helpers,
and controls that only one spec names (for example the **Terminal theme** and
**All projects are hidden** headings). Product code is unchanged.

Preserved in each case: opening URLs, chosen projects, entered inputs, exact
refusal and status wording, focus destinations, and filesystem, HTTP and Git
evidence.

## Architecture and existing owners

Owners to extend, each under 250 lines:

- `dashboard/test-support/projectChoice.ts`: `projectTab` and
  `expectProjectChoice`. `expectProjectChoice` accepts the wide tab radio or
  the compact select, whichever the banner shows.
- `dashboard/test-support/support/systemSettingsPage.ts`: the Settings frame
  and project rows. It gains the **System settings** heading and the
  **Add project** button, which `projectAddPage.ts` then uses in place of its
  own spellings.
- `dashboard/test-support/support/projectAddPage.ts`: the Add project dialog.
  It exposes the dialog locator that `addProjectThroughDialog` already builds.
- `dashboard/test-support/support/openAISettingsPage.ts`: `apiKey`, `save` and
  `status`, with no new member.
- `dashboard/test-support/feedbackMaintenanceDuePage.ts`: it gains the
  **Feedback maintenance** region (`section`) that `settingsLine` already
  spells. `system-settings-feedback-maintenance.spec.ts` keeps its
  host/model/button/status readings local but scopes them to that section.

The [North Star](../../NORTH-STAR.md) and
[ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md) apply:
an owner gains a locator only when a second workflow or owner already spells
the same control, so test support stops duplicating locators without growing.
[ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
is untouched because filesystem evidence stays in each case.

## Decisive premises

| Premise | Consuming operation | Observation | Result |
| --- | --- | --- | --- |
| The current `e2e/configuration/` specs pass, which is the baseline for "assertions unchanged" | `npm run --silent test:e2e -- e2e/configuration/` (strict quiet reporter, `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES`) | Run at `54a4836a7`, 2026-12-03, at load average about 37 | Exit 0; all specs passed |
| Owner locators reach the same banner controls the raw radios reached, and an absence assertion through `projectTab` still discriminates | The same runner on `project-remove-selection.spec.ts -g "direct settings reload"` | Scratch edit at `54a4836a7` (reverted) routing the three checked radios through `expectProjectChoice` and the absence check through `projectTab` | Passed. With the second `removeProject` removed, it failed at `expect(projectTab(page, "Pygardon")).toHaveCount(0)` ("unexpected value 1") |

No other premise decides the approach. Each remaining substitution is checked
by its own spec in the slice that makes it.

## Slices

### 1. Project-management workflows reach project choice and Settings controls through their owners
Type: Behavior
Status: done
Proof: `npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- e2e/configuration/project- e2e/configuration/system-settings-client-configuration e2e/configuration/system-settings-running-session e2e/stories/recently-done-progressive-added-project e2e/sessions/project-restored-session e2e/launches/session-instruction-voice`
exits 0. It covers the changed specs and the transitive consumers of
`projectAddPage.ts` and `systemSettingsPage.ts` that this slice touches. Grep
shows that no `e2e/configuration/` spec still spells
`getByRole("radio", { name:`, the **System settings** heading or the
**Add project** button or dialog.

Behavior: A developer reads `project-remove-selection`, `project-remove`,
`project-hide`, `project-hide-sessions`, `project-add`,
`project-configuration`, `system-settings-client-configuration` or
`system-settings-running-session`. They follow `expectProjectChoice`,
`projectTab`, the Settings heading, the **Add project** button and the dialog
by name, with the project labels, URLs and refusal wording still in the case,
and the original assertions pass.

For each changed absence assertion, re-observe discrimination once with a
scratch edit that skips the removal or hide it checks, as in the premise row.
Keep checked/visible/count semantics: a raw `toBeChecked` radio becomes
`expectProjectChoice`; a raw `toHaveCount(0)` radio becomes `projectTab(...)`
with `toHaveCount(0)`. A radio read through a group the case already scopes
(`group.getByRole("radio", …)` in `project-configuration`) stays as written
when the group is the case's subject.

### 2. Credential and feedback-maintenance workflows reach their Settings sections through their owners
Type: Behavior
Status: done
Proof: `npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- e2e/configuration/system-settings-openai e2e/configuration/system-settings-feedback-maintenance e2e/launches/feedback-maintenance-launch-held e2e/launches/feedback-maintenance-due-row`
exits 0. It covers the changed specs and the consumers of
`feedbackMaintenanceDuePage.ts`. Grep shows that no `e2e/configuration/` spec
still spells `getByLabel("API key"` or the **Feedback maintenance** region.

Behavior: A developer reads
`system-settings-openai-unusable-credential` or
`system-settings-feedback-maintenance`. They follow `apiKey(page)` and the
owner's feedback-maintenance `section`, with the "replace it, or remove it"
alert, the status wording, the literal `/?view=settings` opening and the
credential and maintenance file evidence still in the case, and the original
assertions pass.

## Proof ownership

| Promise (story example) | Slice | Observation |
| --- | --- | --- |
| Project choice through `expectProjectChoice`/`projectTab`, names in case | 1 | Slice 1 command, the absence discrimination re-check, and the grep |
| Add project refusal through the Settings owner, refusal text in case | 1 | `project-add` in the slice 1 command, and the grep |
| Unusable credential through `apiKey` | 2 | Slice 2 command, and the grep |
| Literal opening kept; feedback section from its owner | 2 | Diff review of `system-settings-feedback-maintenance.spec.ts`, and the slice 2 command |
| Single-use controls stay inline | 1, 2 | Diff review: no owner gains a locator that only one spec uses |
| Rename edit site is one owner | 1 | Grep for `"Add project"` lists only `systemSettingsPage.ts` in `test-support` and no `e2e/configuration/` spec |

## Current decisions

- No navigation helper. `page.goto(...)` URLs stay literal (story restriction).
- The local gate is each slice's focused command, run under `caffeinate -s -i`
  on AC power. No full local suite is required because the changed owners'
  consumers are all listed in the commands. Hosted CI runs the full e2e group
  after publication.
- Carry the shared
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  by link into every delegation and repair handoff. Keep default timeouts and
  never use `test.slow()`. Keep the strict quiet reporter for proof runs.

## Learnings

- Slice 1: the **Add project** dialog locator lives in `systemSettingsPage.ts`
  beside the button (as `removeDialog` does), not in `projectAddPage.ts`, so
  the rename edit site stays one owner. `projectAddPage.ts` also uses the
  owner's `back` and `expectProjectChoice`. Absence re-checks that could not
  skip their action without failing earlier moved the assertion before the
  action or swapped the label; each failed at the changed assertion.
- Slice 2: `feedbackMaintenanceDuePage.ts` exports `section`, which
  `settingsLine` and the feedback-maintenance spec share. The **Feedback
  maintenance** heading in `system-settings-client-configuration` is a
  single-use control and stays inline.
- Specs outside `e2e/configuration/` still spell the **System settings**
  heading; they are outside this story's scope.

## Refinement and concerns

Slice-plan refinement was not needed. The two slices cover independent owner
groups and specs, each with its own proof loop, and neither prepares for the
other. This review found no remaining slice-specific concern.

## Execution complete

Product advice: no change. The story's shared controls now have one owner each
within `e2e/configuration/`. Outside this story's scope, five specs in
`e2e/sessions/`, `e2e/launches/`, `e2e/terminals/` and `e2e/navigation/` still
spell the **System settings** heading, and `e2e/observation/connectionMark.ts`
spells the Settings button. They are candidates for a later SEED-300 story,
not a correction to this one.
