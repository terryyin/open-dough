# Remove redundant agent launch journeys in Sessions

**Identity:** SEED-478#remove-redundant-session-launch-journeys

**Source:** [Remove redundant agent launch journeys in Sessions](../../seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#remove-redundant-session-launch-journeys)

## Goal and scope

Developers waiting on the E2E Test group's sessions shards get the same
agent-launch coverage with fewer redundant arrangements and repeated checks.
The original estimate is 26–42 CI case seconds; keep only evidenced savings.
Each removed rule has a discriminating survivor, each otherwise unique
observation moves into a surviving proof, and each journey retains real
page-to-server wiring for its responsibility. No product changes, new support
wrappers, timeout increases, or shard changes. Keep the existing individual
60 s Done-question timeout. The lower-confidence attention-family merge and
four distinct deletion destinations, the other SEED-478 families, and shared
wait optimization are excluded.

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
throughout. Local gate: run long macOS checks from a fully awake machine on
AC power under `caffeinate -s -i` (AGENTS.md); check power with `pmset -g batt`
and workload with `uptime` before launch. Run focused proof, not every group
locally: changes affect these test families and their selectors only; CI
still runs the complete groups after publication.

## Architecture and PFE

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  keep existing `launchedStory`/report, `composeSession`, `openQueuedStoryCards`,
  `storyCardSessionListing` and `mountSessionCards` arrangements; use the
  existing card/terminal/sidebar page objects. A lower-layer addition uses
  the existing typed rule and mounted-page boundaries, not a duplicate
  production rule or new support wrapper. Remove unused helpers only after
  checking all callers.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  retained journeys keep their action/observation ordering; no new sleeps,
  fixed waits or widened deadlines.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md):
  the pure Done question, native deletion/Done boundary, project placement and
  native state matrix already have lower-layer owners. Preserve wired card
  and terminal interactions in Playwright, exercise typed UI variants in
  Vitest Browser Mode. No mock of the behavior under test.

## Evidence and decisive premises

The candidate seconds come from CI run 48241987106 attempt 1, cited by the
shared seed (read at `c05622808`); not measured savings. Planning inspected
current sources at `77047b2c8`: only the attention and Cursor family E2E
files changed under sessions since the discovery, not the primary six
candidate specs. The Done-problem write now belongs to
`finishNativeDone.ts`, not the seed's originally nominated `doneMarks.ts`.
The allegedly repeated unavailable-Done explanation and the completed-card
state-known response have no exact lower-layer UI observation yet; the
receiving slices retain them explicitly rather than assuming equivalence.

Current-checkout observations, 2026-12-10, local macOS on AC, Node v24.21.0,
16 logical cores/48 GiB, load 6.62 before setup, two Playwright workers.
`npm ci --offline --no-audit --no-fund` installed checkout-local dependencies.
All scratch faults reverted. In the following table BT and FT mean
`dashboard/backend-tests` and `dashboard/frontend-tests`; all named E2E
specs are under `e2e/sessions/` unless qualified.

| Premise | Consuming operation and observed result |
| --- | --- |
| Existing real journeys can be replayed from this checkout (including the candidate and survivor arrangements). | `caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --reporter=line --workers=2 sessions/agent-launch-done-question-follows.spec.ts sessions/agent-launch-done-question.spec.ts sessions/agent-launch-story-card-sessions.spec.ts sessions/agent-launch-story-card-done.spec.ts sessions/agent-launch-recent-delete.spec.ts sessions/agent-launch-recent-delete-unavailable.spec.ts sessions/agent-launch-recent-sessions.spec.ts sessions/agent-launch-attention-taken.spec.ts sessions/agent-launch-story-card-session-states.spec.ts sessions/sessions-sidebar-reading.spec.ts sessions/agent-completion-execution.spec.ts sessions/agent-launch-codex-observation.spec.ts`: 17 passed in 52.5 s. Includes both source and receiving cases' whole current journeys; merged arrangements still require their own proof, not assumed green. |
| Rule and server survivors discriminate the relevant variants. | `npm run --silent test:dashboard:backend -- backend-tests/sessions/done-question-rule.spec.ts backend-tests/sessions/agent-launch-delete.spec.ts backend-tests/sessions/agent-launch-done-stop.spec.ts backend-tests/sessions/session-reading-rule.spec.ts`: 26 passed. With three separate scratch faults in their respective rules (slice 1/3/5 below), the first three specs failed six assertions: completed idle wording at 84, state-known answer at 154 for both working and marked-Done unavailable, and missing persisted Done cause at 104/155. No source edits retained. |
| Mounted Delete variant offers the unavailable action and its clicked outcome removes the entry everywhere. | `npm run --silent test:dashboard:frontend -- frontend-tests/sessions/agent-launch-story-card-delete.spec.ts frontend-tests/sessions/agent-launch-story-card-delete-problems.spec.ts`: 7 passed; suppressing only unavailable's Delete in `sessionRecordActions.tsx` made `agent-launch-story-card-delete.spec.ts:93` fail at the missing control (108), the other two cases passed. The known-result test at 62 covers Working, not the completed-card Done race. |
| Completed-report question goes away in both native page scopes; held first-read wording is consumed. | `npm run --silent test:e2e -- --reporter=line --workers=2 sessions/agent-launch-done-question-follows.spec.ts sessions/agent-launch-attention-taken.spec.ts sessions/sessions-sidebar-reading.spec.ts` with the completed-outcome return removed from `unfinishedIntention`, and `SessionList` rendering its empty text before the first read: both follows cases failed at 105, both sidebar-reading cases failed at 59/124. Control: the 17-case green run above. The reading cases' held response subsequently timed out teardown under the intentional assertion failure, not under control. |
| Project isolation has a discriminating placement owner, not just a project switch. | The same E2E fault run also replaced `projectSessionsOf`'s project filter with all records: attention-taken stayed green. `npm run --silent test:dashboard:frontend -- frontend-tests/sessions/board-done-session-placement.spec.ts`: six green, then the isolated project-filter fault made cases 108 and 142 fail at 110/145 (wrong project's sessions); four green. The source and retained E2E project switches exercise wiring; the identical-identity FT variant owns discrimination. |
| The retained first-pass Codex matrix and execution-completion reload detect their removed-rule faults. | `npm run --silent test:dashboard:backend -- backend-tests/sessions/agent-launch-codex-observation-status.spec.ts`: two green, then one failed at 78 when unrecognized active flags read Working. With that fault and `currentTerminalOf` skipping completed reports, `npm run --silent test:e2e -- --reporter=line --workers=2 sessions/agent-completion-execution.spec.ts sessions/agent-launch-codex-observation.spec.ts`: both failed (first full matrix, new-flag missing its unrecognized wording; completion at 83, first post-report Open terminal absent). Both had passed in the 17-case control. All faults reverted. |
| The remaining conditional savings do not depend on an assumed green rewritten case or an untested survivor. | Every candidate below has an isolated proof gate before removing its original evidence. If a newly receiving test does not discriminate or a merge cannot preserve its whole journey at the existing timeout, keep the original candidate; this is part of the selected outcome, not an assumed successful removal. Independent slices continue with the same coverage. |

All test commands in the observations used AC/caffeinate; the initial
BT/FT controls set NO_COLOR=1 and unset FORCE_COLOR and
GIT_ALTERNATE_OBJECT_DIRECTORIES; later probes used the displayed E2E
environment normalization. Test setup is synthetic
Claude/Codex/Cursor plus isolated Git origin; no real native session changes.

## Method and savings

- Count selected Playwright cases before and after each slice (use the
  same filters with `--list --reporter=list`). Check selectors by stem and
  removed/changed titles across the repository, including runner and CI
  configuration. Preserve coverage of any selector and update stale comments
  linking a deleted spec to its actual survivor.
- Work per row/slice. For a removal, run the indicated fault and survivor
  (or reuse the matching retained observation while unchanged), check the
  intended assertion fails, revert the fault, and run the control. For a
  merge first prove the receiving scenario retains every unique observation
  under its original setup conditions, including the corresponding
  discriminating fault. For a repeated assertion, retain a first full pass
  that fails under its rule fault, and retain independently required reload
  observations. No accidental failure counts as discrimination. If the
  proof does not distinguish the lost promise, leave that candidate intact.
- Before changing tests apply [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md)
  and [page objects](../../../.agents/skills/dough-page-objects/SKILL.md) by
  entry selection in `.planning/open-dough.json` (E2E both; BT/FT MakeMe,
  FT no Playwright page-object rule). Reuse
  [dashboardPage.ts](../../../dashboard/test-support/dashboardPage.ts) and
  its existing page entries; no new inline locator vocabulary where an
  existing action owns it. Keep individual source files within 250 lines;
  check all changed paths.
- For every changed arrangement or wait run the focused proof three
  consecutive times from the restored product; otherwise one. Commands
  below run from workspace root with
  `caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES`
  before each npm command for long checks. The lint prefix is literal for
  any delegated proof. Record before/after counts, removed/retained
  observations, control and fault result, and the actual survivor/command.
- Smallest saving worth keeping: one real journey or repeated step removed
  with discriminating proof. Five candidate E2E cases could go; a partial
  result with smaller proved savings is preferable to losing coverage.
  Wrap-up compare published E2E case times with run 48241987106, not an
  unsupported total wall-time claim.

## Execution context

Story Branch Mode; identity SEED-478#remove-redundant-session-launch-journeys,
publisher dashboard-territory.local-open-dough, agent Kaoru-chan.
Owned workspace `/Users/terryyin/git/open-dough/.worktrees/remove-redundant-agent-launch-journeys-in-sessio`,
branch `codex/remove-redundant-agent-launch-journeys-in-sessio`, origin/main;
starting revision `b638a347a2e88b625a6ae047be8fb66b886b5bbc`, published Take
`7dc1b5911a3abbcab1a80d0597dc3009c3a9f9b5`. Checkout-local npm ci and
Playwright list succeeded. CI: GitHub Actions CI (`ci.yml`), terryyin/open-dough,
execution branch, Codex coordinator `kaoru-chan-seed-478-sessions`,
stream `/tmp/dough-ci-501/watch-wrSsYM`, pid 46856, cell g20:4, session 28427.
Prior stream stopped on the AC interruption, no unread events. Retain
per-slice local proof records in Git's `open-dough/evidence` directory.

**Accepted increment:** slice 1, `7142a78ed022b7895609b1c83ac30b13c833b0fe` on the execution branch.

**Accepted increment:** slice 2, `fa82003f37bdcddffb5ab9a8bcb6871bb79b78df` on the execution branch.

**Accepted increment:** slice 3, `ce95f062614dd32a3aee10b6c48b4a2be8424e7a` on the execution branch.

**Accepted increment:** slice 4, `878a2518cdc0cb78caa595bd996e717d9cbe3304` on the execution branch.

**Accepted increment:** slice 5, `c66761084ad875c1031f254f53ef619cfa427a22` on the execution branch.

**Accepted increment:** slice 6, `bcd0e8f5df7a010500ade1239430cd291eb9cd29` on the execution branch.

**Accepted increment:** slice 7, `1b409d36668eedb9667150529e6597dfc4d67a33` on the execution branch.
CI run 48582857834 for slice 6 was cancelled at 15:43:59 UTC after the
slice 7 run 48583957313 began at 15:43:39; all terminal jobs were success
or cancelled, consistent with ci.yml cancel-in-progress. No failing job
or repair obligation. Slice 3–5 branch runs completed successfully.

**Accepted increment:** slice 8, `329b1ac5cd2f2003c2c91eb38c6ffdc5c28d2058`
on the execution branch. CI run 48585066016 attempt 1 successful; the
earlier slice 7 owned CI failure remains owed until repair is accepted.

**CI repair:** run 48583957313 attempt 1, shard 1 job 149285278862,
outside a test: a detached actual Cursor runner survived worker exit.
[Diagnosis](diagnosis-ci-runner-leak.md): exact historical HOME/writer
not logged; real StartOrigin final cleanup omitted explicit runner stop,
and a controlled scheduling/recreation probe reproduced the orphan.
Fixture-only owner fix validates current address and exact actual HOME
before signaling; foreign/stand-in and intermediate dashboard restart
untouched, no leak-guard relaxation. Forced ownership regression red
before/green after; separate peer-home guard fault failed as expected
and restored. 13 BT, 15 E2E replay incl implicated launch family and
completion, all 13 monitored runner PIDs departed; final 5 BT green.
Independent refactor found no candidate, no edits, accepted proof
unchanged. Evidence `ci-runner-leak-repair-report.md` and
`ci-runner-leak-repair-{backend,e2e,peer-fault,final}.log.run.json`.
Hosted CI remains required; if leak recurs inspect actual run-owned HOME
and starter, not merely rerun.

**Measured implementation candidate:** retained CI summaries successful
runs 48241987106/1 (baseline 7e6b45ace) and 48585066016/1 (329b1ac5c);
unchanged CI selection. The eight affected specs' 12 cases totalled
110.058 case seconds; after removal/trims six surviving specs' 7 cases
totalled 70.308 case seconds (39.750 less in this comparison). This is
case time, not elapsed CI or stable average; timing spread remains a
limit. Recheck final published candidate/accepted integration if available.

## Ordered slices

### 1. A read unfinished report retains its question and read state

Type: Structure
Status: done

Move (f) from `agent-launch-done-question.spec.ts` case 2 into case 1
instead of (g), not in addition: story B reports unfinished and becomes
`done-live`, then its unread report is read, Keep open leaves it read and
the persisted receipt still matches. Keep (b), (h), (e), (d), and the
60 s individual timeout. Add the no-report unavailable row to
BT `done-question-rule.spec.ts`: MakeMe unavailable SessionState, absent
completion, exact unavailable question. Its entered product rule is
`unfinishedIntention` with the typed session reading and optional report,
no service collaborator. Preserve (c)/(a) using the card follows case
(97–107, 129–137), while terminal follows also remains. Fault already
observed: remove the completed return in `sessionShown.ts`; BT and both
E2E cases fail. For the new row, scratch wrong unavailable wording in the
rule and confirm it distinguishes the no-report row. One case / ~8 s.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/sessions/done-question-rule.spec.ts && npm run --silent test:e2e -- sessions/agent-launch-done-question`

**Accepted local proof:** four selected E2E cases became three. The new
unavailable/no-report typed row alone failed under incorrect fallback wording
(1/8 BT failed); the transferred f question failed on the candidate with
incorrect unfinished wording at the intended question assertion. Both
faults reverted. Existing completed-report fault evidence remains valid.
After AC returned, candidate with source case still present passed 8 BT/4
E2E, then three consecutive restored final controls passed 8 BT/3 E2E
(13.6, 14.4, 18.1 s E2E wall), with authored lint/typechecks and AC before
and after. The b/h/e/d observations and 60 s individual timeout remained,
f checks exact question plus persisted read receipt, g is now pure BT, c/a
remain in both follows journeys. No test selector changed; no product or
support changes. Evidence: `s1-report.md`, `s1-list-before.log`,
`s1-list-after.log`, `s1-final-ac-{1,2,3}.log.run.json`. Refactor pass
not required: confined to subject specs, existing typed rule and page
objects, no new duplicate owner or dead support, both files under 250
lines. One case removed; timing estimate not yet measured in CI.

### 2. Card and terminal Done questions follow live readings in one journey

Type: Structure
Status: done

Combine the two cases of `agent-launch-done-question-follows.spec.ts`
using two distinct launched stories under one origin/page. Reuse
`launchedStory` with `queuedIdentity` and `otherQueuedIdentity`; publish
both, read both completed reports, and use each story's own entry/shortId.
Apply the existing `questionFollowsReadings` once for the card of A and
once for B's terminal. Keep both Waiting and Ready transitions, the
still-attached terminal, no stop before confirmation, correct native stop
and each own Done entry, and terminal closure. Check no duplicate record
or reattachment; no new support wrapper. Fault: same completed-return
fault as slice 1 in the merged candidate before retiring the second case,
verify both phases can discriminate (separately target the appropriate
phase if the first fails first). If the merged journey needs a longer
timeout, leave two cases. Estimated ~4.5 s, one case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- sessions/agent-launch-done-question-follows.spec.ts sessions/agent-launch-done-question.spec.ts`

**Accepted local proof:** merged card A/terminal B, separate native IDs and
entries, both reports read, Working/Needs input/Ready question transitions,
no stop before confirmation, exact stops and Done entries, terminal stays
attached then closes with no reattachment, two original marked-Done records.
Pre-retirement 3/3 E2E green. Completed-return fault failed at the absent
question assertion independently in card A and terminal B (B-only gated
fault after A succeeds); both reverted. Same list 3→2, three final
AC-powered controls with authored lint/typechecks and 2/2 E2E each (17.2,
14.0, 10.1 s wall). Existing default timeout, no selector/title consumers.
Evidence `s2-report.md`, `s2-{card,terminal}-fault.log.run.json`,
`s2-final-ac-{1,2,3}.log.run.json`. Refactor pass not required: subject
spec only, existing page objects and rule, unused helper removed, no new
wrapper or duplicate owner, under 250 formatted lines. One case removed.

### 3. Unavailable deletion uses the same rule and keeps a known Done record

Type: Structure
Status: done

Remove `agent-launch-recent-delete-unavailable.spec.ts` only after the
specific state-known race has an owner. BT `agent-launch-delete.spec.ts`
111–163 checks a forgotten record deleted, and working or marked-Done
unavailable retained; FT `agent-launch-story-card-delete.spec.ts` 93–112
checks unavailable action, Keep focus, card/Recently done/sidebar removal,
no success speech. E2E `agent-launch-recent-delete.spec.ts` 181–208 keeps
real response, store and focus wiring (all four deletion destinations stay).
The original completed story race is more specific than the Working
state-known FT case. Add a mounted control variant in
FT `agent-launch-story-card-delete-problems.spec.ts` using
`mountSessionCards`, `boardWork([], { done: catalog.done })` and
`makeMe.aDoneCatalog` with a recent completed story (existing examples in
`recently-done-story-card-sessions-mount.spec.ts`). Let the typed
`MachineReadSource.deleteRecord` return the same session joined with
unavailable state and a Done timestamp after the user confirms; start
from the unmarked unavailable session on the completed card, not a
pre-marked outcome. Observe the card's entry still present, Done reading,
no Delete, sidebar removed, and same session record identity. Use actual
record-replacement and card rendering, not a substitute for them. Check
the response is for the asked session.

Faults: BT skip the `!recordDeletable(joined)` branch in
`launchRecordDeletion.ts` (observed 154 failures); FT suppress unavailable
Delete in `sessionRecordActions.tsx` (observed 108 failure). For the new
race variant, skip `replaceRecord(answer.record)` for state-known in
`launchRecordActions.ts` and check it fails. Green controls, then drop the
redundant E2E file. If the race cannot be shown on the actual done card,
keep the source. ~7.2 s / one case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/sessions/agent-launch-delete.spec.ts && npm run --silent test:dashboard:frontend -- frontend-tests/sessions/agent-launch-story-card-delete.spec.ts frontend-tests/sessions/agent-launch-story-card-delete-problems.spec.ts && npm run --silent test:e2e -- sessions/agent-launch-recent-delete.spec.ts`

**Accepted local proof:** mounted real completed card starts with the
unmarked unavailable refinement session, confirms its deletion, receives
the typed state-known answer with Done timestamp for the asked original
session; exact same key and one retained entry, Done reading, no actions,
sidebar removed. Existing board paging exposes the actual card while
sidebar is open (initial off-viewport mount corrected, no timeout change).
Omitting `replaceRecord(answer.record)` failed both this case and the
Working state-known case at their expected state readings; restored exact
product bytes. Preparation BT and FT fault evidence still matches unchanged
survivors. Full pre-retirement green: 6 BT/8 FT/1 E2E; list 2→1 after
retirement, comment points to FT owners, all four real deletion paths
unchanged. Three consecutive AC controls passed authored lint/typechecks,
6 BT/8 FT/1 E2E each (13.1, 10.8, 11.5 s E2E wall). Evidence
`s3-report.md`, `s3-state-known-fault-full.log.run.json`,
`s3-final-ac-{1,2,3}.log.run.json`. Refactor pass not required: only
subject specs, one stale comment in named survivor, reuse typed rule and
mounted UI/page boundary, no wrapper or duplicate owner; sizes within 250.
One case removed.

### 4. One card listing journey follows Preparing into Taken

Type: Structure
Status: done

In `agent-launch-story-card-sessions.spec.ts` share case 1's existing
`beforeEach` arrangement with case 2: after Preparing and reload,
advance to Taken, retain case 2's exact membership, session count, Start
absence, text colour, no launches, and reload checks (128–144), using
the same `opened`, `listed` and `expectListed`. Case 3 stays separate.
The fixture already supplies successive published Git revisions and
`opened.show` reads each. Before removing the standalone case, prove the
merged candidate and fault its Taken membership (show a different
revision in that phase, or disable the corresponding new-column
membership in the product) to confirm the merged case actually reaches
and checks Taken; retain the original if it does not fit default timeout.
One case / ~6 s.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- sessions/agent-launch-story-card-sessions.spec.ts`

**Accepted local proof:** single original fixture and expected map through
queued, actual Preparing, reload, actual Taken, reload. Both phases keep
exact membership, entries/IDs/counts/uniqueness, Start absence and card
text colour, no launches; third case unchanged. Pre-retirement 3/3 E2E
green; replaying Preparing in the merged Take phase failed at the intended
Taken membership assertion (expected Story B, got []); restored original
bytes, list 3→2. Three consecutive AC controls passed authored lint and
2/2 E2E (7.3, 9.1, 14.4 s wall); default timeout unchanged. No stale
selector, no new support. Evidence `s4-report.md`,
`s4-taken-membership-fault.log.run.json`, `s4-final-ac-{1,2,3}.log.run.json`.
Refactor pass not required: subject spec only, existing fixture/page
objects, no new rule or duplicate owner, formatted 243 lines. Slice 5
must honor headroom by retaining distinct checks and removing only
duplication, or keep the standalone case as planned. One case removed.

### 5. Unavailable Done keeps its explanation in the existing card history journey

Type: Structure
Status: done

Use `agent-launch-story-card-sessions.spec.ts` case 3's existing
uncompleted Backlog card/history phase (not the just-completed card).
Change its `takenStory` refinement session from idle rename setup to
unavailable (forgotten native listing, then read). Keep every existing
membership, unique key, disclosure count and reload check. Move the
otherwise unique checks from `agent-launch-story-card-done.spec.ts`:
Done state with exact rename failure, retry Mark as done enabled, no
Open terminal, no attach/stop to the unavailable target, Start offered,
same retained key and no extra Recently done entry. Compare native call
deltas around this phase rather than requiring empty arrays after the
earlier terminal phase. The ordinary Done from a live card remains
proved in `launches/agent-launch-story-card-open-session.spec.ts` 93–103
and slice 1. BT `agent-launch-done-stop.spec.ts` 97–119 proves the stored
cause, and `session-reading-rule.spec.ts` 62 proves unavailable terminal
access/reading. Fault: omit `doneProblem` from `finishNativeDone.ts`'s
final `setRecordDoneAt` options; BT failed at 104 under this fault; the
new receiving E2E observation must also fail at the cause. Restore fault
and verify history/real wiring, then remove the standalone file. If the
whole combined case cannot fit at default timeout or preserve assertions,
retain the standalone case. Keep the receiving spec under 250 lines by
removing duplicated assertions, not losing unique checks or adding a
wrapper. `expectEntries` and `standaloneSessionName` have other users and
must stay. ~4.9 s / one case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/sessions/agent-launch-done-stop.spec.ts backend-tests/sessions/session-reading-rule.spec.ts && npm run --silent test:e2e -- sessions/agent-launch-story-card-sessions.spec.ts launches/agent-launch-story-card-open-session.spec.ts`

**Accepted local proof:** same unfinished Backlog refinement marked Done
after a real read of its forgotten native state, separate from completed
card's actual terminal journey. Exact rename explanation, Done state, retry
enabled, no Open terminal, Start, zero additional attach/stop calls, same
retained key/count/disclosure, unique board placement, exactly the earlier
Story C Recently done card and entry after reload. Kept distinct earlier
Preparing/Taken and terminal observations, compacted immediate duplicate
assertions only. Pre-retirement 13 BT/4 E2E green, removing final
`doneProblem` options failed receiver at expected cause, restored product
and full pre-retirement proof green. List 4→3 including live-card survivor.
Three final AC controls passed lint/typechecks, 13 BT/3 E2E each (27.6,
20.8, 34.8 s E2E wall; 1,2,2 workers due to host load). No timeout change.
Evidence `s5-report.md`, `s5-cause-fault.log.run.json`,
`s5-final-ac-{1,2,3}.log.run.json`. Refactor pass not required: subject
spec and stale comment in survivor, existing page objects, no new wrapper
or duplicate owner, receiving formatted 249 lines. One case removed.

### 6. Retained launch listing keeps project and first-read proof elsewhere

Type: Structure
Status: done

Trim `agent-launch-recent-sessions.spec.ts`'s two tails (162–192, 194–204)
only with the named survivors. Preserve the initial retained/open card
arrangement, own workflow labels, separate session identity, Open terminal,
column membership and no extra Recently done cards. Project wiring survives
`agent-launch-attention-taken.spec.ts` 108–124 and
`agent-launch-story-card-session-states.spec.ts` 158–175. FT
`board-done-session-placement.spec.ts` 108 and 142 own the actual
same-identity cross-project separation; the nominated attention E2E
alone stayed green under filter removal, so never count it as that
discriminating proof. First-read wiring survives
`sessions-sidebar-reading.spec.ts` 58–61 and 123–134; the incorrect
early empty text from `SessionList` failed both. Keep its full
held-response/answer path. If the project/reading survivor leaves an
independent retained-session assertion unproved, retain that step. Remove
only now-unused imports/fixture project setup. ~3.5 s.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- frontend-tests/sessions/board-done-session-placement.spec.ts && npm run --silent test:e2e -- sessions/agent-launch-recent-sessions.spec.ts sessions/agent-launch-attention-taken.spec.ts sessions/agent-launch-story-card-session-states.spec.ts sessions/sessions-sidebar-reading.spec.ts`

**Accepted local proof:** both redundant tails removed; initial
retained/open card arrangement, exact refinement ID, distinct composed
IDs/entry names, Open terminal, column membership and no extra Recently
done/launch unchanged. Slice 5 owns exact retained history reload. Real
project-switch and read continuity survive the attention/states cases;
same-identity placement FT discriminates project filter, both full
sidebar first-read/answer cases discriminate early empty wording. Named
survivors and their product paths byte-identical to preparation source.
No new fault run needed. Same selection 5→5 E2E; reduced unused second
project fixture so three AC controls passed lint, 6 FT/5 E2E (33.3,
22.1, 40.7 s E2E wall). One invalid workers argument refused before
tests; corrected command. Evidence `s6-report.md`,
`s6-final-ac-{1,2-corrected,3}.log.run.json`. Refactor pass not required:
subject spec only, no new support or duplicate owner, 160 lines.
Repeated steps removed; same case count.

### 7. Codex's native matrix is checked in full once, with reload proof

Type: Structure
Status: done

In `agent-launch-codex-observation.spec.ts` (245 lines), keep the first
full `check()`, after reload use the same check for a representative
loaded/attention, retained, unrecognized, and unavailable state, plus
Done history and total/attention counts; keep the record-file equality,
retained state response, daemon single start and passive native calls,
and both later live transitions. Do not make the observations come from
setup or drop the reload boundary. The native variants are also consumed
by BT `agent-launch-codex-observation-status.spec.ts` (read variants,
retained review, refused endpoint), with UI wording in the first full
matrix. For example scratch treating unrecognized native flags as Working
in `dashboard/server/hosts/codex/sessions.ts` must fail both the native
variant and full retained E2E check; observed both failures in preparation; reuse that evidence while the
first full check and native variant remain unchanged. If a per-state post-reload check has an independent
persistence obligation not owned by the common re-read and those
representatives, keep it. ~1.5–2 s; same case count.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/sessions/agent-launch-codex-observation-status.spec.ts && npm run --silent test:e2e -- sessions/agent-launch-codex-observation.spec.ts`

**Accepted local proof:** first full 14-row matrix unchanged; after real
reload same check for approval/retained/new-flag plus direct
unreadable-blank and missing/unavailable, Done history and total/attention
counts. Record bytes, retained native response, single daemon/passive
protocol and both later live transitions unchanged. Shared reread and
placement have no state-specific persistence behavior. Preparation
unrecognized-flag fault remains applicable to unchanged first full matrix
and two BT cases; same rule and fixture sources. Same selection 1→1,
11 repeated row checks removed. AC restored control passed authored
lint/typechecks, 2 BT/1 E2E (9.1 s E2E wall, one worker due to high load);
no arrangement/wait change. Evidence `s7-report.md`,
`s7-final-ac.log.run.json`. Refactor pass not required: subject spec,
existing same check reused, no duplicate responsibility, formatted 247
lines; no selector change.

### 8. Execution completion proves continued terminal access through one reload

Type: Structure
Status: done

`agent-completion-execution.spec.ts`: remove the second identical
`reloadUntilRead(page)` and `expectCurrentTakenTerminalOffered(entries)`
(92–93), not the first after submitting completion. Keep the receipt and
absence of doneAt/unread report, no native calls, explicit developer Done,
terminal controls absent and retained Done entry. The kept first reload is
the surviving observer; fault `currentTerminalOf` in `sessionAccess.ts` to
skip sessions with completed reports (observed failure at the first
post-report assertion, 83; reuse while unchanged). No other behavior between the two reloads changes
what is under test. ~1 s.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- sessions/agent-completion-execution.spec.ts`

**Accepted local proof:** removed only second identical reload/current
terminal assertion. First real post-report reload/access unchanged,
matching preparation `currentTerminalOf` completed-report fault that
failed there. Receipt, no doneAt/unread report, no native calls, explicit
Done, absent terminal controls and original retained Done entry all
unchanged. List 1→1; removed a wait, so three AC controls passed authored
lint/typechecks and 1 E2E each (6.1, 13.0, 9.3 s wall). Evidence
`s8-report.md`, `s8-final-ac-{1,2,3}.log.run.json`. Refactor pass not
required: two-line subject spec deletion, no changed support or selector,
103 lines. One repeated step removed.

## Planning review

Slice-plan refinement not needed: eight bounded, separate proof loops, no
new production responsibility; slices 1–2 and 4–5 share their receiving
test family sequentially to preserve proven transitions, but each can
leave the original journey intact independently. No known remaining
blocking concern: observed rule/route baselines and faults are recorded
above; unresolved candidate discrimination or merged timings are guarded
by the explicit keep-original decisions, not assumed. The small optional
trims cannot extend the plan beyond its scope or compromise the unique
coverage.

## Execution complete

Product advice: no change. The eight delivered structure slices realize
the selected goal without a production change: five cases retired and
remaining duplicate steps trimmed, each with its named surviving proof.
The actual published slice-8 comparison was 12→7 cases and 110.058→70.308
case seconds on the specified matched selection, not a claim of overall
CI wall-time gain. The CI repair c777bce7127e2729a66a0a19fea069b657c6be9d
adds only owner-fixture cleanup and two fault-proven backend guards;
it leaves the reviewed session promises and assertions intact. No
unaddressed product/refactor finding or additional correction is supported.
The result is aligned with ADR 0002 (fast feedback, directly testable
domain seams) and ADR 0010 (evidenced gain, quality tradeoff bounded).
All shared North Star topics remain useful to other stories; no reordering
or retirement advised. Existing queued SEED-478 families retain their
scope and priority. Process review selected and deferred to wrap-up after
the configured Intent Coverage check. Hosted CI for the repaired revision
remains pending at review return.

### Wrap-up measurement

Repaired product candidate `c777bce7127e2729a66a0a19fea069b657c6be9d`
passed CI run 48589911172 attempt 1. The same affected selection totals
7 cases / 71.628 summed case seconds, versus the 12 / 110.058 baseline
from 48241987106/1 (38.430 seconds less). The preceding complete test
candidate measured 70.308 seconds. Neither is elapsed CI time or a
controlled estimate of average cost; both observed case-time sums are
consistent with the planned saving. No shard configuration change.
The records-only execution-complete SHA 6023d331 inherited the successful
repair run under CI paths-ignore; observer stopped confirmed, 0 unread.

Intent Coverage checked at `6023d331a1a03c9d3f91415f2e9a6587cdf43e53`: Caught (project placement FT exact key fault), no follow-up. Full report and disposition will be retained in the Done record.

Deferred process review complete: Intent Coverage Caught with no follow-up; one local preflight enforcement defect recorded in DearDough DD-702 (one invalid battery-powered run, corrected after AC restoration). The 1000-line log retained all finding evidence, removing only ten recoverable structural blanks. No product or backlog recommendation.
