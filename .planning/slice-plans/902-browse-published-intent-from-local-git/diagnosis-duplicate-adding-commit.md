# Duplicate adding-commit lookup on reallocation

Run 46325702992 attempt 1, e2e shard 4/6 job 141543859590, registered execution SHA `dd2ea5d10c406ce373840c58c9505ff7193bb6bc`. Complete failed-job inventory named one test failure. `unchanged-assignment-credit.spec.ts` observed two requests for the same D adding SHA in the reallocation step, expected one. The earlier focused macOS one-worker run passed.

Slice 4 is quiescent and parked at stash OID `2a4da11c52ab341d3361e50b34b583ce07607f41`. The coordinator retains the private restore record. Diagnosis runs on published HEAD `dd2ea5d10c`.

## Round 1

Hypothesis: overlapping requests through `commitRecorder` see an empty memo and start two provider reads before either fills it. Plan timestamp comparison and allocation enrichment can both ask for D. Use one deterministic hold-based reproduction before a fix to discriminate from a sequential re-enrichment, with a stop after one matching failure. Maintain per-caller retained-answer eligibility and independent waiter cancellation.

Reproduction: `caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES bash -c 'npm run --silent lint -- --authored && npm run test:dashboard:backend -- adding-commit-sharing.spec.ts --workers=1 --reporter=line'`. The initial lint gate refused the test's unavailable Promise API. Using the existing provider hold and a comparison arrival event let lint and the runner proceed. On macOS, one worker, with a Git origin admitted and published HEAD unchanged, the one test reproduced two exact adding-SHA reads while both answers succeeded. Log record `ci-commit-race-before-corrected.log.run.json`. Round paused at 3 active minutes.

## Correction

Hypothesis: a shared live read keyed by repository and commit closes the interval between entering lookup and storing the memo. Per-caller retained eligibility is checked before joining live work. A departing waiter must release only its own wait and the last departure must permit retry. Run the focused backend selection once after the change, then run the original browser scenario once on the confirmed candidate.

The first correction command stopped before tests in authored lint's autofix dry run. Direct ESLint located two shorthand callbacks returning void in the new test. Use block callbacks and make one repeat of the same backend gate.

The repeated backend gate proved the duplicate lookup fixed but exposed a new shared-timeout classification mismatch in two late-waiter cases. The commit-level `OutstandingReads` can reach its shared bound before the provider classifies its inner bound. Preserve the existing timed-out failure at the new boundary. Recheck the affected backend gate once for that hypothesis before the browser proof.

The final backend gate passed authored lint, 49 Vitest cases, nine Playwright backend cases, and dashboard typecheck. The original browser reallocation and the avatar and restart journeys all passed. The held reproduction observed one exact SHA lookup with both answers intact. New cases proved independent cancellation, retry after the last departure, and per-pin eligibility of retained records during a live lookup. Evidence: `ci-commit-race-after-bound-correction.log.run.json`, `ci-commit-race-browser.log.run.json`, `ci-commit-race-consumer-trace.md`, and `ci-commit-race-return.md` in checkout Git evidence. Correction proof ended at 3.6 active minutes.

Hosted check: publish this repair once. The original failing shard should observe a single provider request for D. Inspect any new failed attempt before another publication.

[Failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
