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

<a id="trim-the-production-watcher-chains"></a>

### Trim the production watcher chains

**Identity:** SEED-478#trim-the-production-watcher-chains
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1003-trim-the-production-watcher-chains/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"d104b1e190fc28f6f5818affc4ff71f4a29a277f3ef085b13cddef4b31966552","plan":"400d501a3267e0803105671addaf0ae8d8c54523063185df74dd18b897860de8"}}
```

#### Goal

Developers waiting on the E2E Test group's runtime shard get the same
production-watcher protection with less CI case time: the update chain's
native daemon and development start overlap the watcher's first
activation, and the failures chain drops a retried-build journey its
remaining steps and a Dashboard Backend case already prove. Together about
9 s of the seed's 12 s hypothesis; unmeasured in CI.

#### Scope

- In the production update journey, prepare the isolated native Codex
  home and environment before the watcher starts, and start its daemon
  and the development dashboard while the watcher's first activation
  runs. Every step and observation stays; cleanup ownership holds when
  setup fails part way.
- Remove "after a failed build the same commit is retried until it
  builds". The chain then serves WORKING A through C's failed preview
  start, clears the build fault before D publishes, and scopes each
  retry-report wait to output written after its own trigger, so an
  earlier "Keeping A" line cannot satisfy a later wait.
- Keep a change only when its chain replays green three consecutive
  times and, for an overlap, interleaved timing shows the case faster.
  Preserve product behavior, real npm/build/preview steps, the isolated
  native daemon, default test deadlines (the existing individual
  real-deployment overrides stay) and shard layout. Test-only changes; no
  new support wrappers.
- Scope limits: the other SEED-478 families and shared waits; the other
  failures-chain cases. Two discovery candidates stay as they are, each on
  local evidence from 2026-12-11: opening the chains' browser pages after
  the watcher spawns (a cold local launch costs 0.2–0.4 s, and overlapping
  it would bypass the shared worker `browser` fixture with a second launch
  path), and starting development during the ended-preview case's
  activation (three interleaved pairs were all slower, because it
  competes with the watcher's real build).

#### Key examples

- The update journey publishes A and installs development, then starts
  the watcher. While A builds, the native daemon and development start;
  the watcher serves A, the later held start drains through the daemon and
  settles, and every replacement and shared-record check passes as before.
- A failures chain with the build fault present keeps serving WORKING A
  and reports B's transient build failure. C's failed preview start then
  restores WORKING A, reported by a new "Keeping A" line after that
  restoration, and C's retry serves WORKING C.
- A failed build that wrongly moved the update baseline fails the
  remaining chain at C's failed preview start; any failed preparation
  counted as activated fails the Dashboard Backend watcher-policy case.
