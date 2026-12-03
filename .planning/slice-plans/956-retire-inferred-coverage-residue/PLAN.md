# Retire inferred coverage residue

**Identity:** SEED-423#retire-inferred-coverage-residue

**Source:** [Retire inferred coverage residue](../../seeds/SEED-423-shrink-the-installed-distribution.md#retire-inferred-coverage-residue)

## Provenance and findings

The execution retrospective of
[Report a missing exact run without inferring coverage](https://github.com/terryyin/open-dough/blob/0b4c8353d05f59078ec20b68c7e000c11367345d/.planning/seeds/SEED-423-shrink-the-installed-distribution.md#report-a-missing-exact-run-without-inferring-coverage)
(plan 953, commits `424d553`..`492d4f0`) found no defect. It found this
residue at `492d4f0`:

- `e2e/intent/intent-ci-comparison-adapter-planning-skip.spec.ts` guards the
  adapter planning-skip inference. The No build rule is now
  provider-independent (`requestedRevisionCiStatus(sha, runs)`), and an
  adapter attempt cannot report a skip (`ci-command-attempts.mjs` accepts
  pending, success, failure or incomplete). The same regression is caught by
  `intent-ci-comparison-missing-run.spec.ts` (same fixture, both refresh
  routes, `No build at` and `—`), landing S in
  `intent-ci-wall-time-history-adapter.spec.ts`, and the backend
  `ci-comparison-selection`, `ci-comparison-finality-no-run` and
  `ci-comparison-exact-landing` specs.
- `dashboard/server/landedCiCollectionLanding.ts:2-3` still describes the
  removed reopenable no-proof mechanism; `dashboard/server/exactSkippedEquivalent.ts:3-4`
  names CI adapters, which no longer reach it. The headers of
  `landed-ci-history-gaps.spec.ts:12`, `intent-ci-wall-time-history-adapter.spec.ts:13`
  and `intent-ci-wall-time-history-provenance.spec.ts:13` cite
  `SEED-288#reuse-adapter-equivalent-timing` as live behavior.
- `Distribution/src/skills/dough-execute-plan/scripts/watch-ci-execution.mjs:162-164`
  accepts either an events array or `{events}` from
  `observeRevisionCoverage`; the wrapper only carried the removed
  `ancestorRuns`.

## Preserved promises and constraints

- Every observable behavior of plan 953 stays: missing-run wording and
  recovery, provider-skip equivalents with saved `skippedRun`, legacy
  re-observation, undiscovered missing runs and integrated-state completion.
- The "no GitHub Actions calls for an adapter project" observation stays
  covered by a surviving browser journey before the planning-skip journey
  is removed.
- The legacy `not_required` reader and `skipWithoutProviderEvidence` stay;
  their retirement waits for a release that no longer meets older records.

## Current decisions

- Structure only. No product behavior or assertion of a kept case changes.

## Slices

### 1. Remove the duplicate adapter planning-skip journey

Type: Structure
Status: planned
Estimate: 5–10 active minutes

Confirm that `intent-ci-comparison-adapter.spec.ts` (or another surviving
adapter journey) observes that an adapter project makes no `actions-*`
calls; if none does, move that one observation into the surviving adapter
journey first. Then delete `intent-ci-comparison-adapter-planning-skip.spec.ts`
and any fixture helper only it uses.

Proof: `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:e2e -- --workers=1 --reporter=line intent-ci-comparison-adapter.spec.ts intent-ci-comparison-missing-run.spec.ts intent-ci-wall-time-history-adapter.spec.ts`
passes, and a search finds no remaining import of removed helpers.

### 2. Describe current behavior and return one coverage result shape

Type: Structure
Status: planned
Estimate: 5–10 active minutes

Correct the two server comments and three test headers named above.
`observeRevisionCoverage` returns its events directly and
`watch-ci-execution.mjs` reads one shape.

Proof: `npm run --silent lint -- --authored && caffeinate -s -i bash scripts/test.sh`
on the `watch-ci*`, `ci-revision-coverage-*` and `ci-client-configuration`
test files, plus `npm run --silent typecheck:dashboard`.

## Local verification

Use the maintainer [test instructions](../../../AGENTS.md#test-automation)
with Bash 5 first on `PATH`. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
