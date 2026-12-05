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

## Destination preflight proof

The 36 ordinary and forced cases in `installation-destinations.test.mjs`
compare target entries, links and outside contents across both roots. An
isolated wrong classification of a file at a managed directory made four
read-only decision cases fail. With the check restored, all 38 focused files
and both typechecks passed. The public Bash 3.2 probe saw one planner call
with both roots and refusal of a late collision before writes. The native
fixture identity test passed with the transitive destination module input.
The full command and selections are in `s3-report.md` in the execution evidence.

Downloaded timing artifacts from main run 47464691067 show 27.4 s for
install-all-tools, 10.9 s for unsafe topology, 9.4 s for update replacement
failure, 8.9 s for install, 3.9 s for real copy failure, and 2.9 s for
repeat/force. Their summed file time was 63.4 s.

The independent refactor kept all 36 destination cases and removed duplicate
interpretation of their scenario definitions. The Node file, authored lint
and scoped typecheck passed again. As a second baseline, adding the existing
update-force-restores-latest file (which will retain the apply-adapter check)
gave 39.79 s elapsed across seven files, with one worker, load 3.71.
That file took 10.1 s locally and 16.4 s in the historical hosted run.

## Certification proof

The 50 Node cases include four in `install-certification.test.mjs`. Read-only
files force a real mid-copy or VERSION failure. Two private destination files
sharing an inode produce a real post-copy byte mismatch. Previous records
survive each error, including a fresh VERSION-only directory gaining no SOURCE.
Moving certification ahead of verification in a scratch copy made the old
SOURCE assertions fail in both the partial-copy and mismatch cases. The
surviving `update-force-restores-latest.sh` checks failure propagation through
the pinned installer and the absence of the force-success message.

The complete remaining installation and named consumer suites passed (37 files)
with both typechecks. Bash 3.2 reported a first-root success before a
second-root incomplete installation. Both original record-read diagnostics
and their ordinary/verified status and output matched. The native fixture
identity includes the transitive installer inputs. Commands, run records and
assertion locations are in `s4-report.md` in the execution evidence.

## Final local measurement

On the same AC-powered Mac, pinned Node, Bash runner and one worker, the six
original files (33.14 s at load 6.17) became five files (11.47 s at load
6.36), a 65.4% elapsed reduction. The retained install-all-tools and install
shell files took 10.0 s and 0.7 s. The new destination, action and
certification case files took 0.4 s, 0.2 s and 0.1 s on that runner.
Including update-force-restores-latest, which gained the single real apply
failure, the repeat family run fell from 39.79 s to 21.18 s (46.8%, loads
3.71 and 6.00). The update file took 10.0 s after and 10.1 s before.

The six original files held 32 authored shell journeys / 56 expanded variants.
Their replacements retain 11 / 13 shell journeys and add 50 individually
reported Node cases (10 action/record-read, 36 destination, 4 certification).
The existing update file gained one failure journey. No additional E2E time.
Each Node case creates and cleans up its own real filesystem fixture. There
is no shared release setup. Per-case median/p95/max were 8.02/18.45/39.70 ms
and 7.49/16.87/24.45 ms in two one-worker Node samples; zero over 100 ms.
Separate zero-matching-case controls (only a synthetic file event) took
102 ms for action, 64 ms for destination and 61 ms for certification. These
wall times include Node startup, imports, registration, reporter and shutdown.
The historically comparable hosted sums were 63.4 s and 79.8 s including the
update owner. [Hosted push CI on the implementation](https://github.com/terryyin/open-dough/actions/runs/47520728661)
passed at `e7643fba2`. The retained file times were 17.4 s for install-all-tools,
1.0 s for install, 0.4 s for destination, 0.3 s for action and 0.2 s for
certification. The family sum fell from 63.4 s to 19.3 s (69.6%). Including
update-force-restores-latest (14.3 s), the sum fell from 79.8 s to 33.6 s
(57.9%). These are summed hosted file times; the local figures above are
serial elapsed measurements.
