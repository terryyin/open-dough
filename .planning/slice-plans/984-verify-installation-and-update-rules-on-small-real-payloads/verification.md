# Installation proof and timing

## Original family measurement

At the Take revision, in a private clean worktree on AC with Bash 5,
one worker and a one-minute load of 6.17, the six files passed in 33.14 s.
The runner was `caffeinate -s -i /usr/bin/time -p bash scripts/test.sh` with
`OPEN_DOUGH_TEST_JOBS=1` and `OPEN_DOUGH_TEST_TIMES` set. File totals
and counts (authored scenarios / loop-expanded variants, excluding setup):

| Distribution/tests/installation file | Seconds | Cases |
| --- | ---: | ---: |
| install.sh | 4.0 | 10 / 10 |
| install-repeat-force-public-payload.sh | 1.2 | 3 / 3 |
| install-refuses-unsafe-topology.sh | 3.9 | 3 / 24 |
| install-reports-real-copy-failure.sh | 1.9 | 3 / 3 |
| update-reports-replacement-failure.sh | 5.4 | 3 / 3 |
| install-all-tools.sh | 16.6 | 10 / 13 |

Original total 32 / 56. The planned cuts replace 21 / 43 and retain 11 / 13.
The update failure variant also observes propagation from the pinned installer
through `apply --force`. Retain one focused check of that shell boundary while
moving the individual copy and record failure cases to the operation.

## Byte copier proof

`matchPayload` and `copyThenMatchPayload` return discriminated outcomes.
`npm run --silent typecheck:distribution` rejected a numeric root (TS2345)
and an unknown outcome (TS2322), then passed after restoration. The independent
refactor preserved CLI use through a symlink, including Node's
`--preserve-symlinks-main`. Imported calls and CLI exit codes, diagnostics,
file bytes and modes passed the retained private probe. The public comparison
and partial-copy/record checks passed with the CI workflow check:

`npm run --silent lint -- --authored && npm run --silent typecheck:distribution && bash scripts/test.sh Distribution/tests/installation/compare-payload.sh Distribution/tests/installation/install-reports-real-copy-failure.sh Distribution/tests/support/ci-lint-job.test.mjs`.

## Root decision proof

The checked release request and its test caller rejected a numeric mode and
an unknown action (TS2322). With ordinary refusal changed to replacement,
the edited-Claude, missing-reference, stale-record and unrecorded-root cases
failed. After restoration, the seven Node cases passed, including the
two-root public skip/mtime and force/preservation checks. Installer input
hashing and pinned-source inspection now reach the new CLI and imports.

The Bash 5 command in Verification and measurement passed with the
additional consumers selected through `workspace-publication.test.mjs`,
`default-checkout-session*.test.mjs` and `one-shot-refinement*.test.mjs`
(38 files including the installation and support suites). The native
fixture identity and repository-release tests passed separately. Retained
run records and literal commands are in `s2-report.md` under the checkout's
Git evidence directory.
