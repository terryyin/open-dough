# Cursor model launch prompt read in CI

Delivery decision: the two subject tests use the existing submitted-input
signal, keeping their original assertions. No additional refactor candidate
affects this repair. One hosted check of the repair publication should verify
that the original empty-prompt failure is gone under the CI shard workload.

[Failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)

GitHub Actions run 47091652201, attempt 1, e2e shard 1/6 (job 144201884884)
failed on branch revision `56b1337777d768ef46114d36734193138404c292`.
`agent-launch-cursor-model.spec.ts` read an empty string and expected the
execution command prefix at line 90. The test waited for the attach record,
then read terminal input immediately. Cursor launch and its test were
untouched by the story's writer cleanup. No active owner of this exact repair
was found. The preview slice's work is stashed at
`18e1a7f0b5c551b6f5a0151d7fa4a8f277806b44` through the CI repair helper.

Round 1 hypothesis: the test observes attach before the separate submitted
input, allowing the blank read. Run one focused reproduction at most under
the ordinary fixture, then use at most one controlled readiness observation
with the existing Cursor fixture if the race did not occur. Preserve the
assertions for the complete launch. Proof runs locally on awake AC macOS
under `caffeinate -s -i`, with the selected spec and one worker.

The single ordinary local run of the spec exited successfully. The quiet
reporter printed no case lines, so this supplies no local failure count.
The fake Cursor writes its attach record before its first terminal paint.
It appends the submitted paste to a different file only after receiving
Enter. A controlled verification will hold the first paint with the
existing `cursorHoldPaint` option, run only the execution case once, and
release paint in a `finally` immediately after the existing synchronous
prompt assertion. This creates the same attach-before-input condition
without changing any production path.

The one controlled run reproduced the CI signature. The execution case
received an empty string at the original `/^\/dough-execute-plan /`
assertion after observing the attach. Evidence is in
`cursor-model-prompt-held.log` (lines 6–16) and its run and reporter records
under the worktree Git evidence directory. The diagnostic patch is retained
there as `cursor-model-prompt-control.patch`. Round 1 ended at 1.5 active
minutes with one ordinary local pass and one matching controlled failure.

Repair hypothesis: waiting for the trailing carriage return in the fake
client's input records observes the submitted prompt at the same boundary
as its content assertions. Apply this to both cases in the affected spec,
which previously read that input immediately after attach. Restore the
ordinary fixture and make one full-spec, single-worker run with authored
lint on awake AC macOS. Keep the exact prompt, arguments, scope, and
continuation assertions.

The repaired spec passed both Chromium cases without a retry. The literal
command was `npm run --silent lint -- --authored && caffeinate -s -i npm run test:e2e -- e2e/launches/agent-launch-cursor-model.spec.ts --workers=1`.
The worktree Git evidence directory contains its terminal
`cursor-model-prompt-after.log.run.json` and
`cursor-model-prompt-after-reporter.json`. Published CI proof is pending.
