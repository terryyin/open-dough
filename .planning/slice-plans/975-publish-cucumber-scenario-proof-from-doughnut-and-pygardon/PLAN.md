# Publish Cucumber scenario proof from Doughnut and Pygardon

**Identity:** SEED-463#publish-cucumber-scenario-proof-from-doughnut-and-pygardon
**Source:** [Story](../../seeds/SEED-463-show-intent-proof-for-cucumber-scenarios.md#publish-cucumber-scenario-proof-from-doughnut-and-pygardon)

## Goal and scope

A developer opening a Doughnut or Pygardon Gherkin file in Intent sees its
scenarios' outcomes and runtimes from the selected completed run. This story
owns the release and both client integrations through their published proof.
Before the release, correct Open Dough's own E2E output and protect the
existing scenario table with a maintained Intent page test. The prerequisite
collector and table landed in plan 973 at `070554d1a`.

Keep file totals, missing-outcome wording, and compatibility with existing
summaries. Scenario display and the schema stay as shipped. This rollout
updates the two named clients and Open Dough's own installation. Pygardon's
packaged Cucumber suite stays outside its existing proof feed.

[Trim agent skills to what the executing agent does](https://github.com/terryyin/open-dough/blob/80047c7bd1195f51c7586f70d3c46e22a5bb1de7/.planning/seeds/SEED-423-shrink-the-installed-distribution.md#trim-skills-to-what-the-agent-does)
can land independently. The rollout uses the
[CI setup guide](../../../docs/ci-proof-setup.md), the
[custom CI proof contract](../../../docs/custom-ci/custom-ci-proof.md),
and the collector's own CLI usage. Setup prose stays in `docs/`. Releases
supply the executable collector and its runtime modules to each client's
project-owned CI copy. The relocated manuals and the trim story's remaining
edits to skill prose are outside that runtime path.

## Existing paths and architectural decisions

- Reuse the Playwright record's normalized repository file path and the
  shared collector's existing case accounting. The CI caller knows which
  files Intent can display by scenario. Pass its suffix through the current
  browser action, and use existing `--by-case` and `<path>:<line>` in the clients.
- Reuse the actual Intent reading view and its existing mounted Vitest
  harness. Follow the North Star topics
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Use reader actions and retrying assertions in the mounted view. Reuse the
  existing fixture inputs, with no added test-support wrapper.
- Use the complete tagged payload and ordinary installation under
  [ADR 0003, Release lifecycle and versioning](../../../docs/adrs/0003-tagged-release-versioning-accepted.md)
  and [ADR 0004, Client installation and update](../../../docs/adrs/0004-client-installation-and-update-accepted.md).
  Apply [ADR 0005, Native validation and A/B testing](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
  to the full release diff and use deterministic collector and CI checks for
  this shared runtime change.

## Verified premises

| Slice | Consuming path and observation | Result |
| --- | --- | --- |
| 1 | The hosted E2E producer and collector at `8623472f1` published [run 47290587610](https://github.com/terryyin/open-dough/actions/runs/47290587610). On the preparation base `3e1df3f4e`, `node --test Distribution/tests/skills/dough-test-optimization/ci-proof-case-breakdown.test.mjs Distribution/tests/support/ci-proof-actions.test.mjs` replayed the collector and workflow (8 passed). After the CI guide moved on trunk at `4a41a89f6`, the same replay and `ci-proof-summary.test.mjs` passed all 12 checks. | The hosted summary held 738 cases across 438 files, including 735 cases across 435 `.spec.ts` files. Its size grew from 357,459 bytes to 407,536 bytes. The replay still asserts case details for `e2e/workflow.spec.ts`. The only first-party `by-case` workflow input comes from the E2E group. |
| 2 | [Plan 973's Intent Coverage report](../../done/SEED-463_show-intent-proof-for-cucumber-scenarios.json) exercised both the mounted journey and the direct-mount specs at `50acd908c`. The involved view and fixtures are unchanged on the preparation base. | With `text={undefined}` in the real `IntentFileReading` call, the scratch journey lost the table while all 9 maintained checks passed. The scratch journey passed before the fault and again after restoration. |
| 3–5 | On 2026-12-05, GitHub reported `main` and push access for `nerds-odd-e/doughnut` and `terryyin/pygardon`. The client checkouts were on their fetched trunks at `faf794a046` and `10d936152`. | Direct coordination is practical. Actual publication and the accepted GitHub run and adapter attempt belong to the execution slices. |
| 4 | Doughnut's installed Cucumber 13.3.0 ran a scratch outline with three rows and produced `--format message:messages.ndjson`. Its `ci-proof-outcomes.mjs cucumber` command consumed that file and wrote outcomes and times. | Executed rows had pickle lines 6, 7 and 8 (2 passed, 1 failed). Both output files used the feature URI three times. The converter already joins outcomes and times to each pickle, where the line is available. |
| 5 | Pygardon's installed Cucumber 13.3.0 ran the same scratch feature with its CI tag expression and its actual `cucumber-proof-formatter.mjs`. The message stream identified the same outline rows. Running `test-case-outcomes.py` on the formatter's NDJSON produced three outcome and timing labels. The fixture required no application services. | The formatter had three executed cases and excluded the `@wip` scenario. The formatter writes only URI, state and duration, and Python forwards the path to both outputs. The formatter must carry the line into that path. On the fetched trunk, `video_clip_local_file_load.feature` has an untagged scenario and scenario-level `@codec-gap` exclusions under the same CI tag rule. |
| 3–5 | In scratch, copy only the nine modules in the collector's import graph from Open Dough and replay `fragment --by-case` and `summarize` with two timed Cucumber labels. Read the result through Pygardon's actual `proof` command at `10d936152`, backed by a local HTTP fixture for the exact attempt. | The standalone collector ran without setup manuals. The command returned the complete schema-v2 summary, including both timed cases, unchanged within `{summary}`. The existing Pygardon adapter proof suite passed all six checks. A read-only live `discover` followed by `proof` on 2026-12-05 returned a 204,375-byte schema-v2 answer for attempt `4fc03874-94cb-41c9-886a-8f4379638fa6` at `daaa54817469e944d0e4daf9ced849bd5623853b`, with its Cucumber entry present. This is the file-level baseline. |

## Local gate

Follow [AGENTS.md](../../../AGENTS.md) and the
[shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
in each repository, including CI repair. Run the named focused checks with the
authored lint prefix on delegated commands. Run long macOS gates from a fully
awake machine on AC under `caffeinate -s -i`. Use each client's required local
checks and hooks. Slice 3 also checks release and installation integrity
because it publishes a complete payload.

## Ordered slices

### 1. Keep case details for Open Dough's Gherkin files
Type: Behavior
Status: done

The `e2e` entry's case details cover the three tracked features when all E2E
shards report. Per-file outcomes and times continue to cover every reported
file, including specs. This prevents irrelevant case rows from consuming the
1 MiB summary read budget.

Replace the first-party browser workflow's Boolean input with an optional
`case-file-suffix` string. The E2E caller supplies `.feature`. Forward it
through `browser-test-group.yml` and `ci-proof-fragments/action.yml`; with a
suffix, the action passes `--by-case --case-file-suffix "$CASE_FILE_SUFFIX"`.
The collector accepts the optional suffix only with `--playwright-record
--by-case` and matches it literally against normalized paths before recording
case details. Reject an empty or incompatible explicit selector. The ordinary
`--by-case` and `--by-file` calls keep their current behavior. Update the
collector help and the [CI proof setup guide](../../../docs/ci-proof-setup.md).

Proof: a mixed Playwright record gives the feature case figures and both files
their previous totals. Check the CLI selector, its incompatible arguments,
and an existing unfiltered Cucumber outcomes call. Replay the real workflow
with a mixed record and assert the resulting summary. Run
`node --test Distribution/tests/skills/dough-test-optimization/ci-proof-{case-breakdown,summary}.test.mjs Distribution/tests/support/ci-proof-actions.test.mjs`.
Download the accepted revision's hosted `ci-proof-summary-attempt-1`, compare
its `cases` paths with `git ls-files 'e2e/**/*.feature'`, compare representative
spec totals to the underlying report, and record the run and byte size.

Execution evidence: Authored lint and 33 focused checks passed. The mixed
workflow replay retained both files' figures and case details for the feature.
The CLI checks rejected incompatible selectors and retained unfiltered
Cucumber case proof. [Hosted run 47441404357, attempt 1](https://github.com/terryyin/open-dough/actions/runs/47441404357/attempts/1)
passed at `b91682df8d690b07e767f52332650c991eca4f12`. All six E2E parts
reported 440 files. The 357,455-byte summary had case details for exactly
the three tracked features. Counts and exact durations matched the underlying
Playwright report for `project-add.spec.ts` (4 passed, 56,391 ms),
`project-configuration.spec.ts` (7 passed, 46,044 ms), and
`project-hide-sessions.spec.ts` (1 passed, 12,637 ms).

### 2. Protect the scenario table through the Intent page
Type: Structure
Status: done

A maintained check opens `e2e/a.feature` from Intent, chooses its Proof tab,
and reads both fixture scenarios with their outcomes and runtimes from the
selected judged run. Product behavior is already present.

Use `mountJudgedRunProof`, `openSummary`, `openScopeChild` and `openFileProof`
with `aCiProofEvidence.withCasesIn` and a Gherkin location/source at the shown
revision. Bring the existing two-scenario example through this route. Keep
the other direct-mount cases that exercise scenario-specific grouping and
unavailability. Use the existing test conventions in AGENTS.md.

Proof: run `npm run test:dashboard:frontend -- dashboard/frontend-tests/intent/intent-file-scenario-proof.spec.ts dashboard/frontend-tests/intent/intent-ci-proof.spec.ts`.
Reproduce the missing-source fault in a scratch edit, observe the new test
fail on the table, then restore the view and rerun the check.

Execution evidence: All 9 focused Chromium tests passed. The mounted file
journey observed the file total and both named scenario rows with their
outcomes and runtimes. Removing the `text` prop value at the file view made
only the scenario-table assertion fail. Restoring the view byte-for-byte
returned all 9 tests to green. The change is confined to the subject spec.

### 3. Publish the tagged Open Dough collector
Type: Behavior
Status: done

After slices 1–2 are accepted on `main`, publish the next Open Dough patch
with the collector and the corresponding CI setup guidance in the tagged
source. Follow the release steps in
[release-and-update-clients](../../../.agents/skills/release-and-update-clients/SKILL.md)
and refresh Open Dough's own installation using its ordinary update procedure.
Slices 4 and 5 own the corresponding client updates.

Proof: verify the remote version tag peels to the release commit on
`origin/main`. From the released payload, run `ci-proof-summary.mjs fragment
--outcomes <tsv> --unit case --by-case` with two distinct line labels and
matching times, and read both cases back in the fragment. Copy the collector
entry point and its complete transitive local module set into a scratch CI
directory and run the smoke there. Verify that after the ordinary update
both installed native roots omit the relocated guides and retain a usable
collector. Complete the release workflow's payload and self-installation
verification and reuse the verified tag on resume.

Execution evidence: [`v0.3.121`](https://github.com/terryyin/open-dough/tree/v0.3.121)
peels to `8adac201028d6e83558077c6a9500307723081f9` on `origin/main`.
Release-source and self-installation checks passed. The tagged collector and
its isolated nine-module copy both emitted and summarized line 7 as passed
in 1,200 ms and line 11 as failed in 2,300 ms. The full release retained
its host entry points under ADR 0005. The ordinary update in
`17320565ec9dad58c63d56fb70b4c9d8f1f7d1f7` refreshed both native roots,
removed their relocated setup guides, and passed payload comparison and
collector checks. A repeat update reported current without writes.

### 4. Publish Doughnut's scenario outcomes and times
Type: Behavior
Status: done

Refresh Doughnut's whole installation with ordinary `dough-update`. Sync
the collector and its complete runtime module set in `scripts/ci/` to that
release, including `ci-proof-cases.mjs` and `ci-proof-outcome-lines.mjs`.
CI continues to run from those project-owned copies. Keep the installation
update separately reviewable from the project's converter and action diff.
In `ci-proof-outcomes.mjs`, use the Cucumber pickle's URI and line for both
labels. In `.github/ci_proof_fragments/action.yml`, use `--by-case` for the
Cucumber format and `--by-file` for the other formats.

Proof: `node --test scripts/ci/ci-proof-outcomes*.test.mjs scripts/ci/ci-proof-unit-publication.test.mjs`
with a report fixture containing an outline's two passing rows and one failed
row. Check line labels and summed runtime in Intent using the resulting proof.
Watch the accepted GitHub run, download its summary, and open the recorded
revision in Intent. Use an existing outline, for example
`e2e_test/features/assimilation/assimilate_with_remembering_spelling.feature`,
and match its visible row to the counts and times in that run. Use the fixture
for the mixed outcome without deliberately failing client CI.

Execution evidence: Doughnut published the ordinary installation update at
`a5a2f2db713b624a3ab4fb9160d9653eede1b7ad` and the producer at
`5f3edac7cc986542f016de63826dc6bb90ff1452`. The 30 focused checks passed.
The actual action replay and mounted Intent harness showed one outline with
two passed rows, one failed row, and 6.0 s. The interactive browser was
unavailable, so the harness used the replay's unmodified summary and source.

[Run 47446179675, attempt 1](https://github.com/nerds-odd-e/doughnut/actions/runs/47446179675)
failed in Cypress postinstall before the six E2E parts could report. The
locked cross-spawn 8 had removed APIs used by all four of its current
consumers. The bounded patched 7.x range in
`63164a6a69e50f50bf57812f8f1aaa57cc7ae97a` restored all four, passed the
local frozen install and Cypress rebuild, and passed the 30 focused checks.
[Run 47448549172, attempt 1](https://github.com/nerds-odd-e/doughnut/actions/runs/47448549172)
passed all jobs and published a 194,744-byte summary for the repair revision.
All six E2E parts contributed figures. The spelling outline's four rows at
lines 24–27 passed in a combined 5,721 ms. The mounted Intent page, supplied
the unmodified hosted artifact and feature source from that exact revision,
showed one outline row with four passed test cases and 5.7 s alongside the
two other scenarios.

### 5. Publish Pygardon's scenario outcomes and times
Type: Behavior
Status: done

Refresh Pygardon's whole installation with ordinary `dough-update`. Sync the
collector and its complete runtime module set in `infrastructure/ci/` to
the same verified release, including the contract module shared with the
adapter plus `ci-proof-cases.mjs` and `ci-proof-outcome-lines.mjs`. Keep the installation update
separately reviewable.
Write `<uri>:<pickle line>` in the path of each final case from
`cucumber-proof-formatter.mjs`, preserving retry timing and partial-report
behavior. Reuse `test-case-outcomes.py` to send that path to both label streams.
In `emit-ci-proof-summary.sh`, pass `--by-case` for Cucumber only. Keep
Vitest, Node and pytest file figures. Keep the existing Cucumber tag filter.
The producer writes schema-v2 proof for the exact attempt and full revision.
Use the configured adapter's existing read-only `proof` request and forward
the complete summary as specified by the
[adapter contract](../../../docs/custom-ci/custom-ci.md#proof).

Proof: use the repository's pytest wrapper for
`infrastructure/tests/ci/test_ci_cucumber_output.py` and
`infrastructure/tests/ci/test_prepared_checkout_cucumber_proof.py`. Extend
the former with a selected case and an excluded `@wip` case and the latter
with line labels and case figures beside the existing interruption coverage.
After publication, use `discover` to select a completed attempt for the
published revision. Call `proof` with that listing branch, its string
`runId` and `attemptId`, and its full SHA. Verify the whole schema-v2 summary
matches the repository, attempt and revision, carries the declared case
evidence, and fits the Dashboard's 1 MiB limit including the response
envelope. If the producer exceeds the budget, hold acceptance and address
the output at its source. In Intent open the mixed
`e2e_test/features/media/video_clip_local_file_load.feature` at that revision
and confirm the reported case has figures while a scenario excluded by
`@codec-gap` says “Not reported by this CI result.” Record the attempt ID
and response byte size.

Execution evidence: The ordinary updater refused without writes because both
Pygardon roots recorded `0.3.118` and `v0.3.121` requires at least
`0.3.120`. Both roots matched the released `v0.3.118` payload byte for
byte. The developer approved the forced update for Pygardon. The pinned
`v0.3.121` updater refreshed both roots, which then matched the released
payload. The installation was committed separately at `bcdaf5772`.

Producer `004b90caf5482baa3cb981aa22b21ca904f46359` synced all nine
collector modules with `v0.3.121`. Five Python and eleven Node checks
passed. They verified selected case lines and tag filtering, retained line
evidence after interruption, exact-attempt schema-v2 proof and retained
schema-v1 reads.

Hosted attempt `8783e766-271b-4c32-8108-6a12d5428d85` exposed four Python
tests that expected the old observer to report `not_required` for revisions
without an exact attempt. Repair `94e32a158` aligned the tests with the
installed exact-attempt contract while retaining their service path exclusion
and basis assertions. It also verified completion with a later validated
trunk revision. The focused repair checks passed (27 Python and 20 Node), as
did Ruff, Biome and the scripts typecheck.

Hosted attempt `76e27f34-1047-488b-9a0e-0efd957b4ca9` passed on `main`
at `94e32a1588e0694b6cb477e0e8a5a098ec3d0fc5`. The read-only adapter
returned the complete schema-v2 summary for that exact attempt and revision
in 215,472 bytes including the envelope. The Cucumber breakdown reported one
passing case on line 4 of
`e2e_test/features/media/video_clip_local_file_load.feature` at 45.426108 ms.
Vitest, Node and pytest reported file figures. The mounted production Intent
page in Chromium read the exact hosted summary and matching feature source.
It showed “1 passed test case” and “45 ms” for the reported scenario and
“Not reported by this CI result” for all four `@codec-gap` scenarios.

## Proof ownership

| Final promise | Slice and observation |
| --- | --- |
| Only Gherkin has Open Dough E2E case details. All reported files retain their figures. | 1, workflow replay and downloaded summary |
| The feature's Proof tab shows names, outcomes, and runtimes through the page | 2, maintained Vitest browser check |
| Shared support is available as one tagged release | 3, remote tag and released-payload smoke |
| Doughnut's installed release publishes the outline's row figures and Intent groups them | 4, converter fixture plus hosted artifact and Intent |
| Pygardon's installed release publishes its scenario figures and Intent reports a filtered scenario as missing | 5, formatter and adapter proof plus Intent |

## Current decisions

- One executing coordinator owns both client changes, monitors both delivery
  paths, and records the run and attempt evidence before closure.
- This plan uses Trunk Mode (`--trunk`) so Open Dough's corrections reach
  trunk before the release. The release and client pushes have the
  developer's 2026-12-04 go-ahead. Execution starts separately from preparation.
- Preserve existing CI verdicts and proof delivery channels. Only Cucumber
  producers request the client-side case breakdown.

## Execution context

- Trunk Mode publishes to `origin/refs/heads/main` from the existing
  `codex/publish-cucumber-scenario-proof-from-doughnut-an` worktree. The
  published Take is `26693b3e34c9e5cbb423336c0084f0019c077f3f`.
- GitHub Actions observer for `terryyin/open-dough` on `main` selects the
  active `ci.yml` workflow. Coordinator `honoka-seed-463-6daa31b6` owns
  `/tmp/dough-ci-501/watch-ADhJgP` (PID `93751`, Codex cell `g64:5`, command
  session `98991`).

## Plan review

Compatibility refinement retained all five slice boundaries. Each client
slice keeps its installation and producer changes together for verification in
that client. The copied collector and the current adapter path were exercised
without installed setup manuals. Live proof for the new client revisions and
release validation remain owned by the named slices.

## Execution complete

Product advice: no change. Both clients published the planned scenario
evidence through their existing CI channels. The exact hosted summaries
and revision-matched feature sources rendered in the mounted Intent page.

The mixed E2E workflow replay at `543fe7792` caught case details leaking to
a TypeScript spec when the fragment action stopped passing the suffix.
Restoring the suffix restored the passing baseline. No additional proof
action is needed for this check.
