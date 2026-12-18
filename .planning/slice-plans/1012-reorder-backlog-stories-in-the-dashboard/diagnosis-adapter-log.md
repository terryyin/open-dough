# Adapter request journal

[CI 50216238749 attempt 1, Distribution Node Tests / tests, step 9](https://github.com/terryyin/open-dough/actions/runs/50216238749/job/154872537767)
failed at 37f1caa137ff9c58c9d55aa11884735a55669522. See ci4.json under
`ev=$(git rev-parse --git-path open-dough/evidence)`. In ci-excluded-revision-adapter-cases.mjs:44,
completeRevision's discovery guard called polls → operations at
ci-integrated-state-custom-test-fixtures.mjs:80 and got
`SyntaxError: Unexpected end of JSON input`. No captured journal bytes.
No differences in Distribution/tests/skills/dough-execute-plan between
75614c7b1 and this revision. Slice 5 parked by coordinator outside the
tested tree. No temporary diagnostic edits.

## Round 1

Hypothesis before running. The wrapper appends newline-delimited JSON.
Polls can see an existing empty file before the first append or a partial
last record. Trimming and splitting asks JSON.parse to parse either one.
Exercise the real custom provider's listings with controlled file contents
through createIntegratedStateJourney, including a malformed completed line
as a negative control. Stop after one run of the journal tests. No load
repetition. If disproven, instrument the wrapper in the failing journey.

Territory.local, Darwin arm64, Node 24.21.0, 16 logical CPUs, AC, load
3.54, memory 56% free. No competing owned heavy work reported. One test
file in diagnosis, then up to three focused suites concurrently if still
healthy. Five-minute deadline per launch. I own local proof.

```sh
node .agents/skills/dough-execute-plan/scripts/slice-clock.mjs run --log "$ev/sl-journal-red" --exit-file "$ev/sl-journal-red.exit" -- caffeinate -s -i sh -c 'npm run --silent lint -- --authored && node --test --test-name-pattern="adapter journal" Distribution/tests/skills/dough-execute-plan/ci-integrated-state-custom.test.mjs'
```

sl-journal-red.run.json exit 1. Forced on one Node test worker. Empty file
1/1 and partial record after a complete request 1/1 both matched the CI
error and operations:80 and polls:125 stack. Malformed newline-terminated
record threw as expected 1/1. Retain these regression cases. The reader
parses a record before its terminator. Which incomplete state CI saw is
unknown. No environment ruled out, no unrelated defects. Clock at confirmation
reported round 1, cumulativeMinutes 1.8. Diagnosis complete.

Repair hypothesis. Like the GitHub fixture reader, parse only newline-terminated
records. Stop after one run of the three whole test files importing the
custom provider, including the reproduction and original failed journey.

Clock paused at 1.9 cumulative minutes. The reproducer sets up three real Git
fixtures (132–491 ms each here) for a reader. Preserve the probe diff in
`$ev/sl-journal-probe.patch` for replay and remove those diagnostic additions
after proof to respect the seed's fast-test limit.

```sh
node .agents/skills/dough-execute-plan/scripts/slice-clock.mjs run --log "$ev/sl-journal-green" --exit-file "$ev/sl-journal-green.exit" -- caffeinate -s -i sh -c 'npm run --silent lint -- --authored && node --test Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs Distribution/tests/skills/dough-execute-plan/ci-integrated-state-custom.test.mjs Distribution/tests/skills/dough-story-wrap-up/trunk-closure.test.mjs'
```

AC, 55% memory free, load 4.56, up to three Node test file workers.
sl-journal-green.run.json exit 0. All 52 passed, including the two forced
states (0/1 failures each), the malformed record check and the originally
failing adapter journey. Removed the exact temporary probe diff after this
run. ci4b.json confirmed one failed job and no inventory gaps. Local repair
proved. Delivery and CI remain with the coordinator.

The shared request journal reader passed 55 checks with both adapters. One repaired branch run will verify CI no longer parses unfinished records.
