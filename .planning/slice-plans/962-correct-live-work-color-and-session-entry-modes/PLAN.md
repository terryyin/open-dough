# Correct live-work color and session entry modes

**Identity:** SEED-459#correct-live-work-color-and-session-entry-modes

**Source:** [Correct live-work color and session entry modes](../../seeds/SEED-459-simplify-dashboard-story-and-session-cards.md#correct-live-work-color-and-session-entry-modes)

## Goal and scope

Give working ad hoc sessions a distinct Board cue and make retained session
entries and their tests easier to maintain. Keep the toolbar order, one
Open terminal, workflow-colored border, one completed session card,
per-session credit, and the compact Board entry layout. Session entries in
the Sessions sidebar and launch admission are outside this correction.

## Provenance and findings

Retrospective correction of SEED-459#simplify-dashboard-story-and-session-cards,
completed in plan 955 (recoverable at `556a437b`), commits
`2a0057c9` through `008f79aa`. The original correction inventory is at
`b52cd6887`.

- `storyCardLiveWork.ts` already derives a workflow class from the ongoing
  session reading. Ad hoc lacks its CSS rule, so the border takes the
  selection accent. The previous spec exercised refinement and execution.
- The two callers of `SessionEntry` express placement through loose props
  that admit incompatible combinations. `CompletedSessionCredit` stores
  a reading flag that no consumer uses.
- Eight browser specs read the fake host name through
  `dashboard/test-support/nativeSessionName.ts`. Backend specs exercise
  the rename through the Claude listing and Codex protocol. The browser
  journeys also cover UI, local Done, native stop or attachment, and reopen.
- Three frontend specs still look for retired Board controls. The original
  inventory also named the tail of `e2e/sessions/session-attribution.spec.ts`.
  Its empty read assertions guard an active responsibility: ongoing entries
  can keep their own listing facts without historical allocation requests.
- The Codex effort journey timed out at the five-second first-input poll in
  local CI repair 3 (`ci3-dirs`, load 3.9 to 14.4). Five reruns and CI passed.
  The browser already has an accepted-attempt settlement operation.

## Key examples and proof ownership

| Given and action | Observable result | Slice |
| --- | --- | --- |
| A Taken card lists a working ad hoc follow-up, then the developer selects the card | The border uses the ad hoc edge in both themes and the selected card keeps its accent ring. Reduced motion holds the edge still. | 1 |
| A story has an ongoing entry and a retained history entry | A new ongoing entry can take focus and delegates Working and Open terminal to the card and toolbar. The retained completed entry shows its own facts and actions, with host credit once. | 2 |
| The developer expands a Done history with session allocations at their original revisions | The completed cards show their own credit. The closed history defers those reads and ongoing entries make no historical credit read. | 2, 3 |
| A kept Claude or Codex session is marked Done | The backend verifies the native name and relevant failure and recovery outcomes. Browser journeys still observe the rendered status, diagnostics, terminal lifecycle and their other unique outcomes. | 4 |
| The developer opens a compact Board entry | Visible facts, attention, secondary actions and terminal access still work. | 5 |
| Start session accepts an effort-only Codex launch and the native first input settles slowly | The journey reads confirmed saved input, the requested effort, and the native call after that launch settles. | 6 |

## Design decisions

- Reuse the workflow class and CSS animation already owned by
  `storyCardLiveWork.ts` and `story-card-live-work.css`. The neutral
  `--badge-not-refined-edge` token has distinct light and dark values.
  Use it as a color in CSS. Workflow and refinement state remain separate
  domain facts.
- Keep one `SessionEntry` component. Its callers already own focus,
  assignments, and completed facts and actions. Carry those from each
  caller in a discriminated placement. The sidebar owns its own entry.
- Follow [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts)
  for the Session entry and Story card boundary and
  [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
  for the direct typed contract and proof at the owning boundary.
- Apply North Star
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  through the narrow entry input and removal of the fake-host reader,
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  through launch settlement and observation of resulting UI state, and
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  for the mounted CSS and session proofs and representative browser journeys.

## Slices

### 1. Working ad hoc sessions have their own card border

Type: Behavior
Status: done

Behavior: a working ad hoc session on a Taken card uses the ad hoc edge
and pulses with ordinary motion. Selection adds the accent ring and wash.
Reduced motion keeps the edge static. Other workflow colors stay distinct.

Proof: extend `story-card-live-work.spec.ts` using an observed ad hoc
launch linked to the Taken story. Check the computed border color in
light and dark with reduced motion, then confirm that the working animation
and selected ring coexist. Run
`npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- story-card-live-work.spec.ts`.

Delivered: one CSS rule maps `story-card-working-ad-hoc` to
`--badge-not-refined-edge`; no TypeScript change. The proof passed 7 of 7
cases after the refactor pass merged the selected execution and ad hoc cases.

### 2. Retained entries use one typed placement

Type: Structure
Status: done

Replace `ongoingOnStoryCard`, `storyCardAssignments`, `takesFocus` and
`completed` with the placement of one retained session. The ongoing variant
carries assignments and focus. The completed variant carries its facts and
actions and whether its card already names its story. Derive the shared
rendering decisions at that boundary. Describe both placements above the
imports and preserve the published-only card's existing route.

Proof: the typecheck covers both call sites. Mounted stories, sessions and
launches cover labels, state, controls and credit. In e2e,
`agent-launch-story-card.spec.ts` observes the focus handoff and
`session-attribution.spec.ts` observes the ongoing entry across assignment
changes with no historical credit reads.

```sh
npm run --silent lint -- --authored &&
  npm run --silent typecheck:dashboard &&
  npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/stories dashboard/frontend-tests/sessions dashboard/frontend-tests/launches &&
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers 4 e2e/launches/agent-launch-story-card.spec.ts e2e/sessions/session-attribution.spec.ts
```

Delivered: `SessionEntryPlacement` has `ongoing` and `completed` variants,
and `placed()` derives the rendering decisions from it. The
`launch-record-details.spec.ts` mount now uses a completed placement, which
omits the host line, so slice 5's edit to that spec starts from this mount.
The proof passed: 333 mounted cases and both e2e specs.

### 3. Completed credit tracks the allocation it renders

Type: Structure
Status: done

Remove the unused `reading` state and its writes from
`useSessionAllocation`. Keep revision-pinned reads, cleanup on unmount
or input change, and the existing handling of missing credit and read failure.

Proof: `recently-done-session-attribution.spec.ts` observes distinct credit
per session, deferred credit until expansion, and sessions without recorded
agent or developer. Run
`npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- recently-done-session-attribution.spec.ts`.

Delivered: `useSessionAllocation` returns only `agent` and `assignment`. A
failed read leaves the credit unread. The proof passed 3 of 3 cases with the
typecheck.

### 4. Native rename proof lives at the host-owning boundary

Type: Structure
Status: done

Remove native name assertions from the eight callers and delete
`nativeSessionName.ts`. Keep each journey's independent observations. In
particular, keep the retired-workspace retry's empty diagnostic and native
attachment command, the pending-to-Done transition, and reopen of the same
session. Any wait needed before those observations must reach their own
settled state. Check the helper and affected spec names across source,
test selectors and CI.

Proof: run the backend rename specs for correct name, refusal, retry and
native identity, plus all eight affected e2e specs. Inspect the remaining
assertions and confirm the retired-workspace cases still prove the retry.

```sh
npm run --silent lint -- --authored &&
  npm run --silent test:dashboard:backend -- dashboard/backend-tests/sessions/{agent-completion-quiet-rename,agent-launch-done-rename-wait,agent-launch-done-codex,agent-launch-done-codex-races,agent-launch-done-codex-intent}.spec.ts &&
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers 4 e2e/sessions/{agent-completion-quiet-claude,agent-launch-ad-hoc-sessions,agent-launch-done-question,agent-terminal-done-codex-page,agent-terminal-done-report,agent-terminal-done,session-unread-report,session-workspace-retirement-claude-done}.spec.ts
```

Delivered: the eight journeys keep their own observations, and the now-unused
`doneNameOf` was removed with the helper. In the retired-workspace spec,
`markDone` waits for the answered Done mark, which follows rename and store,
so the existing problem-cleared check needs no native-name poll. Backend
22 of 22 and the 14 selected e2e cases passed.

### 5. Compact entry tests exercise the controls and facts in use

Type: Structure
Status: done

Remove the absence-only case in `launch-record-details.spec.ts` and the
retired-control assertions in `compact-session-entry.spec.ts` and
`recently-done-session-attribution.spec.ts`. Keep the affirmative
layout, terminal, attention, and credit observations. Keep the retrieval
assertions in `session-attribution.spec.ts` because making an ongoing
entry request historical credit would change its runtime behavior.

Proof: run the edited mount specs and inspect that the compact session
still opens its terminal and secondary actions, with its requested model
and native state shown. Run
`npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- launch-record-details.spec.ts compact-session-entry.spec.ts recently-done-session-attribution.spec.ts`.

Delivered: deletions only, in the three subject specs. The refactor pass was
skipped because no builder or helper became unused. The proof passed 7 of 7
cases.

### 6. The Codex effort journey waits for its accepted start

Type: Structure
Status: done

Use `startAndSettle` from `dashboard/test-support/startSessionPage.ts` in the
effort-only ad hoc journey. Observe the same launched record's confirmed
input and preserve the existing request, native calls and reporting
assertions. Keep the other effort variants with their current handoffs.

Proof: verify the entire effort spec with 5 repetitions and 4 workers.
If diagnosing a timing failure, the fake Codex fixture can hold its input
reply independently of UI timing, then release it and exercise settlement
using the same assertions.

```sh
npm run --silent lint -- --authored &&
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --repeat-each 5 --workers 4 e2e/launches/agent-launch-codex-effort.spec.ts
```

Delivered: the effort-only journey reads its record through
`sessionRecord(stored(home), outcome.session)` after `startAndSettle`.
The effort spec passed 15 of 15 runs with no flakes.

## Execution complete

Product advice: no change. The correction keeps Board intent at the owning
boundaries the near-future direction asks for. The backend owns native rename
proof, absence-only checks are gone, and the ad hoc border has its own token.

## Decisive premises

Observations ran in the owned preparation checkout on Node 24.21.0 at
`727473d0b` on 2026-12-03. Scratch edits were reverted.

| Consuming operation | Observation | Result |
| --- | --- | --- |
| Taken card reads a working linked ad hoc launch (1) | `npm run --silent test:dashboard:frontend -- story-card-live-work.spec.ts`, with a scratch linked MakeMe launch in Chromium, light and dark reduced motion | Both added cases found the accent on the rendered left border. With the temporary ad hoc CSS rule both cases and the four existing cases passed. |
| Mounted Board entries show their current layout and attribution (2, 3, 5) | `npm run --silent test:dashboard:frontend -- story-card-live-work.spec.ts compact-session-entry.spec.ts launch-record-details.spec.ts recently-done-session-attribution.spec.ts` | 12 cases passed, including model and host display, terminal and secondary actions, and per-session credit after expansion. |
| Launch hands focus to its story-card entry (2) | The typecheck and both e2e specs in slice 2 | Typecheck passed. Four Chromium cases passed, including the focus handoff for execution and refinement and the no-read guard for ongoing credit. |
| Claude and Codex backend Done observes the exact native name (4) | Backend command in slice 4, baseline and with both rename writers appending a wrong suffix | 22 passed at baseline. The wrong name failed 10 cases across the report, manual retry and Codex suites at native listing or command assertions. |
| Browser journeys settle after the native name assertions are removed (2, 4) | E2E command in slice 4 plus `e2e/sessions/session-attribution.spec.ts`, with the eight assertions and imports removed in scratch | 15 Chromium cases selected and the run exited zero. Includes both retired-workspace retry variants and the preserved historical-read guard. |
| Slow first input trips the old wait and reaches confirmation through the accepted attempt (6) | `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --workers 4 e2e/launches/agent-launch-codex-effort.spec.ts -g 'effort-only ad hoc'` with a 6.5-second native reply hold | Original poll timed out at five seconds with `uncertain`. Using `startAndSettle` reached the direct saved-`confirmed` assertion and passed the remaining effort, native protocol and reporting checks. |

## Local verification

Run the focused slice checks from a fully awake Mac on AC power under
`caffeinate -s -i` for long checks, as required by [AGENTS.md](../../../AGENTS.md).
Before test edits, apply the project's test-entry selection and its MakeMe
and page-object conventions. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for every failure. Hosted CI runs the wider suite after publication.

## Concern evidence

Slice-plan refinement ran in place. Six slices keep the placement, credit,
rename, retired-control and launch-wait corrections independently verifiable.
Preparation reproduced the border and synchronization defects and checked
the replacement rename proof. No remaining slice-specific concern was found.
