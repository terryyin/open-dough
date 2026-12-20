# Retained landing and Cursor report after Done

[Failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Round 1 at 6c805566acc7719e9193c146c358e02bd7f1975a, the registered HEAD.
[CI attempt 1](https://github.com/terryyin/open-dough/actions/runs/50575314381/attempts/1)
on Ubuntu 24.04 saw each failure once. Evidence in
`$(git rev-parse --git-path open-dough/evidence)` includes shard5.log:337-339
(job 156056271460, e2e5.zip, review/story-branch-retained-landing.spec.ts:170
got undefined instead of the unfinished report after Done) and shard2.log:332-334
(job 156056271415, sessions/agent-completion-cursor.spec.ts:163 got undefined
instead of the installed receipt after Done). CI host load unknown.

Hypothesis for one local reproduction of both journeys, stopping after one run.
Compared with Take 7da5b3280 the story changed dashboard/src/sessionListing.ts
to defer Done reports with messages, retaining completionListing. Both failing
assertions read completion directly from the overview. If the cause is that
contract change, the same two assertions should fail outside CI.
No diagnostic edits, no parked changes in this checkout. Coordinator saved the
notes work separately. On Territory.local, macOS, Node 24.21 on AC, 16 CPUs,
load 10.12 and 58% memory free with no other known active proof, run sequentially
under caffeinate with a 12-minute deadline. Reassess before green.

`npm run --silent lint -- --authored && npm run --silent test:e2e -- story-branch-retained-landing agent-completion-cursor`

Both signatures matched once each in one local run at the same lines. Two
workers per dashboard/test-support/support/runnerConfig.mjs, no retries.
See repair.log.run.json, repair.log and repair-artifacts/. Diagnosis paused
at round 1, cumulative 1.4 active minutes. The differing hosts rule out a
CI-only cause. No unrelated failures. No temporary instrument to revert.

For one post-change run of the same command, a scoped read should still
return the whole unfinished report unchanged by Done, and the overview
should still name the Cursor receipt via completionOf. The new helper
queries the installed server by host and session ID and parses its answer
with retainedSessionReadSchema. Only these two journeys consume the repaired
observations. Reassessed Territory.local on AC, load 4.10, 58% memory free
and no competing proof observed. Keep 12-minute deadlines and sequential
runs, then check static importers of the changed test support.

The repair run passed all three tests, including both exact comparisons
(repair-green.log.run.json, repair-green.log). Next, one static check of
changed sources and importers, with the other direct overview readers
checking still-open or quiet reports whose completion field stays inline.
No repeat of the already green journeys. AC, load 3.37 and 58% memory free.
`npm run --silent lint -- --authored && node_modules/.bin/eslint --max-warnings=0 --no-warn-ignored -- $(git diff --name-only) $(rg -l "agentLaunchSessions\.ts|story-branch-retained-landing\.spec\.ts|agent-completion-cursor\.spec\.ts" --glob "*.{mjs,tsx,ts}") && npm run --silent test:e2e -- agent-launch-done-question agent-completion-quiet-claude agent-completion-execution session-management-touch story-branch-landing-capture`

Static checks and eight adjacent cases passed (repair-consumers.log.run.json,
repair-consumers.log). The coordinator flagged the new wrapper as disallowed
by the North Star. Removed it entirely and used rawRequest directly with
the same production query fields and response schema in the landing spec.
Hypothesis for one final focused run of the original command above is that
the direct request keeps the complete report comparison and all three cases
pass without changes in test support. Territory.local on AC, load 4.65,
58% memory free and no competing proof observed.

Final direct read verified. Three tests passed (repair-final.log.run.json,
repair-final.log). No changes left in test support or production. No remaining
diagnostic experiment. CI for the repair follows coordinator delivery.
