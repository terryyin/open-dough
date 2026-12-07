# Set up CI proof for the dashboard

The dashboard's Intent **CI status** tab can show which of a project's Intent
locations a CI run proved: passed, failed and other counts per location, and
any CI part that did not report. It reads a summary the project's own CI
publishes. This guide wires that up once. The dashboard side needs no setup.

## Before you start

- `.planning/open-dough.json` lists `intent.locations`. Each location path
  you want proved is one **entry**, spelled exactly as configured. Locations
  sharing a directory use distinct `id` fields. When an outcomes job publishes
  one such entry, pass its ID as `--entry` and the repository directory as
  `--source-root`.
- Each entry's tests write a per-result report: one result per test case or
  per test file. An exit status alone proves nothing per test.
- Node.js 20.12 or later wherever the collector runs.
- CI is GitHub Actions (the workflow `ciWorkflow` names, default `ci.yml`),
  or the project reads its CI through a `ciAdapter`
  ([custom CI](custom-ci/custom-ci.md)).

## 1. Copy the collector

Copy the `ci-proof-*.mjs` modules from the installed
`dough-test-optimization/scripts/` directory into the project's CI scripts
directory and commit them. CI runs those copies. Copy them again after an
Open Dough update changes them.

Run `node <ci-scripts>/ci-proof-summary.mjs` with no command for its options
and report formats. If a runner's report is in another format, such as JUnit
XML, add a small converter that prints the outcomes format.

## 2. Write fragments in each test job

Each job that runs an entry's tests writes one fragment per entry after the
tests, pass or fail. Number a sharded job's parts `1` to `n`.

```yaml
env:
  CI_PROOF_REVISION: ${{ github.event.pull_request.head.sha || github.sha }}
# in each test job (strategy.fail-fast: false for a matrix), after the test step:
- if: ${{ !cancelled() && steps.tests.outcome != 'skipped' }}
  run: >-
    node <ci-scripts>/ci-proof-summary.mjs fragment
    --outcomes <report> --unit case --by-file
    --entry <entry> --part <part> --of <parts>
    --attempt "$GITHUB_RUN_ATTEMPT" --revision "$CI_PROOF_REVISION"
    --out "$RUNNER_TEMP/ci-proof"
- if: ${{ !cancelled() }}
  uses: actions/upload-artifact@v7
  with:
    name: ci-proof-fragments-${{ github.job }}-<part>-attempt-${{ github.run_attempt }}
    path: ${{ runner.temp }}/ci-proof/
    if-no-files-found: ignore
    retention-days: 1
```

`--by-file` lets the tab break an entry down by test file. `--by-case` also
lists cases by line (for example Gherkin scenarios). With `--playwright-record`
and `--by-case`, pass `--case-file-suffix .feature` to include case lines only
for repository paths ending in `.feature`. Every reported file still contributes
its outcomes and runtime.

## 3. Collect the summary

Add one job that `needs` every test job and runs `if: ${{ !cancelled() }}`:
download `ci-proof-fragments-*-attempt-${{ github.run_attempt }}`, then

```sh
node <ci-scripts>/ci-proof-summary.mjs summarize --fragments <dir> \
  --expect <entry>=<parts>:<case|file> [--expect …] \
  --repository "$GITHUB_REPOSITORY" --run-id "$GITHUB_RUN_ID" \
  --attempt "$GITHUB_RUN_ATTEMPT" --revision "$CI_PROOF_REVISION" \
  --out "$RUNNER_TEMP/ci-proof-summary.json"
```

and upload that file as `ci-proof-summary-attempt-${{ github.run_attempt }}`
for as long as the tab should show proof (for example 30 days). List one
`--expect` per entry and unit, in `intent.locations` order; the collector log
names any missing or ambiguous part.

The dashboard reads the artifact with the developer's `gh`, which needs
Actions read access to the repository.

## With a CI adapter

Run the same `fragment` and `summarize` commands in the attempt's own job,
naming the attempt with `--attempt-id <attemptId>` and the full revision that
the adapter's `discover` returns. Keep the summary file where the adapter can
return it whole from its `proof` operation
([CI proof reads](custom-ci/custom-ci-proof.md)).

## Check it

After a run, the CI status tab shows Proof for the run's revision. Open
Dough's own [`ci.yml`](../.github/workflows/ci.yml) and its
[`ci-proof-fragments`](../.github/actions/ci-proof-fragments/action.yml) and
[`ci-proof-summary`](../.github/actions/ci-proof-summary/action.yml) actions
are a working example.
