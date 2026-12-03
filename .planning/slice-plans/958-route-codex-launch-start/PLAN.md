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

## Goal and scope

Give maintainers one place to change how the shared-Host Codex case finds
Start. The remaining duplicate is the direct Start lookup in
[agent-launch-codex.spec.ts](../../../e2e/launches/agent-launch-codex.spec.ts).
The correction edits only that test's Start call site and import. The same
case supplies the launch behavior proof.

## Current decisions

Reuse [the launch dialog's `startButton(dialog)`](../../../dashboard/test-support/support/launchDialog.ts).
It already owns the same exact role-and-name lookup on the caller's dialog.
The Codex preparation and effort E2E cases already use this operation. The
import and call replacement bring the spec from 249 to 250 lines.

This follows the North Star's
[Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
by reusing the owner and keeping the case's inputs and expected answers
visible. It follows
[Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
by keeping the same click and retrying observations, and
[Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
by retaining the existing browser, dashboard server, Git and synthetic host
journey in E2E. The direct reuse consolidates the concept under
[ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
and reduces maintenance work without expanding test support, as evaluated
under [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md).

Apply the [page-object](../../../.agents/skills/dough-page-objects/SKILL.md)
and [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) conventions selected
for this spec. Keep the file at or under 250 lines. Retain default timeouts
and observe the repository's `test.slow()` prohibition.
Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failing or flaky check.

## Decisive premises

At `6b591b7d6` on 2026-12-03, a disposable edit in the preparation worktree
added the owner import and used `startButton(dialog).click()`. The changed
spec measured 250 lines. The authored lint and focused E2E gate below ran on
the awake Mac on AC power. Proof record run
`1d7dbfd8-ee2b-42d4-ad6b-0c0630e0a275` selected the single Chromium
“shared host choice uses own installation/defaults, keeps equal IDs distinct
and survives page/server restart” case, which passed on its first attempt
with strict status passed. The case exercised the owner on the open
refinement dialog and reached the native input, persisted record, mixed-host
and restart observations. The spec was restored byte for byte. This
observation settles the planned substitution's reach and footprint.

## Ordered slices

### 1. Press Start through the launch dialog owner
Type: Structure
Status: done

Import `startButton` and call `startButton(dialog).click()` in the shared-Host
Codex launch case. The case retains its independent exact dialog name, native
turn payload, published preparation and saved record checks, distinct
Claude and Codex entries, and continuation through page and server restart.

**Proof and local gate.** Review the spec diff for the import and click
replacement, and confirm its size with
`wc -l e2e/launches/agent-launch-codex.spec.ts`. On a fully awake Mac, check
`pmset -g batt` reports AC power, then run:

```sh
proof_dir=$(mktemp -d "${TMPDIR:-/tmp}/open-dough-seed300.XXXXXX")
npm run --silent lint -- --authored && OPEN_DOUGH_E2E_PROOF_RECORD="$proof_dir/proof.json" caffeinate -s -i npm run test:e2e -- 'launches/agent-launch-codex\.spec\.ts$'
```

Read the proof record for the named Chromium case and its strict verdict.
This case covers both story examples and is the sole affected caller.

**Accepted proof.** On 2026-12-03 at Take `9de3bf6ae`, the diff added the
`startButton` import and replaced the direct Start lookup; the spec measured
250 lines. On AC power (load about 2.7), the gate above passed: proof record
run `166456d4-0960-4707-8e1d-eabdc8aa669e` selected the single Chromium
shared-Host case, which passed on its first attempt with strict status passed.
The post-change refactor pass was skipped: the change edits only this subject
spec and adds no representation beyond reusing the existing owner.

## Plan review

Slice-plan refinement was unnecessary because one Structure slice owns the
call-site change and its focused proof. This review found no remaining
slice-specific concerns.

## Execution complete

Product advice: The correction delivered its promise; the shared-Host Codex
case now presses Start through `startButton(dialog)`. SEED-300's parent goal of
one maintained owner for shared E2E controls remains open: about fifty direct
`getByRole("button", { name: "Start", exact: true })` lookups remain across
`e2e/` specs (for example `agent-launch-codex-model.spec.ts`,
`responsive-session-start.spec.ts`, `agent-terminal-cursor-launch-page.spec.ts`).
Consider a SEED-300 story that routes those surviving E2E Start presses through
the launch dialog owner; `dashboard/frontend-tests/` call sites stay with the
SEED-413 renovation.
