# Retire the legacy skip readers

**Identity:** SEED-423#retire-legacy-skip-readers
**Source:** [Story](../../seeds/SEED-423-shrink-the-installed-distribution.md#retire-legacy-skip-readers)

## Goal and scope

Remove two readers that exist only for records written by releases before
0.3.119. The first is `missingExactRun` in
`Distribution/src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs`,
which maps `not_required` to `undiscovered`. The second is
`skipWithoutProviderEvidence` in `dashboard/server/landedCiProviderSkip.ts`
and its two uses. Remove their tests, test cases, guidance sentences and
comments with them. The seed records why removal is safe now.

Excluded: the installed copies under `.claude/skills` and `.agents/skills`,
which the next release updates. Also excluded: other legacy landed CI history
shapes, the missing-exact-run handling, and old `/tmp` mailboxes.

Gates: [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
applies to every failure. A delegated focused proof command starts with
`npm run --silent lint -- --authored &&` (AGENTS.md). Both slices also need
`npm run --silent format` before commit. No full suite is required: each
slice's readers are named below, and hosted CI runs the rest.

## Decisive premises

Both premises were observed at `23d31fcad` in this preparation workspace
on 2026-12-04. The scratch edits were reverted. Host load was 21 to 24.

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| Without `missingExactRun`, a `not_required` record still yields no verdict. Only the reported state and `basis` differ. | Scratch: `missingExactRun` returns `record` unchanged. `node --test --test-reporter=tap` on `ci-codex-completion`, `ci-mailbox-await`, `ci-mailbox-complete`, `ci-revision-coverage-stop-states` (all under `Distribution/tests/skills/dough-execute-plan/`) and `dough-story-wrap-up/trunk-closure-observer-ended-selection.test.mjs`. | Only the five `not_required` cases fail. The await case still times out as a missing exact run, and complete still completes only from integrated validation. Each diff is only `state: 'not_required'` plus `basis` against `state: 'undiscovered'`. `ci-codex-completion` passes 6/6. No source reads `basis` (`git grep '\.basis'`). |
| Without `skipWithoutProviderEvidence`, only the legacy-skip cases change. | Scratch: the function returns `false`. `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npx vitest run --config dashboard/backend.vitest.config.mts` on `landed-ci-history-legacy-skips`, `landed-ci-history-collection`, `landed-ci-history-lifecycle` and `landed-ci-scope-build-provenance` specs. | Baseline: 9/9 pass for the first three. Scratch: only the 3 legacy-skips cases fail; collection, lifecycle and provenance (1/1) pass. |
| No kept legacy skip remains to re-observe. | Read-only tally of `~/.open-dough/dashboard/landed-ci-history.json` with the function's own predicate. | 512 kept observations, 0 legacy. |

A wider scratch run over every `landed-ci*` and `ci-*` backend intent spec
under load 22 had 29 timeouts at about 5 s. The baseline run without the
change had the same 29, so they are outside this plan. Run the focused
command below; do not use that wider run as acceptance under load.

## Ordered slices

### 1. Read CI revision records as stored
Type: Behavior
Status: done

Behavior: a mailbox holds `{ state: "not_required", basis: { state:
"success" } }` for the awaited revision. `await` times out as a missing exact
run, `complete-revision` completes only from retained integrated validation,
and closure selection reports the ended gap. The record is now reported as
stored rather than relabelled.

Remove `missingExactRun` and its comment; `readRevisionCoverage` returns the
parsed records. Delete the `not_required` cases: the second case of
`ci-codex-completion.test.mjs`'s loop (keep `pending`, and drop the loop if
one source remains), the cases in `ci-mailbox-await-exception-cases.mjs` and
`ci-mailbox-complete-success-cases.mjs`, the stop-states case, and the
`not_required` part of the closure-selection case. That case keeps its
cancelled and success/failure selection assertions. Remove `"not_required"`
from the state union in `Distribution/tests/support/ciRevisionCoverageTestData.mjs`.
Remove the sentences about an earlier observer's `not_required` record in
`manuals/custom-ci.md`, `references/ci-completion-wait.md` and
`references/ci-monitor.md` under `Distribution/src/skills/dough-execute-plan/`,
leaving the surrounding missing-exact-run guidance intact.

Proof: `git grep -n not_required -- Distribution` returns nothing. Then run
`npm run --silent lint -- --authored && scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-codex-completion.test.mjs Distribution/tests/skills/dough-execute-plan/ci-mailbox-await.test.mjs Distribution/tests/skills/dough-execute-plan/ci-mailbox-complete.test.mjs Distribution/tests/skills/dough-execute-plan/ci-revision-coverage-stop-states.test.mjs Distribution/tests/skills/dough-story-wrap-up/trunk-closure-observer-ended-selection.test.mjs`.
These cover the exact-run, missing-run and closure journeys that read
revision records. The deleted cases were discriminating only for the removed
mapping (see premises), so no replacement case is owed.

Delivered proof: `scripts/test.sh` is mode 100644 in Git, so the command ran
as `bash scripts/test.sh …`; all five files passed. The `basis?` field left
the test-data typedef with its last writer. Refactor pass skipped: the change
removes an unread legacy reader, its subject cases and their guidance.

### 2. Keep every final landed CI observation final
Type: Behavior
Status: done

Behavior: a landing kept with any final observation stays as kept through
the next collection pass. A landing with no observation or a pending one
resolves again, and a provider skip kept with its skipped run stays final.

Delete `dashboard/server/landedCiProviderSkip.ts`. Remove its import and use
in `landedCiCollectionLanding.ts` (the resolve condition becomes
`held === undefined || held.kind === "pending"`) and in
`landedCiKeepResolution.ts`. Drop the legacy-skip clauses from the comments
there and in `landedCiResolution.ts:151`. Delete
`dashboard/backend-tests/intent/landed-ci-history-legacy-skips.spec.ts`. Its
support helpers have other users, so they stay.

Proof: `git grep -n -i "skipWithoutProviderEvidence\|landedCiProviderSkip\|legacy-skips\|legacy skip" -- dashboard scripts .github`
returns nothing, so no selector names the deleted spec. Then run
`npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npx vitest run --config dashboard/backend.vitest.config.mts dashboard/backend-tests/intent/landed-ci-history-collection.spec.ts dashboard/backend-tests/intent/landed-ci-history-lifecycle.spec.ts dashboard/backend-tests/intent/landed-ci-scope-build-provenance.spec.ts`.
These are the collection, kept-observation and provider-skip readers.

Delivered proof: the planned command passed (3 files, 5 tests), and
`ci-comparison-memory-final.spec.ts` (2/2) observes kept finals across
repeated reads. The deletion also retired the `skippedRunAt` return of
`landedCiPassInputs` and repointed a `landedCiObservation.ts` comment to
`withProviderSkip`. Refactor pass skipped: the change removes an unread
legacy reader, its subject spec and the comments that named it.

## Proof map

| Promise | Slice |
| --- | --- |
| Example 1: a missing exact run still ends as missing | 1 |
| Example 2: an old `not_required` record proves no success | 1 |
| Example 3: kept finals stay final, pending resolves again | 2 |
| Example 4: journeys pass, no `not_required` in guidance or tests | 1, 2 |

## Current decisions

- Delete the legacy cases rather than rewrite them. They prove only the
  removed readers, and the premises show the surviving behavior is already
  covered by each file's other cases.
- The slices are independent. Either is a safe stopping point.

## Concern evidence

Refinement not needed: two independent removals, each with its own proof
loop, are well under the slice limit and size. This review found no
remaining slice-specific concern.

## Execution complete

Product advice: no change. Both readers are gone with their cases and
guidance; remaining `not_required` mentions are historical findings and
DearDough evidence. Process review is deferred into wrap-up with the Intent
Coverage check that the removed tests call for.
