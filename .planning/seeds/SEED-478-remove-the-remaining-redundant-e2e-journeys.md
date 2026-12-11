---
id: SEED-478
status: active
planted: 2026-12-09
planted_during: SEED-477 wrap-up; discovery named more removable E2E cost than its eight slices reached
trigger_when: selected from the product backlog
scope: seven stories, one per family of E2E candidates
---

# SEED-478 — Remove the remaining redundant end-to-end journeys

Developers waiting on the E2E Test group lose about 250 s more of CI case
time that protects nothing extra. Plan 996 (SEED-477, 2026-12-09) removed
17 of 803 cases and one process per dashboard start; its six read-only
discovery passes named further journeys contained in a sibling or proved
at a lower layer, and waits that sit on Playwright's one-second retry
steps, which its eight slices did not reach. Each family below is one
small story.

Shared across the stories:

- Estimates are CI seconds from run 48241987106 and are unmeasured;
  survivor lines and fault places come from reading at `c05622808` and
  were never run.
- Plan 996's method holds: the fault runs against the survivor before a
  journey goes, and a survivor that stays green keeps the journey. Counts
  (cases, polls ending on a retry boundary) decide each change, because
  hosted run-to-run spread (shared cases ran 8–9% slower between two green
  runs that day) exceeds any one change.
- Out of scope for every story: the page's request waits and the first
  navigation's cold bundle load, which are live entries of
  `.planning/TEST-OPTIMIZATION-CANDIDATES.md`; Running Cursor sidebar
  sizing, which needs new Dashboard Frontend cases on that divider before
  any E2E case can go (about 55 s).
- `BT` is `dashboard/backend-tests`, `FT` is `dashboard/frontend-tests`.

<a id="remove-redundant-start-recovery-journeys"></a>

### Remove redundant start recovery journeys

**Identity:** SEED-478#remove-redundant-start-recovery-journeys
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1002-remove-redundant-start-recovery-journeys/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"c74bfad17bf823d71c4a051b7f48105dd8035f01c21ba1f55905575cbdefde2b","plan":"00602b6561dc5410e87246893107fc6186ba4a32875ac4cfe8a1848624f23bb2"}}
```

#### Goal

Developers waiting on the E2E Test group's launches shards get faster
feedback with the same startup-recovery and feedback-maintenance protection.
The discovery estimated about 30 s of CI case time; the two supported
candidates account for roughly 19 s of that hypothesis, not a guaranteed
wall-time saving.

#### Scope

- Consolidate the normal tracked Claude Recheck case into the existing
  Claude-verification success journey. Keep the same-name checkout decoy,
  established workspace and spent-start observations, as well as the
  receiving case's held published read and action reconciliation.
- Move the developer's maintenance invocation into the existing real
  installed ad hoc Start session journey. Keep the manual request unmarked,
  classified running, and admitted to its own story. Trim that repeated
  launch and the repeated incomplete row/settings reads from the automatic
  due-date journey only when the actual sessions answer and surviving rule
  and UI proofs retain their promises.
- Keep each otherwise unique observation and a representative real
  page-to-server journey. Establish failing survivor proof under a relevant
  scratch fault and a green control before retiring evidence. Leave a
  candidate intact when equivalent proof or useful savings cannot be shown.
  Count cases and removed expensive steps; compare like-for-like timings.
  Preserve product behavior, isolated real Git and synthetic host boundaries,
  default test deadlines and shard layout; no new support wrappers.
- Scope limits: retain the one-shot Recheck policy case, the feedback
  maintenance restart while an automatic session is open (including the
  original reporting command reaching the replaced server), and the
  reconciled Take's final reload (including no redundant ancestry request).
  These last two lower-confidence candidates exercise distinct lifecycle
  boundaries. Other SEED-478 families and shared wait optimization are outside
  this story.

#### Key examples

- A tracked execution start publishes its Take and launches Claude in its
  established workspace. Although the launch answer is uncertain, its
  listing contains the real session and a recent same-name session in the
  execution checkout. Recheck records only the workspace session with the
  exact start facts, clears the spent start and uncertainty, and never
  launches a second time. The held earlier published read does not suppress
  the fresh reconciliation read; the card's actions and session listing
  settle correctly. A one-shot Recheck still keeps its own policy.
- An automatic maintenance session is running, then reports quietly with
  its due date unchanged. After the next real check the sessions answer
  says incomplete, not done. The row and settings display these same
  incomplete words for the separately retained unavailable-after-restart
  case; the direct rule checks distinguish done-after-read from a read
  after the session started that still finds the served date.
- A developer enters the maintenance invocation through Start session. The
  real admitted ad hoc record has no automatic due marker; the project's row
  says running. An open manual invocation holds the due check and counts
  as running even when an earlier automatic date was served; Done releases
  the invocation without serving a date. The lower-layer session, row and
  due-check proofs keep that distinction.
- When the due date advances after the automatic report, the project row
  clears and settings show the next due date and last automatic launch
  done. No extra automatic launch, notification or REST watch-list read
  occurs. The separate report-before-next-check and unavailable-after-
  restart cases retain their own observations.

<a id="remove-redundant-session-launch-journeys"></a>

### Remove redundant agent launch journeys in Sessions

**Identity:** SEED-478#remove-redundant-session-launch-journeys
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1000-remove-redundant-session-launch-journeys/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"74148e383ca5c0955846002c37a83499b19202985b2183db6215abfb477d06ff","plan":"4c2d377c3f0bbbc0dbca43ed52e14f1db51f3c6c8a5177a8bbf85890bc2dafdf"}}
```

#### Goal

Developers waiting on the E2E Test group's sessions shards stop paying
about 26–42 s of CI case time for agent-launch journeys in `e2e/sessions/`
that a sibling or a lower layer already proves.

#### Scope

- Remove or consolidate the named Done-question, Delete record, card
  membership and unavailable-Done journeys in Sessions. Trim repeated
  project/read, Codex-state and execution-completion assertions only where
  their surviving proof covers the same promise. The estimates are
  hypotheses, not a guarantee of wall-time savings.
- Keep each behavior's discriminating proof: a conditional removal needs
  a failing survivor under its scratch fault, then a green control; a merge
  keeps every otherwise unique observation. Keep a representative real
  page-to-server journey for each behavior. When a proposed survivor does
  not discriminate, find an equivalent proof within the slice or keep the
  candidate. Do not lose coverage to hit a time or case-count target.
- Preserve product behavior, real native-host substitutes, default timeouts
  (the existing individual 60 s override stays where needed), and shard
  layout. Test-only changes, including necessary lower-layer cases and
  obsolete support cleanup. Long local checks run with the machine awake on
  AC power under `caffeinate -s -i`.
- Scope limits: the other SEED-478 families and shared waits; leave the
  lower-confidence attention+attention-taken merger and the two-of-four
  recent-delete trim alone. The former combines independent attention
  transitions and the latter has distinct focus/column destinations.

#### Key examples

- A read unfinished report on an idle card asks about unfinished work;
  Keep open leaves the same report read. Transfer that step to the
  surviving question case instead of adding another launch; keep the
  no-report unavailable wording in the pure rule case. Completed-report
  Working/Needs input/Ready transitions and one-click Done still run on
  card and terminal.
- An unavailable entry offers Delete record and disappears from its card
  and sidebar after confirmation, without stopping the host. If the
  session became marked Done since the read of a completed story's card,
  it keeps its record there and leaves the sidebar; prove that specific
  state-known response on the mounted page before dropping the E2E
  variant. The real unknown-state deletion journey keeps its focus and
  store checks.
- When origin advances Queued → Preparing → Taken, the same sessions
  remain on their cards with the right Start actions, through reload at
  each transition. One arrangement replaces two. Published completion
  remains a separate journey. Its Done-history phase also keeps the
  unavailable session's rename explanation, retry and absent terminal;
  another real journey already proves the ordinary available Done action.
- Switching projects and reading an unanswered first session listing
  remain proved in the surviving project-switch and sidebar journeys,
  plus an identical-identity cross-project rule check. Trim only repeated
  observations; keep the independent retained-session layout checks.
- For the wide Codex state matrix, retain one full check plus a
  representative post-reload check, counts and later live transitions.
  A quiet Cursor execution completion keeps its terminal through a reload
  before explicit Done; a second identical reload need not repeat it.

<a id="trim-the-production-watcher-chains"></a>

### Trim the production watcher chains

**Identity:** SEED-478#trim-the-production-watcher-chains
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

Developers waiting on the E2E Test group's runtime shard stop paying about
12 s of CI case and hook time for production-watcher chain steps run in
sequence where they could overlap, or a retried build another layer
proves.

#### Candidates

- updates case 1 (22.8): e2e/runtime/productionUpdateJourney.ts:103-163; split startWatcherNativeCodex (dashboard/test-support/support/watcherNativeCodex.ts) so env (:41-56) returns before daemon("start") (:78); move "Start development" (:153-157) and daemon start after watcher start (:159-163). 3-5 s. Doubt: ensureCursorRunner start lock.
- browser launch after watcher spawn in beforeAll (~3 s per chain hook time; cold workers only): production-watcher.spec.ts:57-60; productionWatcherMachine.ts:85-88,142-148,153-155; production-watcher-failures.spec.ts:55-72,79-83; production-watcher-setup-lifetime.spec.ts:15.
- production-watcher-failures.spec.ts "after a failed build the same commit is retried until it builds" (5.7, medium): delete :103-112; remove fault-build before D published (before :192); :148 expects "WORKING A". Survivors: dashboard/backend-tests/runtime/production-watcher-policy.spec.ts :88-94; production-update-selection.spec.ts:54-61; e2e failures :152-160. Fault: dashboard/server/productionUpdates.mjs prepare() catch :60-62 add `if (selected) updates.activated(selected)` -> policy spec :90. Doubt: no case then shows a failed build later succeeding end to end.
- failures "an unexpectedly ended preview…" :221-225 start development alongside activation (1-1.5 s).
