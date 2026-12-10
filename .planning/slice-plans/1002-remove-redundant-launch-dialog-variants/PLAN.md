# Remove redundant launch dialog variants

**Identity:** SEED-478#remove-redundant-launch-dialog-variants

**Source:** [Remove redundant launch dialog variants](../../seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#remove-redundant-launch-dialog-variants)

## Goal and scope

Reduce the launches shards' redundant real arrangements without losing
launch-dialog protection. The seven candidates cost ~34 CI case seconds
in the discovery run; accept only proved reductions. A case may remain
when an equivalent survivor cannot discriminate or a consolidated journey
would lose an independent observation or exceed its existing timeout.
Retain real page/server/native-substitute integration, move rule variants
to their existing lower-layer owners, preserve product behavior and repair
the observed blank-start test timing defect. No production change or
new test-support wrapper. Exclude the zero-turn Codex lifecycle, partial
and total disappearance of retained options, phone touch, base-CI unread
variants, backend runner placement, shared waits, other SEED-478 families,
and shard changes (reasons in the seed).

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
throughout; base failures are not exemptions. Local gate (AGENTS.md): long
macOS checks on a fully awake machine on AC under `caffeinate -s -i`;
check `pmset -g batt`, `uptime`, memory and competing test workload before
launch. The preparation's 16-core host saw load 12–22; start focused
checks sequentially with one worker if needed and defer resource-heavy
work until there is headroom. Do not extend test/suite timeouts or lose
proof to fit the host. Only focused groups locally: this is a test-only
change with no distributed fixture change intended; full CI after delivery.

## Architecture and PFE

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  existing `LaunchDialog` / `StartSession`, `startAndSettle`,
  `startedSession`, installed start-origin arrangements, fake native
  boundaries, and the receiving terminal/attachment journeys own the
  indicated responsibilities. Reuse `mountCatalogDialog`, typed
  `LaunchChoices` / `requestedSettings`, existing native calls and
  retained records rather than another wrapper or mock of the result.
  Search all consumers before removing imports or unused test support.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  await launch settlement and actual page reads, not a new sleep, poll
  frequency or widened test deadline. Keep intermediate evidence when
  the launch is refused or needs confirmation.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md):
  execution/review policy, native result classification, catalog and
  setting variants and developer-part formatting have typed backend or
  mounted UI owners. E2E retains the actual page-to-server/native and
  Git wiring, not the exhaustive matrix. A new variant uses Vitest at
  the existing typed or mounted boundary, not another E2E setup.

## Evidence and decisive premises

Discovery: seed's run 48241987106 and source reading at `c05622808`
are estimated cost, not measured savings. Preparation observed the
following in this owned checkout at `b638a347a2e88b625a6ae047be8fb66b886b5bbc`
on 2026-12-10, AC, local macOS, Node 24, 16 logical cores, 48 GiB,
`npm ci --offline --no-audit --no-fund`. All commands used
`caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES`
before the npm command, two E2E workers initially, then one worker;
BT = `dashboard/backend-tests`, FT = `dashboard/frontend-tests`.
All scratch faults reverted; no real native session or shared origin
was modified.

| Premise / consuming operation | Observed result (literal runner after prefix above) |
| --- | --- |
| Real launch and survivor journeys can be replayed with installed skills, synthetic native calls, and isolated Git history. | `npm run --silent test:e2e -- --reporter=line --workers=2 launches/agent-launch-execution-checkout-warning.spec.ts launches/agent-launch-start-session-existing-changes.spec.ts launches/agent-launch-session-choices.spec.ts launches/agent-launch-ad-hoc-attachments-codex.spec.ts launches/agent-launch-ad-hoc-attachments-continuation.spec.ts launches/agent-launch-ad-hoc-problems.spec.ts launches/agent-launch-codex-stale-effort.spec.ts launches/agent-launch-codex-model.spec.ts launches/agent-launch-codex-effort.spec.ts launches/agent-launch-ad-hoc-codex.spec.ts launches/agent-launch-options-kept.spec.ts launches/agent-launch-ad-hoc.spec.ts`: 23 passed, 1 failed in 2.0 min. All named candidates except Claude blank reached and checked their normal outcomes. Blank timed out at line 115 while the page showed "Admitting a story"; see below. |
| Lower-layer contracts run through the real typed rules and native call/record boundaries. | `npm run --silent test:dashboard:backend -- --workers=1 backend-tests/sessions/agent-launch-session-options.spec.ts backend-tests/launches/developer-part.spec.ts backend-tests/launches/agent-launch-boundary.spec.ts backend-tests/launches/agent-launch-codex-effort-boundary.spec.ts backend-tests/launches/agent-launch-codex-model-boundary.spec.ts backend-tests/launches/agent-launch-model-boundary.spec.ts backend-tests/sessions/agent-completion-input.spec.ts`: 43 passed. |
| Existing dirty-checkout fingerprint and installed refinement command owners run on actual isolated Git repositories. | `npm run --silent test:dashboard:backend -- --workers=1 backend-tests/launches/ad-hoc-existing-changes-start.spec.ts`: 5 passed, including expected current fingerprint and correct confirmation. `node --test Distribution/tests/skills/dough-execute-plan/default-checkout-session.test.mjs`: 3 passed, including dirty default-checkout refinement with nothing published. The specific Dashboard refinement fingerprint variant is not asserted by the ad hoc test; slice 2 requires its own proof. |
| Review flags, attachment composition, refusal classification, stale-effort admission, and model/effort native parameters discriminate. | `npm run --silent test:dashboard:backend -- --workers=1 backend-tests/sessions/agent-launch-session-options.spec.ts backend-tests/launches/developer-part.spec.ts backend-tests/launches/agent-launch-boundary.spec.ts backend-tests/launches/agent-launch-codex-effort-boundary.spec.ts backend-tests/launches/agent-launch-codex-model-boundary.spec.ts` with independent scratch faults named in slices 2–7 below (flag, list heading, trust classification, stale effort, explicit and implicit model mapping): 14 intended failures / 19 passed. In particular policy default-checkout refinement review failed at 180; developer part at 16; native refusal at 183; stale effort at 165 (resolved rather than refused); explicit model and effort-only at 110 (wrong thread params) and unset-configured-model at 194. Control above. |
| Catalog and dialog rendering/selection run in the mounted browser with typed answers. | `npm run --silent test:dashboard:frontend -- --workers=1 frontend-tests/launches/ad-hoc-start-session-answer.spec.ts frontend-tests/launches/launch-host-catalog.spec.ts frontend-tests/launches/launch-model-effort.spec.ts frontend-tests/launches/launch-native-effort.spec.ts frontend-tests/launches/story-card-launch-dialogs.spec.ts`: 20 passed. Scratch changed refused explanation text in `LaunchProblemAnswer.tsx`, Retry label in `LaunchHostModel.tsx`, and omitted selected Codex model in `LaunchDialog.tsx`; `npm run --silent test:dashboard:frontend -- --workers=1 frontend-tests/launches/ad-hoc-start-session-answer.spec.ts frontend-tests/launches/launch-host-catalog.spec.ts frontend-tests/launches/launch-model-effort.spec.ts`: 3 failed at missing refused text, Retry button and submitted choices; 10 passed. |
| Blank native instruction is independently discriminated, and there is a real terminal receiver. | `npm run --silent test:dashboard:backend -- --workers=1 backend-tests/sessions/agent-completion-input.spec.ts backend-tests/launches/agent-launch-model-boundary.spec.ts` with `unattachedInput.ts` returning "unexpected instruction" for the blank case: 3 failed / 7 passed, including native call absence (100 and 150 respectively) and shared blank input (67); normal control above. `npm run --silent test:e2e -- --reporter=line --workers=1 launches/agent-launch-ad-hoc.spec.ts terminals/agent-launch-ad-hoc-terminal.spec.ts --grep 'starting with an empty field|starting with nothing typed'`: terminal receiver passed, source failed again at 115; its snapshot now showed the newly admitted card/session and terminal, confirming the read was later than the 5 s assertion. |
| New receiving assertions and rewritten journeys must work at the existing timeout; not assumed in preparation. | Each slice must establish its receiving proof before removal. If not, retain the original candidate (repair its existing failure when applicable). This is a conditional reduction, not an assumption that all rewrites are already green. |

The bounded wait diagnosis was verified on the same checkout with a
scratch test-only edit: replace the direct 5 s count with
`startedSession(page)` from `dashboard/test-support/startSessionPage.ts`
(the existing quiet-settlement and launch-wait owner).
`npm run --silent test:e2e -- --reporter=line --workers=1 launches/agent-launch-ad-hoc.spec.ts --grep 'starting with an empty field'`:
1 passed in 20.9 s with all subsequent native, record, reporting and
title assertions unchanged. Scratch edit reverted. Slice 1 must deliver
the corrected synchronization or transfer the proof into the already
passing terminal journey; a fresh green run alone would not cure the
known premature assertion.

The following are *not* premises of removals: partial vs total retained-option
refusal cannot use Cancel to carry selection (`StartLaunch.tsx` onClose clears
kept unless refused); the blank Codex case's restart and Done/reopen checks
actually consume zero-turn state; narrow touch tests exercise different
input/acceptance; rate-limit vs empty Actions answers carry different
explanations and recovery. Those remain as-is. Stale effort's default
retry with unavailable catalog and the ad hoc selected model/effort's
specific submission do not have exact complete surviving E2E assertions
yet; establish proof as directed below, or keep the case.

## Proof and cost method

- Each slice owns a distinct removed real arrangement and the associated
  lower-layer or receiving real journey; the shared design is one
  discriminating owner per rule plus real wiring. No new production
  responsibility or parallel model. For each, record before/after
  E2E counts with the same runner filters and `--list --reporter=list`;
  costs are source-run CI case seconds, not a timing promise. Retain
  only measured/observed proof; state any kept candidate and why.
- Search the whole repository by changed file stems, titles, selectors
  and references (including CI, shell evaluation and runner configuration).
  If a file is retired, update its comment links to the actual survivor;
  run any selector that changes and verify it still selects. The launch
  command evaluation has an archived fixture using the ad hoc spec name;
  the live spec and remaining titles stay; do not modify archived evidence.
- Before removing a case, require the named survivor's discriminating
  failure under the nominated scratch fault, revert and run the control.
  Reuse the matching preparation evidence above only while its proof
  boundary is unchanged. For a transfer, run receiving and source
  journeys with the unique observations still present; fault the
  new assertion's actual boundary, restore and verify green. A timeout
  far from the intended assertion is not discrimination. If needed,
  add the smallest equivalent typed unit proof, never weaken the only
  observer. Fix unrelated failures under the failure policy.
- Before changing any test apply [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md)
  and [page objects](../../../.agents/skills/dough-page-objects/SKILL.md)
  selection with `test-entry-rules.mjs` for exact paths (E2E both; BT/FT
  MakeMe only). Existing page objects own common browser mechanics:
  use the launch dialog, project start and terminal object operations;
  test keeps input and expected answers explicit. Observe the native
  calls/store outside the page where those are the promise. No new
  wrappers; keep edited sources <=250 lines, including the receiving
  model and terminal files. Run independent post-change refactoring.
- Focused proof commands below compose authored lint and each selected
  runner; apply the local gate and one-worker selection as needed.

## Execution context

- Story Branch Mode, publisher `dashboard-territory.local-open-dough`,
  agent Mihiro-chan, workspace `/Users/terryyin/git/open-dough/.worktrees/remove-redundant-launch-dialog-variants`,
  branch `codex/remove-redundant-launch-dialog-variants`; origin/main is
  the integration target. Starting revision `769ed30dcaf903ec8c1a08a2aa71962488da5012`.
- Published claim and initial branch base `b12ff650d43ed76f5e47c34f7424bd231f670143`.
  Locked npm install and dashboard typecheck succeeded in this checkout.
- Slice 1 accepted on the story branch: `171817362c33c1a3de6d02aa64d066ee62e49a4d`.
- Slice 2 accepted on the story branch: `ed5b9968a4b8c126fae8585e4452cc127631acf1`.
- Slice 3 accepted on the story branch: `33b9ce6cfb5997cd75ec29a4f0ec964135a12c22`.
- Slice 4 accepted on the story branch: `d80aaafc99313760a5f1791279dfc28b5d55d4ce`.
- Slice 5 accepted on the story branch: `ed83a95f58e343dca14deface2016f8418f949f3`.
- Slice 6 accepted on the story branch: `7fdd91c465d9a3876ce7b0514f348ae438ddbfee`.
- Slice 7 accepted on the story branch: `163700668aa13af5fd7bd49a48fd1cc327b89bc0`.
- CI: GitHub Actions `terryyin/open-dough` / `ci.yml` (CI), push target
  `codex/remove-redundant-launch-dialog-variants`. Coordinator
  `mihiro-1002-9be09f74`, observer directory
  `/tmp/dough-ci-501/watch-K0FDbc`, PID 81071, session 51288, cell g48:18.
- Local gate: AC power verified, 16-core host with load ~15 and another
  story's E2E proof in progress. Use sequential one-worker focused proof
  under caffeinate, defer heavy suites to CI and reconsider workload
  before each expensive run.

## Ordered slices

### 1. Blank Claude input has one terminal-opening journey and reliable settlement
Type: Structure
Status: done

Replace the redundant empty-field case of
`e2e/launches/agent-launch-ad-hoc.spec.ts` (108–135) only after the
scrollable Board case of
`e2e/terminals/agent-launch-ad-hoc-terminal.spec.ts` proves all of its
unique observations against the same admitted blank borrowed launch:
native call has no instruction, saved request has no instruction,
timestamped title, exact reporting landing context path derived from
the saved reference, borrowed workspace/no established policy.
The receiver already observes real Start, entry/record identity, opened
terminal, input/focus and close. Add the few native/record observations
once the launch is settled (existing `startedSession` / `expectQuietAdHocActionsRow`
and `launchWaitMs`, no duplicate Start). Preserve all existing terminal
behavior and test isolation. Fault blank `unattachedInput` as above;
BT and receiving journey must detect the unwanted instruction. Fault
omitting the saved reporting landing context also must fail its recipient
assertion. BT `agent-completion-input.spec.ts` and
`agent-launch-model-boundary.spec.ts` already distinguish the blank
native prompt and context/title variants. Keep the other two ad hoc
launches. If transfer fails, repair the original premature 5 s
observation with the existing settlement helper, keep its case, and
verify both. This is not deleting a failing test to make the suite green.
Update the terminal spec comment that points to the removed arguments
case. ~3.5 s / one E2E case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/sessions/agent-completion-input.spec.ts backend-tests/launches/agent-launch-model-boundary.spec.ts && npm run --silent test:e2e -- launches/agent-launch-ad-hoc.spec.ts terminals/agent-launch-ad-hoc-terminal.spec.ts`

Delivered proof (slice 1; 3.8 active minutes): the source's premature count
was replaced by `startedSession(page)` while both blank journeys still ran;
source and receiver passed (2). The receiver uses the existing launch wait
and quiet settlement, asserts one native call with no instruction and
timestamped name, and observes the exact stored session's borrowed
workspace/no policy, omitted instruction and reporting landing-context
path. Scratch faults in `unattachedInput.ts` and `completionReporting.ts`
failed at the new native instruction and stored landingContext assertions
respectively; both restored and recipient green before removal. Matching
BT preparation proof still valid. Final authored lint, 10 BT and 5 E2E
passed with one worker, AC, caffeinate, as specified. Identical listing
6 → 5 cases; estimated 3.5 CI case seconds, not measured wall time.
Terminal comment updated; live remaining spec references intact; no
production diff, no wrapper, 137/228 lines. Independent refactor:
already clean, no edits or invalidated proof. Evidence in checkout
`open-dough/evidence/slice1-return.md` (Git path).

### 2. One-shot refinement's review warning retains the policy and fingerprint
Type: Structure
Status: done

`e2e/launches/agent-launch-execution-checkout-warning.spec.ts`: remove
only the refinement/Wait for review tuple after equivalent proof. Keep
the execution/auto-land and clean-checkout cases, including Back,
changed-fingerprint re-ask, no premature call, unchanged Git and policy
record. `agent-launch-start-session-existing-changes.spec.ts` proves
review vs automatic warning copy and shared confirmation/back/cancel,
`agent-launch-session-choices.spec.ts` proves refinement's offered
one-shot/review summary. BT `sessions/agent-launch-session-options.spec.ts`
covers installed refinement in default checkout with Wait for review:
fault `launchArguments` in `dashboard/src/launchRequest.ts` appending
`--auto-land` for one-shot review (observed failure at command assertion).
Do not assume clean BT policy proves the *dirty refinement* guard. Add a
focused typed BT case exercising `unconfirmedStart(source, request,
folder, refresh)` from `launchPreAcceptance.ts` with the existing
`startOrigin` / `dirty` setup (real checkout, actual ProjectRefresh,
installed source, MakeMe refinement request, selected review policy);
no native call before confirmation, original then changed fingerprint
answered; only current fingerprint allows admission. Fault its guard to
skip refinement only, prove failure, restore. Keep it separate from the
already 245-line ad hoc BT spec and the 243-line policy matrix; no wrapper.
Prove refinement review's actual choice-to-confirmation handoff in the
mounted story launch if needed, with `MachineAnswer` offering refinement
policy and typed `onStart` returning `ExistingChangesFound` then an
accepted answer, same draft/policy, fingerprint and Back; never stand in
for the dialog itself. Run installed dirty refinement command proof
(`Distribution/tests/skills/dough-execute-plan/default-checkout-session.test.mjs`)
for the dirty-checkout no-publication promise. If those unique checks
cannot be preserved without overbuilding, leave the refinement tuple.
~5.6 s / one E2E case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/sessions/agent-launch-session-options.spec.ts backend-tests/launches/ad-hoc-existing-changes-start.spec.ts backend-tests/launches/story-existing-changes-start.spec.ts && npm run --silent test:dashboard:frontend -- frontend-tests/launches/story-card-launch-dialogs.spec.ts && node --test Distribution/tests/skills/dough-execute-plan/default-checkout-session.test.mjs && npm run --silent test:e2e -- launches/agent-launch-execution-checkout-warning.spec.ts launches/agent-launch-start-session-existing-changes.spec.ts launches/agent-launch-session-choices.spec.ts`
(Use the new focused BT path only if the case is added; retain the
original E2E if equivalent proof is not established.)

Delivered proof (slice 2; 7.7 active minutes): new
`story-existing-changes-start.spec.ts` exercises the typed real
`AgentLaunches.accept` → `unconfirmedStart` via actual ProjectRefresh
and dirty installed origin. Initial and stale fingerprint refuse with
no attempts, native calls or publication; current fingerprint admits
one refinement in the actual checkout with review flags, draft, saved
policy and unchanged origin/Git. A refinement-specific guard bypass
failed the first warning assertion. Mounted SelectedBacklogStarts in
`story-card-launch-dialogs.spec.ts` holds choices/draft on Back, warns
again, sends first then current fingerprint on Continue; a review-only
confirmation omission failed its exact callback assertion. Both restored
and lower-layer controls passed, original refinement E2E passed before
removal. Remaining execution/auto-land and clean cases preserve their
observations and titles; final authored lint, 16 BT, 5 FT, 3 installed
node and 4 E2E passed. Same listing 5 → 4 (~5.6 discovery seconds).
123/188/171 lines, no new wrapper or production diff; comments/references
updated. Independent refactor already clean; no edits. Evidence:
`open-dough/evidence/slice2-return.md` in checkout Git directory.
Sibling settle-waits landed at fc7a48cc; affected only unrelated
feedback/recovery/alerts journeys, no dependent proof invalidation.

### 3. Codex first attachment input is observed on the continuation journey
Type: Structure
Status: done

`agent-launch-ad-hoc-attachments-continuation.spec.ts` already arranges
the same picked PNG and text, native refusal before acknowledgement, the
saved path and bytes, and the identical resend from Startup recovery.
Move from `agent-launch-ad-hoc-attachments-codex.spec.ts` the exact
`turn/start` first item type and developer text prefix with blank line
and numbered Attached images list. Extract its first copied path from
the observed native input, compare with saved path, verify expected name
and bytes; the resend stays byte-identical and only two calls, no extra
attachment store/claim. Also preserve the existing dialog's project/host
identity observation. Neither the saved path in setup nor simple
`contains` alone proves correct first input. Fault the header in
`developerPart` of `launchAttachments.ts` (BT
`developer-part.spec.ts` failed at 16), and confirm the receiving E2E
fails its actual first-input assertion before deletion. Repair the
comment in `agent-launch-ad-hoc-attachments.spec.ts` to name the new
owner, retain the ordinary Claude attachment path. ~5.3 s / one case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/launches/developer-part.spec.ts && npm run --silent test:e2e -- launches/agent-launch-ad-hoc-attachments-continuation.spec.ts launches/agent-launch-ad-hoc-attachments.spec.ts`

Delivered proof (slice 3; 3.4 active minutes): attachment continuation
now asserts first native text item type/exact developer prefix, blank
line and numbered list; extracted path's name/root/bytes matched persisted
attachments and awaiting input. Same project/host dialog. Source and
receiver both passed before deletion; scratch developerPart header fault
failed the exact prefix assertion, restored and receiver green before
deletion. Resend exact params, two calls, one store/no claims and same
attempt remain; separate Claude attachment path unchanged except comment.
Final authored lint, 4 BT and 2 E2E green; exact listing 3 → 2 (~5.3
discovery seconds); file removed, all live references checked, 117/103
lines. Independent refactor already clean, no edits or invalidated proof.
Evidence: `open-dough/evidence/slice3-return.md` in checkout Git directory.

### 4. Refused native launch has one shared retry journey and its answer variant
Type: Structure
Status: done

Remove the refused data entry of `agent-launch-ad-hoc-problems.spec.ts`
only: untrusted owns the same no-session/no-terminal, button focus and
enabled state, code span/accessible explanation, real retry and no
duplicate claim; hang independently owns uncertain/in-flight progress.
BT `agent-launch-boundary.spec.ts` classifies refused separately from
folder-not-trusted and does not persist a session (fault
`hosts/claude/launch.ts` treats all numeric failures as untrusted;
observed reason mismatch at 183); FT
`ad-hoc-start-session-answer.spec.ts` mounted `StartSession`'s
project-view answer shows refused wording and direction on phone
(fault refusal text omission: failed at 228). Check the entire retained
untrusted/hang journey, and the backend refusal and frontend typed failed
answer variant; if the distinction needs additional refused-specific
UI semantics, cover those at that mounted boundary before removal.
~5.1 s / one case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/launches/agent-launch-boundary.spec.ts && npm run --silent test:dashboard:frontend -- frontend-tests/launches/ad-hoc-start-session-answer.spec.ts && npm run --silent test:e2e -- launches/agent-launch-ad-hoc-problems.spec.ts`

Delivered proof (slice 4; 3.8 active minutes): refused E2E variant
retired only after exact native refusal vs trust explanations at
`agent-launch-boundary.spec.ts` classification/no-record boundary;
scratch refusal advice changed to trust advice failed at exact
explanation despite unchanged reason. Restored; preparation numeric
classification and mounted refusal wording fault observations remain
compatible. Existing mounted refusal direction/accessible explanation
and retained shared trust retry/no native/session/terminal/duplicate
claim and hang progress retain other observations. Before removal
7 BT, 4 FT, 3 E2E green; final authored lint, 7 BT, 4 FT, 2 E2E
green. Exact listing 3 → 2 (~5.1 discovery seconds), retained titles
and assertions unchanged, 249/118 lines. Independent refactor already
clean. Evidence: `open-dough/evidence/slice4-return.md` (checkout Git
directory). CI run 48593615165 for slice 2 was superseded by slice 3
run 48595216307; all test and lint jobs of the former succeeded and
only aggregate ci-proof was cancelled after successor started, consistent
with workflow push concurrency; no unresolved failure.

### 5. Explicit model and effort retain one ad hoc native creation owner
Type: Structure
Status: done

`agent-launch-codex-model.spec.ts`: execution case remains the real
paginated catalog, names/descriptions, durable model/effort before first
input, actual preparation/workspace and native parameter owner.
The vanished/dynamic model case also exercises the ad hoc launch path;
preserve its refusal/default/dynamic label safety. On its successful
dynamic selection retain a supported effort and assert the actual named
model + effort in the saved record, native `thread/start` args and
`not-requested`/blank evidence with no `turn/start` for that creation
(compare call/record deltas; the earlier default creation remains).
The removed ad hoc discovered-model pair then has a real ad hoc
selection-to-native owner; pagination and description remain under the
execution case and mounted `launch-model-effort.spec.ts`. BT
`agent-launch-codex-effort-boundary.spec.ts` and
`agent-launch-codex-model-boundary.spec.ts` discriminate explicit model
and effort in actual protocol params/record. Fault omitted model from
`hosts/codex/launch.ts` (BT observed parameter failure) and omit selected
Codex model from `LaunchDialog.tsx` (FT observed failed chosen choices).
The receiving real ad hoc assertion must distinguish both model and
effort loss before removing the standalone ad hoc discovered pair.
Retain execution pagination rather than making an artificial extra
native launch. Keep edited spec <=250 lines; if no equivalent receiving
proof, leave the standalone case. ~5 s / one case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/launches/agent-launch-codex-effort-boundary.spec.ts backend-tests/launches/agent-launch-codex-model-boundary.spec.ts && npm run --silent test:dashboard:frontend -- frontend-tests/launches/launch-model-effort.spec.ts && npm run --silent test:e2e -- launches/agent-launch-codex-model.spec.ts`

Delivered proof (slice 5; 4.5 active minutes): dynamic ad hoc real
success selects supported low effort with dynamic model; exact one
additional native thread/start with chosen model/effort and checkout,
second saved record chosen pair, not-requested/blank and zero added
turn/start. Both native model and effort omission scratches fail at
new exact thread/start delta; restored and green before deletion,
source/receiver/execution ran with source still present. Real paginated
execution retains catalog descriptions, installed workspace/native
pair, durable pre-input/published profile; now single-use prior
helpers inlined. Vanished/default/label checks retained. Final authored
lint, 12 BT, 6 FT, 2 E2E green; listing 3 → 2 (~5 discovery seconds).
209 lines, no new wrapper/product/timeout changes, references checked.
Independent refactor already clean; all proof retained. Evidence:
`open-dough/evidence/slice5-return.md` in checkout Git directory.

### 6. Stale explicit effort and vanished model preserve the real catalog refusal/retry path
Type: Structure
Status: done

`agent-launch-codex-stale-effort.spec.ts`: before removal preserve its
specific stale-effort refusal and intentional unavailable-catalog default
retry inside the existing vanished-model journey of
`agent-launch-codex-model.spec.ts`, as phases of one changing ad hoc
catalog. Start with a known displayed model/effort, remove just the
offered effort after dialog selection, check the actual "no longer
supported" answer and zero thread creation; then open and choose a
model that vanishes and check its distinct answer/no creation. Before
the existing default retry set catalog error; retain "Retry model choices",
both blank selections, and exact default-only thread/start and persisted
record; restore catalog before the later successful dynamic selection.
No extra native creation, no loss of vanished/dynamic label checks or
slice 5's pair if accepted. BT `admitLaunchSettings` rejects stale
explicit effort: fault disabling its Codex `effortBlocked` branch
(observed rejection assertion failed at 165); FT
`launch-host-catalog.spec.ts` owns failed-read Retry control (observed
label fault) and `launch-native-effort.spec.ts` linked invalid effort.
With the stale rejection fault the receiving real journey must fail at
the refusal before creation. If these distinct catalog phases cannot
cohere under default timeout or leave model spec <=250 lines, keep the
stale-effort case. No helper/wrapper to disguise overlong scenarios.
~5.1 s / one case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/launches/agent-launch-codex-effort-boundary.spec.ts && npm run --silent test:dashboard:frontend -- frontend-tests/launches/launch-host-catalog.spec.ts frontend-tests/launches/launch-native-effort.spec.ts && npm run --silent test:e2e -- launches/agent-launch-codex-model.spec.ts`

Delivered proof (slice 6; 4.3 active minutes): changing catalog real
journey now selects native-sol/ultra then removes only its offered
effort; actual stale refusal and zero threads precede the separate
vanished model refusal/no threads. Unavailable catalog shows Retry,
both choices blank; deliberate default starts exactly one native
default-only thread and saved request omits model/effort. Catalog
restored before dynamic chosen pair, blank/no-turn and literal label
observations, execution unchanged. Source/receiver/execution passed
with source present; scratch Codex effortBlocked bypass failed the
stale refusal assertion (different native-side answer), restored and
green before deletion. Final authored lint, 7 BT, 6 FT, 2 E2E green;
listing 3 → 2 (~5.1 discovery seconds), model spec 241 lines, no new
wrapper, timeout/product changes or stale live refs. Independent
refactor already clean. Evidence: `open-dough/evidence/slice6-return.md`
in checkout Git directory.

### 7. Effort-only request delegates model selection at the native boundary
Type: Structure
Status: done

Remove only `agent-launch-codex-effort.spec.ts`'s effort-only ad hoc
case (67–116) when a mounted `LaunchDialog` variant submits an
effort with blank model and a nonblank instruction (use `mountCatalogDialog`,
typed `ReadLaunchHostOptions` with configured model catalog and
`LaunchDialogProps.onStart`; inspect submitted choices and actual
`requestedSettings` output omission, not just selected radio value).
The BT `agent-launch-codex-effort-boundary.spec.ts` cases at 97 and
185 exercise `AgentLaunches.accept` -> native configured/unknown
model discovery, actual thread params without model, saved request,
durable identity before input and exact input; fault injecting the
configured model on effort-only `thread/start` (observed failure at
110 and 194). Retain actual story configured-model lookup in the
established workspace, workspace warning Back/Continue chosen pair,
and E2E ad hoc chosen pair and default input (model spec and ad-hoc
Codex spec). If any actual ad hoc-specific omission (conversion of
`LaunchChoices` to request) is not distinguished, cover it at the
typed page launch boundary (reuse existing `useMountedLaunchAttempts`
from FT `responsive-unattached-startup.spec.ts` with typed
`LaunchAttemptSource.accept`, not a new fake conversion), or keep
the original case. The new proof must fail if model is filled from the
offering or selected effort is ignored, then green with fault reverted.
~4 s / one case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/launches/agent-launch-codex-effort-boundary.spec.ts && npm run --silent test:dashboard:frontend -- frontend-tests/launches/launch-native-effort.spec.ts frontend-tests/launches/launch-model-effort.spec.ts frontend-tests/launches/responsive-unattached-startup.spec.ts && npm run --silent test:e2e -- launches/agent-launch-codex-effort.spec.ts launches/agent-launch-codex-model.spec.ts launches/agent-launch-ad-hoc-codex.spec.ts`

Delivered proof (slice 7; 7.3 active minutes): mountCatalogDialog
with configured native-sol submits explicit ultra and nonblank text,
model omitted in actual LaunchChoices and requestedSettings. Mounted
real StartSession/useMountedLaunchAttempts calls typed accept with
same effort/text, no model/terminal attachment, exact source/workflow.
Existing BT effort-only native configuration, thread parameters,
durable identity/first-input now asserts persisted model absent and
confirmed input. Independent scratch injection of configured model,
omission of requested effort, ad hoc-only effort omission and stored
model injection all failed the actual receiving assertions; restored
and controls green with original E2E still present. Final authored
lint, 7 BT, 15 FT, 6 E2E green; listing 7 → 6 (~4 discovery seconds).
Remaining established-workspace/confirmation and ad hoc native paths
unchanged, no new wrapper/product/timeout, 203/201/112 lines before
format. Independent refactor already clean. Evidence:
`open-dough/evidence/slice7-return.md` (checkout Git directory).

## Planning review

Slice-plan refinement not needed: seven bounded proof loops (a single
retirable real arrangement each); model and stale-effort work share the
receiving real ad hoc path sequentially, but the fallback is to retain
either original case independently. No new production responsibility.
Existing rule/route discrimination is observed above. Conditional
removal requires the actual receiving proof and no loss of unique
assertions, not an assumption that a merge works. The observed blank
case timing failure has a bounded repair owner in slice 1, not a
waiver or justification for deleting the assertion.


## Execution complete

Product advice: no change. Seven distinct real E2E arrangements removed
(33.6 discovery CI case seconds, not measured shard saving). Each receiving
proof discriminated the nominated regression before the source retired, then
passed restored and final focused checks. Four added lower-layer cases exercise
typed admission and mounted dialog/request conversion rather than adding
multi-service setups. The existing real launch/checkout/terminal/native
journeys drove the consolidation and uniquely observable outcomes remain.
The seven attributable implementation SHAs above are the whole story change;
the Take and sibling landings are provenance, not implementation. Aggregate
diff contains only tests and the plan, no production/support/runner or timeout
changes. The separate Codex zero-turn, retained option disappearance, narrow
touch and base-CI cases remain as intended. Accepted ADR 0002 and cited North
Star boundary rules hold; the wider temporary directions still apply to
active work, so retain them. Independent refactor reviews found no additional
residue or proof gap. No correction, queue reorder or new optimization candidate
is supported by this delivery. Full applicable CI remains pending until the
completion receipt; process review is selected and deferred into wrap-up
for the automatic targeted Intent Coverage check.


## Wrap-up evidence

Story-branch review-record SHA `b3cddecb1415ba3a2c374401b00184fb9847d6d8`
was accepted. Completion receipt: inherited green run 48603015714 attempt 1
at `163700668aa13af5fd7bd49a48fd1cc327b89bc0`, because the review-record
commit changed only the ignored plan path; observer shutdown confirmed,
zero unread failures.

Intent Coverage at the review-record SHA: Caught, stale dirty refinement
fingerprint accepted under scratch fault instead of re-asking. Baseline
and restored test pass; failed exact second warning at line 88. Full
verbatim report and disposition retained outside checkout for Done record.
No further proof action for tested path.

Deferred process review completed from this coordinator's actual session
and seven implementation reports/independent refactor returns. No
supported process finding requiring a log entry: locked setup succeeded,
each slice 3.4–7.7 active minutes (none overrun), focused lint and proof
owned to terminal, intentional scratch failures restored, routine
lint/API setup corrections settled before proof. Concurrent CI and
supersession intentional; no unresolved unexpected failure or proof
deviation. Intent probe scratch setup issue corrected, restoration and
receipt verified. No new product advice or correction.
