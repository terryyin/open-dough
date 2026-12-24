# Diagnosis: e2e-shard-4

Identity: SEED-360#view-cursor-task-token-usage
Failed SHA: ff044429162192d49dce651b8d2939a5121d9d0d
Branch: cursor/view-token-usage-for-dashboard-launched-cursor-t
Run: https://github.com/terryyin/open-dough/actions/runs/51600926574
Attempt: 1
Job: e2e / shard 4/6 (159489206834)
Failed step: Run the group's browser tests
Observer: /tmp/dough-ci-501/watch-CgRnWm

## Failure signature

CI job `e2e / shard 4/6` failed on registered slice 4 revision
`ff044429162192d49dce651b8d2939a5121d9d0d`. The failed step is
`Run the group's browser tests`. GitHub job logs stayed unavailable
(`gh failed`) on the first diagnostic and on one retry. No failing test
name was recovered from GitHub.

Shard 4 of `e2e` in `.github/workflows/ci.yml` selects
`e2e/observation/**` and `e2e/terminals/**`. Slice 4 published
`e2e/configuration/system-settings-usage-graphbuild.spec.ts`, which shard 1
runs, not shard 4.

## Parked changes

Slice 5 unfinished work is stashed for this repair:
record `/var/folders/65/16p4k5qj42qg7l46k2j0nhj40000gn/T/dough-ci-repair-stash-Bu2M57/record.json`
OID `23060aac6a0df488f8d7ce76613ac4bbe7c4ef28`.
Parked paths: GraphBuild coverage scan, Token index unavailable handling,
Usage cohort note, GraphBuild frontend coverage spec, and
`cursor-coverage.spec.ts`. HEAD is the failed slice 4 revision.

## Attribution

This execution published `ff044429` (“Choose GraphBuild in Usage.”).
Slice 4 offered GraphBuild in Usage, named GraphBuild in the empty Tools
prompt, and added GraphBuild frontend and E2E configuration journeys.
Local slice 4 proof covered frontend `system-settings-usage` and E2E
`configuration/system-settings-usage-tools.spec.ts` plus
`configuration/system-settings-usage-graphbuild.spec.ts`. Full e2e shard 4
was not run locally.

A failure on this registered revision is this execution's to diagnose and
repair, including a failure that predates the slice 4 change.

## Round 1

Status: starting. Cause unknown. Next experiment: recover the failing test
names and reproduce locally on this Mac at HEAD `ff044429`.
Hypothesis: shard 4 failed in an observation or terminals browser journey,
possibly from a shared Usage, dashboard, or test-support change on this
story branch. Stopping count: one diagnostic retry, then one focused
reproduction of the named failing tests, then the shard 4 selection only if
focused names cannot be recovered.

### Diagnostic recovery

`node .agents/skills/dough-execute-plan/scripts/ci-github-diagnostic.mjs failure terryyin/open-dough 51600926574 1`
still reports inventory incomplete: job `e2e / shard 4/6` (`159489206834`)
log unavailable (`gh failed`). Evidence:
`slice4-ci-failure-51600926574-repair.json`. No failing test name recovered
from GitHub. Missing logs are not infrastructure evidence.

### Local shard-4 recovery

Hypothesis: the CI failure is an observation or terminals browser assertion,
timeout, or setup error on this revision, possibly from a shared Usage,
dashboard, or test-support change on this story branch. Names cannot be
recovered from GitHub, so one local shard-4 selection recovers them.
Stopping count: 1.

Expensive-proof decision: this Mac on AC power; load averages 3.13 4.39 6.09;
lizard paired benchmark is running. Recover names with the project's shard-4
selector rather than guessing. Command:
`OPEN_DOUGH_E2E_SPLIT=4/6` as CI sets `OPEN_DOUGH_E2E_SPLIT` for
`e2e / shard 4/6`. Focused proof starts with authored lint. Reconsider if AC
power drops, load rises sharply, or the run fails for resource reasons.

### Local shard-4 recovery result

Run record: `ci-repair-e2e-shard-4-recover.log.run.json`, exit 0, HEAD
`ff044429`, uncommitted diagnosis only. Duration about 214 seconds. Authored
lint printed `Checking lint findings on authored files...`. The e2e group
prints `OK (tests run: 173)` on success. The CI signature did not reproduce
locally under the default local 2-worker run.

Slice 3 revision `44846b94` CI succeeded on run 51597669589, so shard 4
passed on the previous story-branch revision. Slice 4's product change is
Usage view copy and GraphBuild cohort note; System settings opens on
General, and only `e2e/terminals/agent-terminal-theme.spec.ts` in shard 4
opens System settings, without switching to Usage.

The local pass does not repair the CI failure. Next: confirm the shard-4
selection listed observation and terminals specs, then one CI-mode shard-4
run because CI uses every core (`workers: availableParallelism()`) while
local defaults to 2.

### Confirm shard-4 selection

Hypothesis: the recovery command selected shard 4's observation and
terminals specs. Stopping count: 1 listing.

The project's selector `selectedFiles(..., "4/6", e2e)` returned 79 files:
56 `observation/` and 23 `terminals/`, none outside those folders.
Playwright `--list` is silent under the quiet reporter, so the listing log
is empty. The recovery run's `OK (tests run: 173)` is the e2e success
summary (`reportSuccess: true`); authored lint does not print that line.
Local shard 4 therefore ran 173 tests and passed.

### CI-mode shard-4 reproduction

Hypothesis: the CI failure is a shard-4 observation or terminals defect
that appears under CI runner settings. Local runs use 2 workers; CI sets
`workers` to every core. Slice 4's Usage change is not mounted on System
settings' default General view. Stopping count: 1.

Expensive-proof decision: this Mac on AC power; 16 cores; load averages
3.27 4.36 5.59; lizard paired benchmark is running. Run the project's CI
form of the shard-4 command (`CI=true`, `OPEN_DOUGH_E2E_SPLIT=4/6`) once.
Reconsider if AC power drops, load rises sharply, or the run fails for
resource reasons.

### CI-mode shard-4 reproduction result

Run record: `ci-repair-e2e-shard-4-ci-mode.log.run.json`, exit 1, duration
about 177 seconds. `CI=true` on this Mac set Playwright workers to 16.
Load averages after the run: 38.90 23.23 13.35. Five tests failed:

- `e2e/observation/auto-refresh-branches.spec.ts:55` — `Reading plan slices…`
  still present; page snapshot `Dashboard connection: awaiting updates since return`
- `e2e/observation/auto-refresh-unusable-branch.spec.ts:53` — same unsettled
  `Reading plan slices…`
- `e2e/terminals/agent-terminal-cursor-trust-page.spec.ts:31` —
  `heldOnWorkspaceTrust` false; `socket hang up`
- `e2e/observation/unchanged-assignment-credit.spec.ts:100` — 30000ms timeout
- `e2e/terminals/agent-launch-ad-hoc-terminal.spec.ts:167` — 30000ms timeout

Artifacts preserved under
`ci-repair-e2e-shard-4-ci-mode-artifacts/`. This run overloaded the host, so
it is not a matching reproduction of the GitHub failure. GitHub
`ubuntu-24.04` standard runners have 4 cores; this Mac's `CI=true` uses 16.

Environments ruled out: default local 2-worker shard 4 passed 173 tests
once. 16-worker CI mode on this Mac failed under load 38.9 and is ruled out
as a faithful CI match.

Next: after load returns near the dispatch band, one shard-4 run with
`CI=true` and `--workers=4` to match GitHub core count. Stopping count: 1.
Do not start that run while load remains sharply elevated.

### GitHub-like 4-worker shard-4 result

Load before the run: 5.68 15.29 11.67. AC power held.
Run record: `ci-repair-e2e-shard-4-workers4.log.run.json`, exit 0.
`OK (tests run: 173)`. Duration about 168 seconds. The GitHub-like 4-worker
CI form of shard 4 passed on this Mac.

GitHub logs remain unavailable on
`slice4-ci-failure-51600926574-repair-2.json`.

Environments ruled out, one run each: local 2-worker pass; GitHub-like
4-worker pass. 16-worker `CI=true` failed under host overload and is not a
CI match.

The CI failure is still unreproduced. Next experiment is a different kind:
read the failed attempt's job start and completion times from the same
GitHub job listing the diagnostic already uses, to see whether shard 4
ended near the 8-minute job bound. Stopping count: 1.

### CI job timing and proof fragment

Evidence: `slice4-ci-job-times-51600926574.json`,
`slice4-ci-shard4-steps-51600926574.json`,
`slice4-ci-artifacts-51600926574/proof/e2e-case-4.json`.

Shard 4 job ran 14:05:50Z–14:10:37Z. Browser step ran 14:06:12Z–14:10:28Z
(4 min 16 s), inside the 450 s browser deadline. Every other job on the
attempt succeeded, including e2e shards 1, 2, 3, 5 and 6. Timeout is ruled
out.

CI proof fragment for e2e part 4: 172 passed, 1 failed.
Failed file: `e2e/terminals/agent-terminal-submit-and-close.spec.ts`
(0 passed, 1 failed, 10481 ms). All observation specs passed. The other
terminal specs passed, including `agent-terminal-theme.spec.ts`.

The failure-output zip download timed out twice at the GitHub request's
20 s bound. The CI assertion text is still unrecovered.

### Focused reproduction of the named CI failure

Hypothesis: `e2e/terminals/agent-terminal-submit-and-close.spec.ts` fails
at HEAD `ff044429` with the CI signature. Stopping count: 1 focused run.

### Focused reproduction result

Run record: `ci-repair-e2e-shard-4-focused-before.log.run.json`, exit 0,
HEAD `ff044429`. Log: authored lint, then `OK (tests run: 1)`. The CI
signature did not reproduce on one local focused run.

The failure-output zip later downloaded with a 90 s GitHub bound.
Evidence: `slice4-ci-artifacts-51600926574/failure-output/`.

### CI assertion and page snapshot

`report.txt`: FAIL `e2e/terminals/agent-terminal-submit-and-close.spec.ts:62`
step `Given the session is ready for review and the input is focused`.
`expectSessionReads` waited 5000 ms for `.session-state` text
`Ready for review`; the element was not found. Call:
`ListedSession.reads` at `storyColumnsBoard.ts:57`, spec line 112.

Snapshot: Story B session shows Claude Code, More session actions, Shown
in terminal, and no state words. Banner `1 session working`. Connection
`updates received since return`. Terminal still open. Working on a story
card has no `.session-state`; that matches a session still read as Working
after `done-live`.

CI browser time for the spec: 12.7 s in `times/browser-times.txt`; proof
fragment duration 10481 ms, consistent with a 5 s assertion timeout.

### CI trace of the Ready reveal read

Extracted trace: `slice4-ci-submit-and-close-trace/`.

`composeSession` lists the session working (`claudeListsSession`). The
later `reads("Working")` therefore does not wait for a new listing.

Trace monotonic times:

- 200261 hide, 200295 show (`reads("Working")`)
- 200323 sessions GET held revision `510e7fad…`, later aborted (status -1,
  235 ms). Abort aligns with the Ready hide at 200540.
- 200375 Working `toHaveCount` (already Working)
- 200540 hide, 200565 show (`reads("Ready for review")`)
- 200589 sessions GET held the same revision, 200, 41 ms, body 96 bytes
- 200612 `toHaveText` `Ready for review` starts; snapshot still Working

A held overview whose revision still stands answers
`{"revision":"…","unchanged":true}` (`machineSessionsAnswer.ts`), about
96 bytes. The Ready reveal was answered unchanged, so the page kept
Working. Reveal reads are not fresh (`machineOverviewSchedule.ts`).
E2E sets `DOUGH_SESSIONS_REUSE_MS` to 1 and `DOUGH_ALERT_CHECK_MS` to
3600000, so a stale unchanged answer is not followed by another listing
within the 5 s assertion.

Slice 4 changed Usage view files only. This terminals journey does not
open Usage. Slice 3 CI passed shard 4. The defect is owed here anyway.

Environments ruled out, one run each: local 2-worker shard 4 pass; 4-worker
CI-like shard 4 pass; focused spec pass. 16-worker `CI=true` failed under
host overload and is not a CI match. Natural local runs did not reproduce
the signature.

Leading hypothesis: `reads("Working")` starts a non-fresh listing that is
still in flight when the spec writes `done-live` and hide/shows for
`Ready for review`. The Ready reveal joins that earlier observation, the
held Working revision still stands, and the card never shows Ready for
review. Local listing finishes before `done-live`, so the same journey
passes.

### Forced listing-delay reproduction

Hypothesis: delaying every fake `claude agents` listing by 800 ms keeps
the Working reveal observation in flight across `done-live` and the Ready
hide/show, so the focused spec fails with the CI signature (`.session-state`
missing, session still Working). If the Ready reveal starts a new listing
after `done-live`, the delay only slows a correct Ready answer and the
spec still passes. Stopping count: 1.

Temporary diagnostic edit, to revert after the run: 800 ms wait at the
start of the fake `claude` `agents` handler in
`dashboard/test-support/fixtures/fake-claude`.

### Forced listing-delay result

Run record: `ci-repair-e2e-shard-4-listing-delay.log.run.json`, exit 0,
duration 16.9 s (undelayed focused run 8.0 s), so the delay ran.
`OK (tests run: 1)`. The CI signature did not appear. Diagnostic edit
reverted. HEAD still `ff044429`.

That wait sat before `listed()` read `agents.json`. An observation that
began before `done-live` could still print the new listing after the wait.
The pass does not refute the join hypothesis.

### Snapshot-then-delay reproduction

Hypothesis: snapshot `agents.json` first, then wait 800 ms before printing,
so an observation begun before `done-live` still answers Working. The
focused spec then fails with the CI signature. Stopping count: 1.

Temporary diagnostic edit, to revert after the run: in the fake `claude`
`agents` handler, read the listing, wait 800 ms, then print the snapshot.

### Snapshot-then-delay result

Run record: `ci-repair-e2e-shard-4-snapshot-delay.log.run.json`, exit 0,
duration 16.2 s. `OK (tests run: 1)`. The CI signature did not appear.
Diagnostic edit reverted. Fake `claude` is hard-linked from the fixture,
so the delay ran in the journey.

The join hypothesis is not confirmed. A local pass with an 800 ms held
Working snapshot can still mean the local interval from `reads("Working")`
to `done-live` exceeded 800 ms, so the held observation finished first.
CI's interval was 245 ms. Cause remains unknown. No repair edit.

### Round 1 end

Round 1 recovered the failing spec, assertion, snapshot, and the Ready
reveal's 96-byte unchanged sessions answer. Natural local runs and two
listing-delay forces did not reproduce the signature. Clock at this
update: round 1, about 14.7 of 15 minutes.

Next discriminating experiment, a different kind: one local Playwright
trace of the undelayed focused spec, measuring the interval from
`reads("Working")` show to `done-live`, and whether the Ready reveal
answer is a full overview or the 96-byte unchanged body. Stopping count: 1.

## Round 2

Status: starting. Cause unknown. Coordinator started round 2.
Clock at start: round 2, remainingMinutes 15 at dispatch, cumulativeMinutes
15.2. This update: remaining about 13.3.

CI network already captured: Working reveal `GET /__agent-launch` held
revision `510e7fad…`, aborted (status -1, 235 ms). Ready reveal held the
same revision, 200, 41 ms, `content-length` 96. Neither reveal sent
`x-open-dough-sessions-fresh`. Working show 200295 to Ready hide 200540 is
245 ms. Playwright traces do not record the Node-side `done-live` write;
the local trace will bound that write between the Working assertion and
the Ready hide.

### Undelayed local Playwright trace

Hypothesis: locally, the Working reveal listing finishes before
`done-live`, the interval from `reads("Working")` show to the Ready hide
is longer than CI's 245 ms, and the Ready reveal answers a full overview
rather than the 96-byte unchanged body. If the local Ready reveal is also
the 96-byte unchanged body while the spec still shows Ready for review,
that body alone does not explain the CI signature. If the local interval
is at or below 245 ms and the Ready answer is still a full overview, the
join-across-`done-live` hypothesis is weakened. Stopping count: 1.

Expensive-proof decision: this Mac on AC power; load averages 10.87 8.14
8.63; lizard paired benchmark may still be running. One focused undelayed
spec with `--trace on`. A passing run deletes `e2e/test-results/`, so the
trace is copied to evidence while the run is in flight. Do not use
`CI=true`. Reconsider if AC power drops or the focused run fails for
resource reasons.

Temporary diagnostic edits: none. Fake `claude` stays undelayed.

### Undelayed local Playwright trace result

Run record: `ci-repair-e2e-shard-4-round2-undelayed-trace.log.run.json`,
exit 0, HEAD `ff044429`. Log: authored lint, then `OK (tests run: 1)`.
Duration about 21 s. Trace copied to
`ci-repair-e2e-shard-4-round2-undelayed-trace/` before the passing run
deleted its output directory. Extracted under that folder's `extracted/`.
Load after: 8.07 7.98 8.49. AC power held.

Local monotonic times from `extracted/test.trace` and `1-trace.trace`:

- Working step 15251.586; `claudeSessionBecomes(..., "working")` is
  Node-side before the hide
- Working hide 15280.489, show 15350.090
- Working `toHaveCount` 15359.387 (already Working)
- Command+Enter 15373.203; terminal stays open 15378.380
- Ready step / `done-live` 15381.865
- Ready hide 15382.443, show 15590.665
- Ready `toHaveText` 15596.811, passed

Working show to `done-live`: 31.8 ms. Working show to Ready hide: 32.4 ms.
Ready hide to Ready show: 208.2 ms. Round 1's guess that the local
interval exceeded 800 ms is refuted. CI Working show 200295 to Ready hide
200540 remains 245 ms; CI Ready hide to show is 25 ms.

Local sessions GETs:

- Working reveal held `46dcfdc0…`, aborted, 232.5 ms, same shape as CI
- Ready reveal held `46dcfdc0…`, 200, 336.9 ms, 631-byte **changes**
  body: base `46dcfdc0…`, revision `775a533c…`, Story B activity
  `review`. Not the 96-byte unchanged body.
- A later fresh read returned the session to working; the second Ready
  reveal again answered changes to review; a later fresh Ready read
  answered 96-byte unchanged while the page already held review.

The CI signature did not reproduce. The local Ready reveal saw the
`done-live` listing. Cause remains unknown. The remaining difference is
why CI's Ready reveal kept the Working revision.

Listing uses `AbortSignal.timeout(10000)` in `launchStates.ts`, not the
HTTP waiter signal, so aborting the Working GET does not cancel
`claude agents`. A later non-fresh Ready ask can join a still-running
observation (`sharedObservation.ts`). Fake `claude` reads `agents.json`
at the start of the `agents` handler.

### Listing and write timestamps

Hypothesis: locally, the listing that answers the Ready reveal reads
`agents.json` after `done-live`, so it sees `done`. If that Ready listing
still reads `working`, the page got Review from a later read, and the
join-before-`done-live` story is wrong even locally. Stopping count: 1.

Temporary diagnostic edits, to revert after the run: append timestamped
listing reads in `dashboard/test-support/fixtures/fake-claude`, and
timestamped `claudeSessionBecomes` writes in
`dashboard/test-support/support/fakeClaudeListing.ts`, both to an evidence
log named by `OPEN_DOUGH_CI_REPAIR_LISTING_LOG`.

### Listing and write timestamps result

Run record: `ci-repair-e2e-shard-4-round2-listing-stamps.log.run.json`,
exit 0. Log: authored lint (with typecheck of the uncommitted test-support
edit), then `OK (tests run: 1)`. Evidence:
`ci-repair-e2e-shard-4-round2-listing-stamps.jsonl`. Diagnostic edits
reverted. HEAD still `ff044429`.

Stamps, epoch ms:

- 3333 write listed; 4001, 4377, 5388 list working
- 5868 write working; 5927 write `done-live` (59 ms later)
- 5965 list **done** (38 ms after `done-live`)
- later working write, working lists, second `done-live`, done lists

No `claude agents` ran between the working write and `done-live`. The
first listing after `done-live` read `done`. The local Ready reveal
therefore observed review. The CI signature did not reproduce.

The stamp run did not record Playwright GET times, so it does not show
whether the Working reveal asked at all. Next: one combined trace and
listing-stamp run of the same undelayed spec. Hypothesis: the Working
reveal GET starts, but no `claude agents` runs between the working write
and `done-live`; the Ready listing reads `done`. If a listing between
those writes reads `working`, the local pass is not explained by a
post-`done-live` listing. Stopping count: 1.

### Combined trace and listing stamps result

Run record: `ci-repair-e2e-shard-4-round2-trace-and-stamps.log.run.json`,
exit 0. Trace and stamps:
`ci-repair-e2e-shard-4-round2-trace-and-stamps/` and
`ci-repair-e2e-shard-4-round2-trace-and-stamps.jsonl`. Diagnostic edits
reverted.

Aligned epoch ms:

- 5395 write working; Working step 5394; Working GET 5409, aborted 114 ms
- 5432 write `done-live` (37 ms after working write, 23 ms after Working GET)
- 5462 `claude agents` reads **done** (30 ms after `done-live`)
- 5527 Ready GET, 111 ms, 631-byte changes to review

The Working reveal listing started after `done-live` and read `done`.
Locally the journey reaches `done-live` in 37 ms, before `claude agents`
reads `agents.json`. CI Working show to Ready hide is 245 ms, long enough
for that listing to read working first. Round 1 listing delays snapshotted
after local `done-live`, so they read `done` and could not reproduce CI.

Leading hypothesis: CI's Working reveal listing reads working before
`done-live`; the Ready reveal joins that observation or is answered from
the Working revision, gets the 96-byte unchanged body, and the card stays
Working. Locally the same listing reads `done`, so Ready sees review.

### Delayed `done-live` reproduction

Hypothesis: delaying the `done-live` write by 250 ms lets the Working
reveal listing read working before `done-live`. If the Ready reveal then
joins that Working observation, the focused spec fails with the CI
signature. If the Working observation finishes before Ready and Ready
starts a new listing after `done-live`, the spec still passes. Stopping
count: 1.

Temporary diagnostic edits, to revert after the run: 250 ms wait before
each `done-live` write in `fakeClaudeListing.ts`, plus the listing and
write stamps used above.

### Delayed `done-live` reproduction result

Run record: `ci-repair-e2e-shard-4-round2-done-live-delay.log.run.json`,
exit 0. Stamps: `ci-repair-e2e-shard-4-round2-done-live-delay.jsonl`.

- 6529 write working
- 6609 listing reads **working** (before `done-live`)
- 6955 write `done-live`
- 7025 listing reads **done**

The Working listing read working, then Ready started a new listing after
`done-live` and saw done. The spec passed. Delaying `done-live` alone
does not reproduce CI. CI's Ready answer was 41 ms unchanged, so it did
not wait for a new listing.

### Held Working listing after delayed `done-live`

Hypothesis: with `done-live` delayed 250 ms so the Working listing reads
working first, snapshot `agents.json` then wait 800 ms before printing,
so that observation is still in flight at the Ready reveal. Ready joins
it, answers unchanged, and the spec fails with the CI signature. New
evidence changed the round 1 listing-delay conditions: those snapshots
happened after local `done-live`. Stopping count: 1.

Temporary diagnostic edits, to revert after the run: keep the 250 ms
`done-live` delay and stamps; in fake `claude` `agents`, read the listing,
wait 800 ms, then print the snapshot.

### Held Working listing after delayed `done-live` result

Run record: `ci-repair-e2e-shard-4-round2-held-working-listing.log.run.json`,
exit 1, HEAD `ff044429`, uncommitted diagnostic edits. Duration about 54 s.
Log: FAIL `e2e/terminals/agent-terminal-submit-and-close.spec.ts:62` step
`Given the session is ready for review and the input is focused`.
`.session-state` `Ready for review` not found within 5000 ms. Same spec,
step, and assertion as CI.

Stamps: `ci-repair-e2e-shard-4-round2-held-working-listing.jsonl`.

- 2567 write working
- 2687 listing reads **working** (120 ms after the working write)
- 3042 write `done-live` (475 ms after the working write)
- no listing after `done-live`

Trace: `ci-repair-e2e-shard-4-round2-held-working-listing/extracted/`.
Working reveal GET held `6f3e66f8…`, aborted. Ready reveal GET held the
same revision, 200, 476 ms, body 96 bytes, no
`x-open-dough-sessions-fresh`. That is the CI Ready answer shape.

The CI signature reproduced. Cause confirmed: `reads("Working")` starts a
non-fresh listing that reads working before `done-live` and is still in
flight at the Ready hide/show. The Ready reveal joins that observation,
the held Working revision still stands, the server answers
`{"revision":"…","unchanged":true}`, and the card stays Working. Local
natural runs pass because the Working listing starts after `done-live` and
reads `done`. CI Working show to Ready hide is 245 ms, long enough for
that listing to read working first.

Temporary diagnostic edits remain in the tree for the post-fix proof of
this reproduction: 250 ms `done-live` delay, listing stamps, and 800 ms
snapshot-then-print in fake `claude` `agents`.

### Repair: revealed overview reads ask afresh

Hypothesis: making a revealed overview read fresh makes the Ready reveal
wait out the in-flight Working observation, then start a new listing after
`done-live`. The held-listing reproduction then shows Ready for review.
Stopping count: 1.

The repair is in `dashboard/src/machineOverviewSchedule.ts`: a revealed
ask sets `fresh`, as an explicit `rereadFresh` already does. Regular
visible polls stay unmarked. Temporary diagnostic edits stay until that
reproduction is proved after the fix.

### Repair result on the held-listing reproduction

Run record:
`ci-repair-e2e-shard-4-round2-held-listing-after-fresh-reveal.log.run.json`,
exit 0. Log: authored lint, then `OK (tests run: 1)`. Duration about 108 s.

Stamps:
`ci-repair-e2e-shard-4-round2-held-listing-after-fresh-reveal.jsonl`.

- 5397 write working
- 5494 listing reads **working**
- 5752 write `done-live`
- 6548 listing reads **done** (after the held Working listing settled)

The same force that failed before the fix now passes. A later `done-live`
again listed done after its reveal. The copier kept a leftover pre-fix
trace and `report.txt` under
`ci-repair-e2e-shard-4-round2-held-listing-after-fresh-reveal/`; those
files are the earlier failing run, not this pass. The pass log and stamps
are the evidence.

Temporary diagnostic edits in `fake-claude` and `fakeClaudeListing.ts`
reverted. HEAD still `ff044429`. Uncommitted repair:
`dashboard/src/machineOverviewSchedule.ts`.

### Undelayed focused spec after the repair

Hypothesis: the undelayed focused spec still passes with revealed reads
fresh, and the natural local journey still shows Ready for review.
Stopping count: 1.

### Undelayed focused spec after the repair result

Run record: `ci-repair-e2e-shard-4-round2-focused-after-repair.log.run.json`,
exit 0. Log: authored lint, then `OK (tests run: 1)`. Diagnostic edits
already reverted. Uncommitted repair remains
`dashboard/src/machineOverviewSchedule.ts`.

### Consumer proof after the repair

Hypothesis: journeys that hide and show the Board still settle when the
revealed overview read is fresh, and opening plus regular polls stay
unmarked. Stopping count: 1 batch of the frontend sessions specs that call
`revealPage`, plus `machine-session-stream-fallback.spec.ts`; then one
batch of e2e hide/show sessions journeys,
`e2e/terminals/agent-terminal-maximize.spec.ts`, and
`e2e/launches/agent-launch-host-switch-fresh.spec.ts`. Shard 4 follows only
if those pass and the remaining clock still fits. Do not use `CI=true`.
Load averages 11.34 11.29 10.53; AC power held.

### Consumer proof after the repair result

Frontend run record:
`ci-repair-e2e-shard-4-round2-frontend-reveal-consumers.log.run.json`,
exit 0. 10 files, 31 tests passed. Includes
`a sessions read told to ask again keeps the listed sessions, and a hidden
page stops waiting on its read` and
`a notice arriving during the fresh Host read waits for that read before
reconciling`.

E2E run record:
`ci-repair-e2e-shard-4-round2-e2e-reveal-consumers.log.run.json`, exit 0.
`OK (tests run: 9)`: sessions hide/show journeys, terminal maximize
hide/show, and Host-switch fresh reads whose opening and regular polls
stay unmarked.

### Shard 4 after the repair

Hypothesis: observation and terminals journeys that open the Board still
pass when a page seen again asks the machine overview afresh. The CI
failure was shard 4, and the repair's effect is that shared reveal read.
Stopping count: 1. Local 2-worker shard 4, not `CI=true`. Load averages
7.06 9.50 9.91; AC power held. Reconsider if the run fails for resource
reasons.

### Shard 4 after the repair result

Run record: `ci-repair-e2e-shard-4-round2-shard4-after-repair.log.run.json`,
exit 0. Log: authored lint, then `OK (tests run: 173)`. Duration about
248 s. Local 2-worker `OPEN_DOUGH_E2E_SPLIT=4/6`. The CI signature did not
appear.

### Remaining hide/show launch journeys

Hypothesis: the two launch specs that hide and show the Board still pass
when a revealed overview read is fresh. Stopping count: 1.

### Remaining hide/show launch journeys result

Run record: `ci-repair-e2e-shard-4-round2-launch-hide-show.log.run.json`,
exit 0. `OK (tests run: 2)`.

### Sessions directory after the repair

Hypothesis: e2e sessions journeys that open the Board still pass when a
page seen again asks the machine overview afresh. `storyColumnsPage`
advances a published revision by hide/show. Stopping count: 1. Local
2-worker `e2e/sessions/`, not `CI=true`.

### Sessions directory after the repair result

Run record:
`ci-repair-e2e-shard-4-round2-sessions-after-repair.log.run.json`, exit 0.
`OK (tests run: 160)`. Duration about 358 s.

### Slice 4 Usage journeys after the repair

Hypothesis: choosing GraphBuild still shows its Token index; Codex and
Claude answers stay unchanged; the host id stays `cursor`; the spoken
name is GraphBuild. The repair does not edit Usage files. Stopping
count: 1.

### Slice 4 Usage journeys after the repair result

Run record: `ci-repair-e2e-shard-4-round2-usage-after-repair.log.run.json`,
exit 0. `OK (tests run: 4)`:
`configuration/system-settings-usage-graphbuild.spec.ts`,
`configuration/system-settings-usage-tools.spec.ts`, and
`configuration/system-settings-usage.spec.ts`.

### Round 2 end

Cause confirmed by the held-listing reproduction that failed before the
fix and passed after it. Repair: revealed machine overview reads ask
afresh in `dashboard/src/machineOverviewSchedule.ts`. Temporary diagnostic
edits reverted. HEAD `ff044429`. Uncommitted repair and this record.
Clock at this update: round 2, about 10.4 of 15 minutes, cumulative about
25.6. Final CI on a published repair revision remains the coordinator's
gate.
