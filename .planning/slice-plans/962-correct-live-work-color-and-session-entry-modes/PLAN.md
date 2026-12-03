# Correct live-work color and session entry modes

**Identity:** SEED-459#correct-live-work-color-and-session-entry-modes

**Source:** [Correct live-work color and session entry modes](../../seeds/SEED-459-simplify-dashboard-story-and-session-cards.md#correct-live-work-color-and-session-entry-modes)

## Provenance

Retrospective correction of
[SEED-459#simplify-dashboard-story-and-session-cards](../../seeds/SEED-459-simplify-dashboard-story-and-session-cards.md#simplify-dashboard-story-and-session-cards),
plan 955, commits `2a0057c9`..`008f79aa` on
`claude/simplify-dashboard-story-and-session-cards`. Its promises stand:
toolbar order, one Open terminal, workflow-colored border, one completed
session card, per-session credit, and no Session details on Board entries.

## Findings

1. `dashboard/src/storyCardLiveWork.ts` gives a working ad hoc session (a
   Taken story's Follow up or repair) `story-card-working-ad-hoc`, which no
   rule colors, so `story-card-live-work.css` falls back to `--accent`, the
   selected card's border and ring (`story-cards.css:32-34`): an unselected
   card pulses as if selected. No test covers ad hoc live work.
2. `SessionEntry.tsx` serves two modes through independent props: only the
   ongoing caller (`StoryCardSessions.tsx`) sets `ongoingOnStoryCard`,
   `storyCardAssignments` and `takesFocus`; only `CompletedSessionCard.tsx`
   sets `completed`, which also hides the host line that
   `CompletedSessionCredit` shows. Invalid combinations type-check; the
   header comment sits below imports and describes the old layout.
3. `CompletedSessionCredit.tsx`'s `useSessionAllocation` keeps a `reading`
   state no consumer reads.
4. `dashboard/test-support/nativeSessionName.ts` is a fake-host reader, not a
   page object or builder (North Star: make production code directly
   testable); its eight e2e polls repeat the rename the backend specs
   `agent-completion-quiet-rename`, `agent-launch-done-rename-wait` and
   `agent-launch-done-codex*` prove.
5. `launch-record-details.spec.ts` (the absence case near line 198),
   `compact-session-entry.spec.ts` (absence loops near line 45),
   `recently-done-session-attribution.spec.ts` (near line 187) and the tail of
   `e2e/sessions/session-attribution.spec.ts` only assert removed controls or
   reads are absent; the positive layout assertions in the same specs remain.

6. `e2e/launches/agent-launch-codex-effort.spec.ts:65` failed once locally
   (CI repair 3, run `ci3-dirs`, load 3.9→14.4): its `expect.poll` for the
   launch store's `firstInput.state` "confirmed" ran out of the default 5 s;
   five reruns at load 10–12 and CI passed. A fixed bound a loaded machine can
   exceed is a test defect.

## Decisions

- Ad hoc live work takes an existing badge edge token distinct from
  `--accent`, `--badge-slice-planned-edge` and `--badge-ready-edge`, with a
  dark variant.
- Rename-on-done stays proved by backend specs; e2e journeys keep their
  other observations.

## Slices

### 1. A working ad hoc session's card moves in its own color

Type: Behavior
Status: planned

Behavior: an unselected Taken card whose ongoing ad hoc session reads
working → the border moves in the ad hoc color, distinct from the selection
accent; selected, the selection ring still shows.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- story-card-live-work.spec.ts`
with a new ad hoc case asserting `--live-work` is not `--accent`.

### 2. One typed placement for session entries

Type: Structure
Status: planned

Replace `ongoingOnStoryCard`, `storyCardAssignments`, `takesFocus` and
`completed` with one discriminated placement; move the header comment above
the imports and describe both modes; delete `reading` from
`useSessionAllocation`.

Proof: `npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/sessions dashboard/frontend-tests/stories`.

### 3. Test support keeps page objects and builders only

Type: Structure
Status: planned

Remove the done-name host polls and `nativeSessionName.ts`, and the
absence-only cases in finding 5, keeping each journey's other observations.

Proof: lint-first runs of the backend rename specs named in finding 4, the
edited e2e specs (`npm run test:e2e -- --workers 4 <specs>`), and the edited
frontend specs.

### 4. The Codex effort journey waits on its first input under load

Type: Structure
Status: planned

Replace the fixed-bound poll in finding 6 with a wait on the observable
confirmation the journey already reaches, keeping its assertions.

Proof: `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run test:e2e -- --repeat-each 5 --workers 4 e2e/launches/agent-launch-codex-effort.spec.ts`
under concurrent load.

## Local verification

Each slice runs its proof command. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for every failure.
