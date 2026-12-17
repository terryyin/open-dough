# Show a Taken story that no session holds

**Identity:** SEED-010#show-a-taken-story-no-session-holds

**Source:** [Show a Taken story that no session holds](../../seeds/SEED-010-learn-from-execution-retrospectives.md#show-a-taken-story-no-session-holds)

## Goal and scope

A developer looking at the Board sees, on a Taken story's card, when this
dashboard holds no session for the story: "No session here", with the local
workspace and branch that hold the claim where local Git found one.

Included: the rule that decides the cue, its line on the card, and mounted
proof of the story's key examples. The change is frontend only. The machine's
answer already carries every fact the rule reads: launch records, kept
starts, running starts and claim-holding workspaces.

Excluded, as the story records: resuming, releasing or reassigning a claim;
changing completion reporting; linking a story to the launch that made its
claim; the Agent roster; new Sessions sidebar or banner counts; any server
change.

## Architecture

PFE result: change the existing solution. The card already derives what this
machine holds for a story in three places, and the cue is their conjunction:

- `storyCardSessionsOf` (`dashboard/src/agentLaunch.ts`) gives the story's
  open sessions, including a Follow up's, through `launchSubject`.
- `storyStartGate` (`dashboard/src/storyStartGate.ts`) gives the startup
  under way and `keeps`, the kept start behind `keptStartNote`.
- `ReadSessions.records` (`dashboard/src/readSessions.ts`) is `undefined`
  until the machine's sessions are read. `launched` is defined before that
  read, so it cannot say the sessions are read.

`StoryCardLaunches` (`dashboard/src/StoryCardLaunches.tsx`, 124 lines) owns
the card's launch facts and renders the kept-start note, so it renders the
cue beside it. It gains whether the story is Taken, which `StoryCard`
already computes, and the `records` and `workspaces` reads that `StoryCard`
already receives. Keep the rule one named derivation with its wording, in
its own small module or in `storyStartGate.ts`. `agentLaunch.ts` is at 237
lines of the 250-line limit, so nothing is added there. No expected edit
touches a file over the limit.

North Star topics followed:

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  cases compose published work and the machine's answer from existing MakeMe
  builders. No wrapper or helper is added to test support.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  the proof is a mounted Vitest spec in `dashboard/frontend-tests/launches/`.
  No server or reload behavior changes, so no `e2e/` journey is added.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  new cases act directly and wait through retrying assertions.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| A Taken card with no session shows no cue today. | Read at `8730cdec6`: `StoryCard.tsx`, `StoryCardLaunches.tsx` and `StoryCardSessions.tsx` render owner, slice progress, preparation, dependencies, the kept-start note and listed sessions only. `frontend-tests/launches/selected-taken-kept-start.spec.ts` "a story without one offers none" mounts that state. |
| A cue line added to every Taken card that has no session breaks no existing mounted case. | Scratch at `8730cdec6`, Node 24.21.0, Homebrew Bash 5, on battery, 2026-12-14: `StoryCardLaunches` rendered `<p className="story-card-attention">No session here</p>` for a Taken story with no open session, no startup and no kept start, without waiting for the sessions read, which shows the cue on more cards than the planned rule. `npm run --silent test:dashboard:frontend` passed 1143 of 1143 cases in 377 files in 150 s. Reverted. |
| The scratch cue rendered in mounted cases, so that pass was not vacuous. | Same scratch: two added assertions in `selected-taken-kept-start.spec.ts` passed, finding "No session here" on the plain Taken story's card and not on the kept start's card. Reverted. |
| The same cue breaks no built-app journey that opens the Board. | Same scratch: `npm run --silent test:e2e -- e2e/stories e2e/sessions e2e/launches` reported `OK (tests run: 359)` in 9 min. Unverified remainder: no journey asserted the cue itself, and the other `e2e/` directories were not run. Slice 2 reruns these three directories on the final change. Reverted. |
| The mounted Board takes a typed machine answer with Done records, kept starts, claim-holding workspaces and an answer that changes. | Existing cases at `8730cdec6`: `makeMe.aMachineAnswer.keepingStarts`, `.observingOpen`, `.observingDone` and `.holdingWorkspaces` (`Distribution/tests/support/machineAnswerTestData.mjs`), `mountBoardFrame` with `boardWork([], { taken })`, and `changingBoardMachine` in `frontend-tests/navigation/`, used by `selected-taken-kept-start.spec.ts`, `selected-taken-resume.spec.ts` and `intent/intent-story-tree.spec.ts` in the passing run above. |

## Ordered slices

### 1. A Taken card says when this dashboard holds no session

Type: Behavior
Status: done

Behavior: this dashboard has read the machine's sessions, and a Taken story
has no open session, no kept start and no startup under way → its card shows
"No session here" as an attention line where the kept-start note appears.
The cue is absent while the sessions are unread, while the story has an open
session, while a start is kept ("Started here, no session yet" stands
alone), and for Backlog stories. It leaves when a session for the story
opens.

Cases, in a new spec in `dashboard/frontend-tests/launches/`, each composing
`boardWork` and a `makeMe.aMachineAnswer`:

- A launch for story A is marked Done and story B is Taken with no record →
  B's card shows the cue and A's does not gain one from B.
- B's only session is marked Done → cue. B has an open session → no cue.
- A kept start of B → the kept-start note and no cue.
- The machine's read has not answered → no cue. It answers → cue.
- The answer changes to hold an open session for B → the cue is gone.

Proof: the focused run, then the frontend group, because the cue is new
default text on existing cards.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/launches/<new spec>
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend
```

Discrimination: with the rule's read check removed in a scratch edit, the
unread case fails. Revert.

### 2. The cue names the workspace that holds the claim

Type: Behavior
Status: done

Behavior: a Taken story has no session here and the machine's answer lists a
worktree holding its claim → the cue also names that workspace and branch.
Without such a worktree the cue stays "No session here" alone. A worktree
holding another story's claim adds nothing to this card.

Cases, in slice 1's spec, with `holdingWorkspaces`: B's claim held by
`.worktrees/b` on `claude/b` → the cue names both; a worktree for story A
only → B's cue names none. Check the card at phone width: the line wraps
inside the card.

Proof: the focused run, the frontend group, then the three built-app
directories that open the Board, on the final change.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/launches/<new spec>
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/stories e2e/sessions e2e/launches
```

Local gate: run the 9-minute `test:e2e` line from a fully awake machine on
AC power under `caffeinate -s -i`, as
[AGENTS.md](../../../AGENTS.md#failing-and-flaky-tests) requires. `pmset -g batt`
shows the power source.

Both slices apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md)
to the new spec. Failures follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Execution complete

Product advice: no change. The cue answers the story's goal as planned, and its
evaluation continues at ODF-626. The one correction, the unexplained CI hang,
is queued first as SEED-010#settle-the-frontend-spec-that-hung-in-ci.

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| A Taken story claimed inside another story's launch shows "No session here" | 1 | Done-launch-for-A case |
| A story whose own sessions are all Done shows the cue | 1 | Only-session-Done case |
| An open session or a kept start shows no cue | 1 | Open-session and kept-start cases |
| No cue before the machine's sessions are read | 1 | Unread case and its discrimination check |
| The cue leaves when a session opens | 1 | Changing-answer case |
| The cue names the local workspace and branch holding the claim | 2 | Workspace cases |
| Existing Board cases and journeys still pass with the cue | 1, 2 | Frontend group; `e2e/stories`, `e2e/sessions`, `e2e/launches` |

## Current decisions

- Wording: "No session here", matching "Started here, no session yet". The
  cue states what this dashboard holds, not that nobody is working.
- The cue adds no column, sidebar or banner count.
- The cue is the component `NoSessionHere` (`dashboard/src/NoSessionHere.tsx`),
  which owns its rule, wording and claim-holding worktrees. It reads
  `storyStartGate`. Its read check is `!gate.unread` rather than `records`:
  both follow the same answered read, and the gate also holds the cue back
  while this machine's launch attempts are unreadable.

## Accepted proof

- Slice 1: `dashboard/frontend-tests/launches/taken-no-session-here.spec.ts`
  passed 9 of 9, and the frontend group passed 1152 of 1152 before the
  refactor pass; after it, the spec and four specs of the gate's consumers
  passed 33 of 33. With `!gate.unread` removed, the unread and unreadable
  cases failed.
- Slice 2: `taken-claim-workspace.spec.ts` passed 5 of 5 beside slice 1's 9.
  With the identity match, the project match or the inherited wrapping
  removed, its matching case failed. On the final change, after the refactor
  pass, the frontend group passed 1157 of 1157 in 379 files, and
  `e2e/stories e2e/sessions e2e/launches` passed 359 of 359 on macOS, AC
  power.

## Learnings

- Every local worktree holding the claim is named: the machine can list more
  than one, and nothing in its answer says which is in use.
- Slice 2's clock reads about 2,226 active minutes. About 2,223 of them are a
  stalled command that waited on standard input from 2026-12-15 17:59 to
  2026-12-17 07:02 with no deadline on the coordinator's wait, so the
  reported overrun is not a sizing signal.
- CI run 49513321089 of slice 1 (`20016a318`) failed because
  `recently-done-sessions-sidebar-three-lists-mount.spec.ts` hung until the
  group deadline. That spec mounts a Taken story, so this change renders in
  it. The cause is unproven: forced faults fit a frozen page best and do not
  exclude a mute test socket. `538f2a513` makes the runner print what each
  held page answers. On 2026-12-17 the developer authorized landing with the
  cause unproven; the repair stays owed as
  SEED-010#settle-the-frontend-spec-that-hung-in-ci (plan 1011).

## Story obligations

### G1. Cue while launch attempts are unreadable
Reported: slice 1 — "When the machine's answer has sessions but its attempts are unreadable, the cue can show although an earlier startup may be unresolved."
Story clause: "no open session for the story, no kept start, and no startup under way"
Disposition: proved by slice 1: `taken-no-session-here.spec.ts` "a Taken story does not say it has no session while this machine's launch attempts cannot be read"

### G2. Cue beside an unresolved conversation creation
Reported: slice 1 — "If a creation outlives its startup, the card shows the creation entry and the cue together."
Story clause: "no open session for the story, no kept start, and no startup under way"
Disposition: no user cost "A developer looking at the Dashboard sees when a Taken story has no running or kept session holding it": the creation entry stands beside the cue and says its conversation is unresolved, and while its startup runs or is uncertain the cue is absent

### G3. Cue stays while a Follow up is starting
Reported: slice 1 — "The cue therefore stays while a Follow up starts and leaves when its session opens."
Story clause: "The cue leaves when a session for the story opens, including one started through Follow up"
Disposition: no user cost "A developer looking at the Dashboard sees when a Taken story has no running or kept session holding it": the story ends the cue when the Follow up's session opens, which "a Taken story stops saying it has no session here when its Follow up's session opens" observes

### G4. Cue while the launch record file is unreadable (found at acceptance)
Reported: slice 1 — "observedMachineRecords answers no records when the record file cannot be read, and the page's answer does not say so."
Story clause: "The card says it only after this dashboard has read the machine's sessions."
Disposition: no user cost "A developer looking at the Dashboard sees when a Taken story has no running or kept session holding it": in that state every card already lists no session, before this change too, so the cue agrees with the Board, and a new Start is refused while the records are unreadable

## Plan review

Refinement was not needed: two slices share one rule and one spec, and each
has its own postcondition and proof. This review found no remaining
slice-specific concern.

After release, the story's evaluation continues at
[ODF-626](../../../docs/maintainer/findings/ODF-626.md): the next claim made
inside another story's launch is noticed without the developer asking who
owns it.
