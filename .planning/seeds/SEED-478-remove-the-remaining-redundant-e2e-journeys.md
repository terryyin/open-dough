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
