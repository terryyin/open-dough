# Resolve a backlog reorder conflict in a session

**Identity:** SEED-386#resolve-a-backlog-reorder-conflict-in-a-session

**Source:** [Resolve a backlog reorder conflict in a session](../../seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#resolve-a-backlog-reorder-conflict-in-a-session)

## Goal and scope

A developer whose Save met a real order conflict hands it over with one tap. A
session combines both orders, publishes the result and completes its own task,
and asks only when the two sides placed the same story differently.

Included: the **Resolve in a session** action on the Board after a conflict,
the dedicated Taken task and its session, the rule the session follows, and
what the Board keeps when no task could be created.

Excluded, as the story's scope limits: starting a session without the tap,
choosing tool, model or effort for this start, the action after a reload has
dropped the draft, a notification when the session asks, and this session for
conflicts in agents' own merges and rebases. Also excluded here: a cloud start,
and new shipped skill guidance. The session's rule travels in its first input,
so a project on an older installation resolves the same way.

Failures and flaky tests follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Architecture

- **Reuse (PFE).** Nothing new publishes, claims or completes:
  - The ad hoc launch already admits a Taken task before its session starts
    (`dashboard/server/adHocStoryAdmission.ts`) and keeps the attempt with its
    request and a `publication` receipt that pages read
    (`dashboard/src/launchOutcome.ts`).
  - A request marker that the server turns into the session's input exists
    twice: `maintenance`, which names the task, and `followUp`, whose context
    is resolved at acceptance (`dashboard/server/agentLaunchAccept.ts`). The
    conflict is a third marker of the same kind.
  - A matching live launch is answered as the same attempt
    (`owner.submitted`, `sameLaunch`), which is what keeps a repeated request
    from starting a second task.
  - The session reorders with the installed `dough-product-backlog` skill and
    completes its task through `dough-story-wrap-up`, as any admitted ad hoc
    session does. Landing rebases through the backlog Git adapters, so a
    trunk that moved meanwhile is reconciled as every backlog change is.
- **New.** One module for the marker, `dashboard/src/reorderConflictRequest.ts`:
  its schema (base revision, drafted order, incoming revision), the task's
  name and goal, the first input, and its launch identity. One Board module
  for the action's state beside `dashboard/src/BacklogEditor.tsx`.
- [ADR 0008, Observe workflow outcomes without owning them](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#observe-workflow-outcomes-without-owning-them):
  the dashboard starts the workflow and observes its published result. It
  neither resolves the order nor completes the task itself.
- No North Star topic bears on this work.
- File size. None of the files to edit is over 250 lines today.
  `dashboard/src/launchRequest.ts` (232), `dashboard/server/agentLaunchAdmission.ts`
  (244) and `dashboard/src/BacklogEditor.tsx` (197) are near it, which is why
  the marker's rules and the action's state get their own modules.

## Decisive premises

Observed in this workspace at `253d128b7`, Node 24.21.0, on 2026-12-22.

| Premise | Consuming operation and result |
| --- | --- |
| The story's examples are real conflicts today. | `reconcileReorder` over base A, B, C: draft B, A, C against origin A, C, B throws `ReorderConflict`; draft A, C, B against origin C, A, B throws it naming C; draft C, A, B against origin A, B throws it naming C. |
| Two sides that moved different stories to the top are not a conflict. | The same call: draft C, A, B against origin B, A, C returns C, B, A. Of the 25 pairs of reorders of three stories, 6 conflict: both sides placed one story differently, or two neighbouring swaps overlap. |
| An ad hoc launch publishes its Taken task before the session starts, named from the request. | `npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/ad-hoc-start-labels.spec.ts dashboard/backend-tests/launches/admitted-session-start.spec.ts`: 16 tests passed, among them the title for an instruction and for `maintenance`, and "dispatches nothing while its admission is held and then opens on the published Taken story". |
| A page can tell a published task from none. | The page reads `attemptObservationSchema`, which extends `launchAttemptSchema`; its required `publication` is `none`, `unknown`, or `published` with the identity. A schema read settles it because the page parses every attempt through this schema. |
| A session told the conflict and the rule publishes the order and completes its task without being asked. | Holds. Slice 3, round 1. |
| A session asks, and waits, when one story was placed differently. | Holds. Slice 3, round 2. |

## Ordered slices

### 1. A reorder conflict request admits its own task

Type: Behavior
Status: done

Behavior: the local service receives an ad hoc request whose `reorderConflict`
names a base revision, a drafted order and an incoming revision → it accepts
the request → the admitted task is named "Resolve backlog reorder conflict",
its goal states the base revision, the incoming revision and the drafted
order on one line, and its session is established in an isolated workspace
with automatic landing. The same conflict asked again, for any host, answers
the attempt that is running or has published its task; it continues one whose
publication is unknown, and starts anew only when nothing was published. A request that adds an instruction, images, a
follow-up or another policy to the marker is refused as malformed.

The marker's schema, label, goal and identity live in
`dashboard/src/reorderConflictRequest.ts`. `sameLaunch` compares the marker.
`dashboard/server/reorderConflictAttempt.ts` finds the attempt a repeat answers,
before acceptance and again under the attempt lock.

Proof: a new `dashboard/backend-tests/launches/reorder-conflict-admission.spec.ts`,
beside `ad-hoc-start-labels.spec.ts` and through the same
`admittedLaunchRequest`, `admittedStoryTitle`, `admittedStoryGoal` and
`recordedRequest`. Typed inputs: `makeMe.aLaunchRequest.adHoc` with the marker;
add a builder step for it instead of spelling the object in each case.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/reorder-conflict-admission.spec.ts dashboard/backend-tests/launches/ad-hoc-start-labels.spec.ts dashboard/backend-tests/launches/feedback-maintenance-admission.spec.ts
```

### 2. The session is told the conflict and the rule

Type: Behavior
Status: done

Behavior: a reorder conflict request is accepted → the session starts → its
first input, composed by the server from the marker alone, states:

- the base revision, the incoming revision and the drafted order;
- that it may publish on its own only an order that keeps every priority move
  of the draft and of origin and keeps each unfinished prerequisite before its
  dependent;
- that when both sides placed the same story differently it names the disputed
  stories, proposes an order and waits for the answer;
- that it reorders with the installed product backlog skill against fetched
  trunk, publishes nothing when no move is left to make, and then completes
  this task through story wrap-up without asking for confirmation.

The input is the same text for the same marker, so it stays part of the
launch's identity.

Proof: a new `dashboard/backend-tests/launches/reorder-conflict-first-input.spec.ts`
asserting the composed input for one marker, and that an accepted request
carries it, following `agent-launch-follow-up-established-input.spec.ts`.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/reorder-conflict-first-input.spec.ts dashboard/backend-tests/launches/agent-launch-follow-up-established-input.spec.ts
```

### 3. A real session resolves a conflict alone and asks when it must

Type: Behavior
Status: done

This is the probe of the two open premises. It starts paid sessions and
publishes real priority changes to this project's backlog, so it runs only on
the developer's go-ahead, given once for both rounds. Before asking, confirm
that a `Production dashboard <sha>` line in
`~/.open-dough/dashboard/production-watcher.log` names a revision containing
slices 1 and 2.

Behavior: production serves slices 1 and 2 → a reorder conflict request is
posted to its launch endpoint → the session resolves it as the story says.

Take three neighbouring queued stories X, Y, Z that the developer names as safe
to reorder, at trunk revision R.

1. **Publishes alone.** The developer saves "Z above Y" on the Board. Post a
   request with base R, the drafted order "Y above X" and the new trunk
   revision. Pass: a task named "Resolve backlog reorder conflict" appears in
   Taken, the session asks nothing, trunk gains the order Z, Y, X, and the task
   leaves Taken.
2. **Asks.** At the new trunk revision R2, the developer saves "Z first" on the
   Board. Post a request with base R2, a drafted order that moves Z one place
   only, and the new trunk revision. Pass: the task stays in Taken and the
   session names Z, proposes an order and waits. The developer answers in the
   session; the answer is published and the task leaves Taken.

Observed on 2026-12-22 against production at `971120f43`, which serves slices 1
and 2. X, Y and Z were the last three queued stories: Claude Code cloud
settings, Grok Build cloud behaviors and Codex Cloud input. Each conflict was
one the Save endpoint reported for the draft. The sessions ran on Claude Code
at medium effort.

| Round | Base, incoming | Origin, draft | Observed |
| --- | --- | --- | --- |
| 1, session `d10f06d5` | `971120f43`, `16a244c4f` | X, Z, Y and Y, X, Z | Asked nothing. Published Z, Y, X in `301cb3e7c`, completed its task in `56b16c519`, reported completion and retired its worktree, about 3.5 minutes after the request. |
| 2, session `e94dd6ff` | `689ce1626`, `6bba0bed9` | X, Z, Y and Z, X, Y | Published nothing, named X and both places, proposed origin's order and waited with the task in Taken. Told "keep origin's order", it published no reorder, said so, and completed the task in `4f261da7b`. |

Not observed: a session publishing an answer that differs from trunk's order,
because the answer given was the order trunk already had. Slice 7 observed it.

### 4. The Board offers Resolve in a session after a conflict only

Type: Behavior
Status: done

Behavior: a draft whose Save, or whose check after a lost answer, reported a
conflict → the Board shows **Resolve in a session** beside Save and Cancel →
activating it asks the launch once, with the draft's base revision, its order
and the conflict's incoming revision, and shows "Starting session…" with the
three controls disabled. A draft that is failed, unconfirmed, saving, or only
has incoming changes shows no such action. Two activations send one request.

The action's state lives in its own module beside `BacklogEditor.tsx`; the
editor passes it the draft and the page's launch.

Proof: a new `dashboard/frontend-tests/navigation/backlog-resolve.spec.ts`,
mounted like `backlog-incoming.spec.ts` with the fixtures of
`backlog-editing.ts`. `backlog-incoming.spec.ts` and `backlog-recovery.spec.ts`
read the whole status line and the controls after a conflict, so they run too.

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/navigation/backlog-resolve.spec.ts frontend-tests/navigation/backlog-incoming.spec.ts frontend-tests/navigation/backlog-recovery.spec.ts frontend-tests/navigation/backlog-save.spec.ts frontend-tests/navigation/backlog-order.spec.ts
```

### 5. The edit ends when the task is published

Type: Behavior
Status: done

Behavior: the action was activated and the launch accepted → the attempt's
publication becomes `published` → the draft is dropped, the Board shows the
newest Backlog with the task in Taken, and the edit controls are gone. This
holds whether or not the session then started: a task whose session did not
start stays in Taken with the launch's own recovery.

Proof: `backlog-resolve.spec.ts` gains the published attempt with a session,
and the published attempt whose launch failed.

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/navigation/backlog-resolve.spec.ts frontend-tests/launches/taken-no-session-here.spec.ts
```

### 6. A start that creates no task keeps the draft

Type: Behavior
Status: done

Behavior: the action was activated → the launch is refused, or settles with
publication `none` → the status line shows the reason, and the draft, Save,
Cancel and the action are available again. With publication `unknown`, or with
no trusted answer, the line says that a task may have been created and names no
task; the draft stays and the action waits until the attempt settles. An attempt
found after a lost answer ends the edit once its task is published.

Save waits with the action while a task may exist, because it could compete with
the session or hand a newer conflict to a second one. Cancel stays available.

Proof: `backlog-resolve-no-task.spec.ts` covers the refused answer, the settled
attempt without a publication, the unknown one and the lost answer.

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/navigation/backlog-resolve.spec.ts frontend-tests/navigation/backlog-resolve-published.spec.ts frontend-tests/navigation/backlog-resolve-no-task.spec.ts frontend-tests/navigation/backlog-incoming.spec.ts
```

### 7. An answer that changes the order is published

Type: Behavior
Status: done

Behavior: a real dispute handed over from the Board's own action → the developer
answers with an order that differs from trunk's → the session publishes that
order, completes its task, and the task stayed Taken until then.

Proof: one paid session against production serving slice 6, only on the
developer's go-ahead, with the backlog order restored afterwards. The developer
may instead accept the story without this observation. It changes no code unless
the session departs from its input.

Observed on 2026-12-22 and 2026-12-23 against production at `b14dd3356`, with the
same X, Y and Z as slice 3, session `da25f198`. A headless browser drafted Z, X,
Y on the Board at base `b14dd3356` while origin became X, Z, Y in `eb081aac5`.
Save reported the conflict and named Z. **Resolve in a session** showed "Starting
session…", and about 25 seconds later the task was in Taken, the edit had ended
and the Board showed X, Z, Y. The session published nothing, named both places
for Z, proposed the draft's order and waited over five hours with the task in
Taken. The developer accepted its proposal; it published Z, X, Y in `1bda902c4`,
then completed the task in `8b0591ccc`. The original order was restored in
`0144b3d26`.

## Execution complete

Product advice: no change. The action removes the dead end after a real reorder
conflict, and three real sessions followed its rule; no new story or priority
follows from them.

## Learnings

- Slice 1: the page sends `reorderConflict: { baseRevision, identities,
  incoming }` and leaves out `policy` and `instruction`; an empty instruction is
  refused. A repeat answers `accepted` with an attempt that may already be
  settled, so slices 4 to 6 read publication and outcome from the answer. A
  repeat after an unknown publication can answer a refusal without an attempt.
- Slice 1's repeats are proved in
  `dashboard/backend-tests/launches/reorder-conflict-repeat.spec.ts`; run it
  with slice 2's proof when the request changes.
- Slice 2: the input is `dashboard/server/reorderConflictInstruction.ts`. It
  defines a move as one story and the stories it passed, because comparing
  pairs would let "C first" on origin answer the draft's "C above B" without
  asking. In slice 3, watch round 2 for a session that takes origin's order as
  already satisfying the draft, and round 1 for one that calls Y disputed. A
  change to the input also changes the literal text in its spec.
- Slice 5: a settled launch keeps its whole attempt in the page's launch state.
  `reorderConflictPublicationOf` answers `none`, `unknown` or `published`, and
  nothing when the launch was refused or its answer was lost;
  `reorderConflictAttemptOf` gives the explanation slice 6 shows. A lost
  answer's attempt can be matched in the machine's list with
  `sameReorderConflict`.
- Slice 5: the page reads published work afresh when it first sees the task
  published. The existing reconciliation reads only once the launch settles.
- Slice 5's cases are in
  `dashboard/frontend-tests/navigation/backlog-resolve-published.spec.ts`; run
  it with slice 6's proof.

## Story obligations

### G1. A marked session opens without input (reported by slice 1)
Reported: slice 1 — "a marked launch sends no first input yet, so its session would open blank on its Taken task"
Story clause: "starts a session on it"
Disposition: proved by slice 2: `dashboard/backend-tests/launches/reorder-conflict-first-input.spec.ts` sends the conflict and its rule on each host, and `agent-launch-start-session-handoff-codex.spec.ts` keeps no blank-session handoff for it

### G2. A repeat is recognized while this machine keeps the attempt
Reported: slice 1 — "The guarantee lasts only while this machine keeps the attempt."
Story clause: "A second tap or a repeated request starts no second task."
Disposition: no user cost "A developer whose Save met a real order conflict hands it over with one tap": attempts are kept 30 days, and the draft that repeats a request lives only in the open page, which posts to this one machine's service

### G3. Follow up on a finished conflict session names no request text
Reported: slice 2 — "Follow up on a finished conflict session would record \"No request text was given.\", because the marker has no instruction"
Story clause: "**Goal.** A developer whose Save met a real order conflict hands it over with one tap"
Disposition: no user cost "A session combines both orders and publishes the result": the follow-up still carries the session's title, story and final report, and the task's goal states the conflict

### G4. An answer that changes the order was not observed
Reported: slice 3 — "Not observed: a session publishing an answer that differs from trunk's order"
Story clause: "The task stays Taken until that answer is published."
Disposition: proved by slice 7: session `da25f198` published the changed order in `1bda902c4` and only then completed its task in `8b0591ccc`

### G5. An answered hand-over gives the draft back without a reason
Reported: slice 4 — "Failed, refused or uncertain: the draft and controls come back without the reason. An uncertain answer re-enables the action at once"
Story clause: "If no task could be created, the Board shows the reason and keeps the draft"
Disposition: proved by slice 6: `dashboard/frontend-tests/navigation/backlog-resolve-no-task.spec.ts`, the refused, settled, unknown and lost answers

### G6. A launched hand-over gives the draft back
Reported: slice 4 — "Launched and listed: the draft, conflict message and controls come back, until slice 5 ends the edit."
Story clause: "Once the task is Taken the edit ends and the Board shows the newest Backlog."
Disposition: proved by slice 5: `dashboard/frontend-tests/navigation/backlog-resolve-published.spec.ts`, "the edit ends once the task is published" with and without a session

### G7. A lost answer keeps the draft although the task was published
Reported: slice 5 — "After a lost accepting answer, the page does not follow the attempt, so the draft stays even if the task was published"
Story clause: "Once the task is Taken the edit ends and the Board shows the newest Backlog."
Disposition: proved by slice 6: `dashboard/frontend-tests/navigation/backlog-resolve-no-task.spec.ts`, "a lost answer's attempt" cases on both hosts

### G8. A held conflict can lose its place in Startup recovery
Reported: slice 6 — "Startup recovery shows only the project's latest ad hoc attempt. If another ad hoc session starts later, a held conflict's Continue is no longer listed there"
Story clause: "If no task could be created, the Board shows the reason and keeps the draft"
Disposition: no user cost "If no task could be created, the Board shows the reason and keeps the draft": here a task may exist, so the draft is still kept and Cancel ends the edit; the order can be made again on the newest Backlog

### G9. A lost launch that settled can be missing from the machine's list
Reported: slice 6 — "If a lost launch published and settled, and another ad hoc session started before the next read, the page says no such start is shown."
Story clause: "A second tap or a repeated request starts no second task."
Disposition: proved by slice 6: the second tap gets the existing attempt (`dashboard/backend-tests/launches/reorder-conflict-repeat.spec.ts`), and an accepting answer already published ends the edit (`dashboard/frontend-tests/navigation/backlog-resolve-published.spec.ts`)

## Promise map

| Story promise | Slice |
| --- | --- |
| Action after a real conflict only, also one found by the check | 4 |
| One task in Taken, named, carrying base, drafted order and incoming revision | 1 |
| Session started with the unedited choices; disputed stories stay queued | 1, 3 |
| The edit ends once the task is Taken | 5 |
| No second task for a second tap or repeated request | 1, 4 |
| No task: reason shown, draft and controls kept, no task claimed | 6 |
| Publishes alone only a both-fit order, against fetched trunk, then completes | 2, 3 round 1 |
| Asks and waits when one story was placed differently | 2, 3 round 2, 7 |
| Task stays Taken with its context when the session cannot start or finish | 1, 5 |

Not observed by this plan: the examples "D is added before the session
publishes" and "C was removed". Both rest on the session following slice 2's
input and on the backlog adapters' existing reconciliation.

## Current decisions

- This plan uses Trunk Mode (`--trunk`). Slice 3 needs slices 1 and 2 served by
  production, which serves trunk. Until slice 4 lands, nothing on the Board
  sends the marker.
- The developer chose a one-tap action over an automatic start, and a session
  that publishes alone only when both sides' moves fit.
- The rule travels in the first input, not in shipped skill guidance.

## Preparation review

Slice-plan refinement was not needed before execution: six slices, each with one outcome and
one proof loop, and the Board slices extend one spec over one state module.
The two open premises are bounded by slice 3, which runs before the slices
that depend on them. Remaining concern, slice 3: its cost and its changes to
this project's real backlog order need the developer's go-ahead at that slice.
No other concern was identified.
