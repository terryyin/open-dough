# Route the Codex launch case's Start through its owner

**Identity:** SEED-300#route-codex-launch-start-through-owner
**Source:** [Story](../../seeds/SEED-300-dashboard-test-page-objects.md#route-codex-launch-start-through-owner)

## Provenance

The retrospective of
SEED-300#restore-launch-dialog-names-and-control-owners (plan
`645cf1b05dd0d8cb40febeccdc415f50f54bbc65:.planning/slice-plans/957-restore-launch-dialog-names/PLAN.md`, commits `10436a16`,
`e54ea26a`, `42d7de0f` above the Take `1fd85520a`) found this residue. That
story's goal is one page-object edit for the Start button in the cases the
launch story (`5c724d666..d92196a2`) changed.

## Current findings

- `e2e/launches/agent-launch-codex.spec.ts:126` still presses
  `dialog.getByRole("button", { name: "Start", exact: true })`. The launch
  story changed this case, and the correction's scope does not exclude it; its
  plan findings did not list it.
- The launch dialog owner `dashboard/test-support/support/launchDialog.ts`
  exports `startButton(dialog)`.
- The spec is 249 lines and does not import `launchDialog.ts` yet, so the new
  import can push it over 250. Then move a cohesive part of the case into its
  existing owner rather than compressing lines.

## Preserved promises and constraints

The case keeps its expected dialog name, native records and observations.
Apply the [page-object](../../../.agents/skills/dough-page-objects/SKILL.md)
and [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) conventions. Keep
the file at or under 250 lines, default timeouts and never `test.slow()`.
Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failing or flaky check.

## Proof and local gate

With the Mac awake on AC power:
`npm run --silent lint -- --authored && OPEN_DOUGH_E2E_PROOF_RECORD=<record> caffeinate -s -i npm run test:e2e -- 'launches/agent-launch-codex\.spec\.ts$'`.
Read the selected case from the proof record.

## Ordered slices

### 1. Press Start through the launch dialog owner
Type: Structure
Status: planned

The shared-Host Codex launch case presses Start through `startButton(dialog)`
and keeps every observation.

Proof: `launches/agent-launch-codex\.spec\.ts$`.
