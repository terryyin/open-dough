# Richer Done follow-up card cues

**Identity:** SEED-395#richer-done-follow-up-card-cues

**Source:** [Richer Done follow-up card cues](../../seeds/SEED-395-richer-done-follow-up-card-cues.md#richer-done-follow-up-card-cues)

## Goal and scope

Give developers an open follow-up cue on the Done card, a source reference
in the Sessions sidebar, and a direct route from a closed follow-up on its
source card to the same session in Intent. Keep the story-linked Board
placement agreed in refinement. Published story completion, a retained
session's Done state, and its native activity each have their own evidence.
SEED-415 owns optional context attachments and the receiving message.

## Proof ownership

| Starting state and action | Observable result | Slice |
| --- | --- | --- |
| A Done source card holds two open follow-ups and a closed one. Mark the open ones Done and reopen one. | The cue tracks the open count down to zero and back to one. Each follow-up appears once on the Board, on the still-Done source card. A different story or project's sessions contribute nothing to this cue. | 1 |
| A closed follow-up stays in Recently done sessions while its source card is unlisted. Open its Session details. | The row identifies the recorded source story as the follow-up's source, with the session's own title and completion still recognizable. Its existing Open action or access state remains available. | 2 |
| A Done card holds two identifiable closed follow-ups. Open each from its entry. | Intent selects the same source story and the specific session. Published evidence belongs to that session. A session without a comparison shows its own retained details and the existing missing-comparison explanation. | 3 |
| Launch another follow-up from the Done story. | The new launch names the same story, and the card still holds its earlier sessions. | 3, existing launch journey |

## Current decisions

- Apply [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts)
  to Board placement, the separate Sessions sidebar, and the story and session
  scope in Intent. Reuse the placement decided in
  [SEED-439](https://github.com/terryyin/open-dough/commit/bcbb81072978a4e87f3df3c246e9049f843782ac).
  [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  guides using the domain's existing typed state and identity at each boundary.
- `recentlyDoneListing.ts` already pairs the card's own sessions, retained
  follow-ups, and their published counterparts. Derive the open count
  from `Listed.followUps` using `isOpen`. The existing placement and
  catalog window already control which card the developer sees.
- The sidebar's Session details and tooltip already share session facts.
  Use the saved story target on the follow-up request, including on older
  records with a story target and no top-level story binding. For a
  session-targeted follow-up use its saved story binding when available.
  A stable identity can name an unlisted source without fetching its Done
  record. The cue belongs wherever those same retained Done facts appear.
- `CompletedSessionCard` already opens session-specific Intent through
  `useOpenStoryChanges`. Use the existing Review session changes route
  when a retained follow-up has a paired publication. For retained-only
  history, use the same opening with the key that `storySessions` uses for
  that session. Keep the key derivation shared, including the reporting
  reference carried before a publication is visible and the host-qualified
  native identity when no reference exists. Use saved follow-up evidence for
  the follow-up label. A published-only ad hoc workflow identifies a kind of
  session and already has its own review route.
- Follow [Review in Intent](../../../docs/dashboard-ux-ui-north-star.md#review-in-intent)
  by opening a session within its story and using Intent's existing evidence
  and explanations. Follow
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  with the typed Board mount and existing machine and published-read seams,
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  with retrying assertions on the resulting card or scope, and
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  with mounted cue and navigation proof and the existing launch E2E.

## Decisive premises

Observed in this owned workspace at `cca600384` on 2026-12-03 on
Node 24.21.0 and Chromium. Both scratch edits were reverted.

| Consuming operation | Observation and result |
| --- | --- |
| Recently done places a retained follow-up by project and source identity while its local state changes. | `caffeinate -s -i npm run --silent test:dashboard:frontend -- --workers=2 recently-done-card-membership recently-done-story-card-sessions recently-done-published-counterpart recently-done-active-story follow-up-source-navigation` passed 9 cases. The same placed entry showed Working, Done, and Working again across machine updates. Another story's and project's follow-ups stayed apart. An unlisted source produced no Board entry. The paired counterpart rendered once. |
| The sidebar consumes a saved source while the source card is unlisted. | `caffeinate -s -i npm run --silent test:dashboard:frontend -- --workers=1 recently-done-sessions-sidebar-touch-mount.spec.ts` passed 2 cases with a temporary fact in the existing Session details. A closed ad hoc launch supplied its story target but no top-level binding and the mounted sidebar showed that saved identity after opening the disclosure. The unchanged selection and session-detail checks also ran in the 17-case mounted selection below. |
| Intent resolves the chosen local follow-up even before its publication exists. | `caffeinate -s -i npm run --silent test:dashboard:frontend -- --workers=1 intent-story-session-details.spec.ts` passed 5 cases with a temporary Board action that handed the retained-only session's reporting key to the real Intent opening. The selected scope and original request belonged to that session. The existing mounted tests in the same run exercised full published details and missing evidence. The host-qualified key uses the same `FollowUpSessionChoice` and opening contract. |
| The current published session route and the story launch still address the same story and exact session comparison. | `caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers=2 --reporter=list e2e/stories/recently-done-follow-up.spec.ts e2e/intent/intent-story-follow-up.spec.ts e2e/sessions/recently-done-published-sessions.spec.ts` passed 5 cases. They checked the saved source on the launched follow-up, exact published ranges with and without local launch data, and first input for file and line follow-ups. |
| The existing sidebar and Intent mounts carry the supporting detail, review selection and access states. | `caffeinate -s -i npm run --silent test:dashboard:frontend -- --workers=2 recently-done-sessions-sidebar-touch-mount recently-done-sessions-select-mount intent-story-session-details intent-story-compare-session-evidence` passed 17 cases, including touch disclosure, separate Open terminal, preserved Side panel selection, specific session details and missing comparisons. |

## Slices

### 1. See open follow-ups on a Done card

Type: Behavior
Status: done

Behavior: the Done card shows how many of its retained follow-ups are
open. Marking them Done updates the count and clears the cue at zero.
Reopening a follow-up restores the cue on the same card.

Use the card's existing follow-up collection and lifecycle predicate.
A native Working, waiting, or unavailable observation does not supply the
saved Done mark. Include a positive case with multiple open follow-ups so a
session title or a single status line cannot satisfy the cue proof.

Proof: extend the mounted Board membership and transition cases in
`recently-done-card-membership-transition-mount.spec.ts`. Use
`LaunchWithState` machine answers and a published Done catalog as inputs.
Assert the cue on the card, the same entries once, and the Done story's
unchanged membership after marking and reopening. Run
`npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- recently-done-card-membership recently-done-story-card-sessions recently-done-active-story`.

Sizing: 9 active minutes. The observed placement and transition already
supply the full input to one card cue.

Accepted proof: the focused command passed authored lint and eight Chromium
cases. The mounted Board transition first reached the Working entry and
failed at the missing count on the Take, then observed two, one with the
remaining native session unavailable, zero, and one after reopening. It
observed each of the three source entries once on the still-Done card. The
companion cases covered project and story placement, published pairing, and
active-story membership. The checkout proof record is
`open-dough/evidence/slice-1-proof.log.run.json` under its Git directory.

### 2. Read the source of a closed follow-up in the sidebar

Type: Behavior
Status: done

Behavior: opening Session details for a closed story follow-up shows its
source even when there is no source card in the Board window. The row
keeps its own session title, completion and existing access.

Reuse the sidebar's fact rendering. The saved follow-up source names the
story while the session record names the closed follow-up itself. Keep the
work within the fact calculation and its existing details and tooltip.

Proof: extend `recently-done-sessions-sidebar-touch-mount.spec.ts` with a
closed retained follow-up and an absent source card. Observe actual Session
details, including the source label and retained follow-up title. Keep the
normal Done and current-access checks from the sidebar suites. Run
`npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- recently-done-sessions-sidebar-touch-mount recently-done-sessions-select-mount recently-done-review-cue-mount`.

Sizing: 10 active minutes. The scratch mount exercised the saved source
through the real disclosure on an unlisted record.

Accepted proof: authored lint and 17 mounted Chromium cases passed after
the independent review. The touch disclosure and tooltip identify a saved
story target with no top-level binding, a session target with the current
binding, and one with a legacy nested binding. The disclosure still shows
the follow-up title and completion, and its row offers Open terminal. It
shows the labeled source once when the stored story identity matches.
The checkout proof record is
`open-dough/evidence/slice-2-refactor.log.run.json` under its Git directory.

### 3. Open an earlier follow-up in Intent

Type: Behavior
Status: done

Behavior: a closed follow-up on the Done card identifies itself as such.
Opening the entry's review route selects that session in the source story
in Intent. The selected session reads its own published comparison or
shows its available retained details with Intent's current explanation.

Reuse the existing published action and add the retained-only opening to
the completed card's action boundary. Navigation uses the source project's
identity and the same session key as Intent. Keep the selected story's
Follow up action and launch admission with their owning components.

Proof: extend the mounted Done story journey in
`intent-story-session-details.spec.ts`. Use two distinct retained earlier
follow-ups with their existing titles, one paired with a published record
and one with no readable publication. Open each visible control and assert
the corresponding Intent scope and file or retained details. Include a
host-qualified local session where the launch has no reporting reference.
Keep the existing E2E that observes the received source identity after
starting a new story follow-up and the E2E for exact session ranges.

```sh
npm run --silent lint -- --authored &&
  npm run --silent typecheck:dashboard &&
  npm run --silent test:dashboard:frontend -- intent-story-session-details intent-story-compare-session-evidence recently-done-card-membership &&
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers=2 e2e/stories/recently-done-follow-up.spec.ts e2e/sessions/recently-done-published-sessions.spec.ts
```

Sizing: 14 active minutes. The existing Intent opening and session model
own the reading, and the mounted probe exercised the new opening in the
same checkout.

Accepted proof: the composed command passed authored lint, Dashboard
typecheck, 18 mounted Chromium cases, and all three planned Playwright
cases. From the Board the mounted journey opened the paired published UUID
and its one-file comparison, then opened a retained Codex follow-up with no
reporting reference and saw its own request and missing-comparison
explanation. The launch journey observed the existing sessions beside the
new launch whose request named the source story.
The checkout proof record is
`open-dough/evidence/slice-3-proof-final.log.run.json` under its Git directory.

Integration proof: SEED-459 moved the completed card's `SessionEntry`
inputs into a typed `placement` in `f0a64b510`. Carry the follow-up fact and
actions into that placement when integrating. Recheck typechecking, the
mounted Intent and session-entry journeys, and the launch and exact-range
E2Es on the merged candidate before trunk publication.

## Local verification

Use the slice's focused checks. Run long checks on a fully awake Mac on
AC power under `caffeinate -s -i`, as required by [AGENTS.md](../../../AGENTS.md).
The test-entry selector enabled MakeMe for the three mounted spec paths and
left page objects off. Recheck selection before editing other test paths.
Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure. Review affected readers for counts, accessible labels, and
navigation using the [consumer trace](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace).
Run [post-change refactoring](../../../.agents/skills/dough-post-change-refactor/SKILL.md)
before commit. Hosted CI keeps the wider gate.

## Concern evidence

Slice-plan refinement was unnecessary. Three Behavior slices own the open
cue, sidebar source and Intent route through existing owners with focused
proof. The expected component edits fit under the file-size limit.
No remaining slice-specific concern was found.

## Execution context

- Story Branch Mode, `codex/richer-done-follow-up-card-cues` in the owned
  `richer-done-follow-up-card-cues` worktree. Integration target is
  `origin/main`. Publisher `dashboard-territory.local-open-dough`, agent
  Yumi-chan.
- Established starting revision `4d7c345989276530afa87aaf05ce395ae8f2546c`.
  The Take `2a28ab6050002a5ab191c0aa397ce9eeaceb7048` was confirmed on the
  remote story branch before checkout-bound locked npm setup and Dashboard
  typecheck succeeded.
- GitHub Actions `ci.yml` (CI) observes the remote story branch. Codex
  coordinator `codex-c2268a79`, stream `/tmp/dough-ci-501/watch-XRIVei`, PID
  `33648`, command session `57392`, yielded cell `g141:9`.
- Slice 1 accepted on the remote story branch at
  `06d0e90abb85cb35bca8c5c699db8124953f5d0f`.
- Slice 2 accepted on the remote story branch at
  `e91e1ef6b0f89fb1bcbbbbaf4f6ad1ff5d774d0f`.
- Slice 3 accepted on the remote story branch at
  `5d4488b55476887554fb9366aad6ac727df5e3e7`.
- CI run `47105796399`, attempt 1, timed out in both preview ledger-lock
  cases and reported their remaining Cursor runner processes. Trunk
  `692bff209` replaced those previews with in-process lock and startup
  wiring proof. Merging the existing repair also brought in SEED-459's
  typed session placement. On the clean merge `fb3e4ac8`, authored lint,
  typecheck, 10 backend cases, 41 mounted Chromium cases, and three
  Playwright cases passed. The checkout run record is
  `open-dough/evidence/ci-merge-proof.log.run.json` under its Git directory.

## Execution complete

Product advice: no change

The outcome and proof review found no correction to queue. Mounted cases
drove the new cues and the route, with existing E2Es covering the cross-service
story launch and exact published ranges. The automatic Intent Coverage check
owns the rewritten Done-card transition proof risk. Process review continues
in wrap-up with that result.

The combined candidate still supports the same outcome and advice. The
mounted route and placement proof was repeated against the merged component
interface, and the replacement ledger tests passed on that candidate.
