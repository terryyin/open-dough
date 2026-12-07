# Open Dough maintainer guidance

Internal to this repository; do not distribute via the installer.

## Skill authoring

Before adding, editing or reviewing an Open Dough skill or rule, or an internal
maintainer skill, follow
[author-open-dough-skills](.agents/skills/author-open-dough-skills/SKILL.md).

## Planning records

This repository keeps its product backlog in `.planning/PRODUCT-BACKLOG.md`,
seeds in `.planning/seeds/`, and executable plans (“Slice Plans”) in
`.planning/slice-plans/<NNN>-<slug>/PLAN.md`.

Keep one-off analysis in the conversation. If upcoming work depends on it,
capture the decision, baseline, and limits in the seed until a plan exists.
Keep any working evidence the execution still needs with that plan. For
evidence shared across stories, link to one recoverable source and carry only
the relevant excerpt into each plan. Remove spent evidence at wrap-up and use
Git for recovery. Use `docs/adrs/` for human-controlled ADRs (with
human-permitted area-specific extensions in `docs/`) and `docs/maintainer/` for
maintainer findings; shipped guidance under `Distribution/src/` is product code,
while enduring behavior, architecture, and setup live in automated tests, code,
and configuration.

## Test automation

- Before authoring or changing a test, apply the installed
  [`dough-makeme`](.agents/skills/dough-makeme/SKILL.md) and, for browser
  tests, [`dough-page-objects`](.agents/skills/dough-page-objects/SKILL.md)
  selection. The Dashboard Test Support page-object entry is
  [`dashboardPage.ts`](dashboard/test-support/dashboardPage.ts). The
  [fluent side-panel page objects](dashboard/test-support/sidePanelPages.ts) show
  the phase-and-cue form of the Side panel journeys. Review changes journeys
  operate the review through [`reviewChangesPage.ts`](dashboard/test-support/reviewChangesPage.ts),
  which alone knows where each review control lives.
- Never use `test.slow()`.
- Keep the default test timeout. Override it only when essential, inside the
  individual test. Suite, file, group, and hook overrides are forbidden.
- A delegated focused proof command starts with
  `npm run --silent lint -- --authored &&` before its runner, so the lint
  and type errors guarded delivery would refuse after `npm run format` stop it
  before the tests. Briefs and returns carry the composed command literally.

## Failing and flaky tests

Follow the shared
[failure policy](Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
as written, and carry it by link into every plan, delegation brief and repair
handoff.

A plan's local-gate line runs long macOS checks from a fully awake machine on
AC power under `caffeinate -s -i`.
